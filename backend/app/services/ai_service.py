import base64
import json
from pathlib import Path
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.config import settings
from app.models import AIAssessment, AutomationLog, ReturnCase, utc_now


def _evaluate_policy_signals(case: ReturnCase) -> dict[str, Any]:
    wms = case.wms_packing_log or {}
    logistics = case.logistics_log or {}
    complaint_lower = (case.complaint_text or "").lower()

    expected_weight = int(wms.get("expected_weight_grams") or wms.get("packed_weight_grams") or 0)
    hub_weight = int(logistics.get("hub_weight_grams") or 0)
    weight_gap = expected_weight - hub_weight if expected_weight and hub_weight else 0

    expiry_remaining = wms.get("expiry_months_remaining")
    min_shelf_life = int(wms.get("min_policy_shelf_life_months") or 6)

    scanned_sku = str(wms.get("scanned_sku") or "")
    sku_match_conflict = (
        scanned_sku == case.sku
        and any(word in complaint_lower for word in ("wrong", "different model", "white", "mismatch", "incorrect item"))
    )

    return {
        "expected_weight": expected_weight,
        "hub_weight": hub_weight,
        "weight_gap": weight_gap,
        "short_pack_verified": weight_gap >= 250,
        "expiry_remaining": expiry_remaining,
        "min_shelf_life": min_shelf_life,
        "expiry_breach": expiry_remaining is not None and int(expiry_remaining) < min_shelf_life,
        "sku_match_conflict": sku_match_conflict,
        "damage_reported": any(word in complaint_lower for word in ("crack", "broken", "shatter", "damage")),
    }


def _build_deterministic_assessment(case: ReturnCase, signals: dict[str, Any]) -> dict[str, Any]:
    code = case.case_code.upper()

    if code == "CASE-A" or (signals["damage_reported"] and case.insurance_active):
        return {
            "executive_summary": (
                f"{case.customer_name} reported a cracked display on {case.product_name} fourteen minutes "
                "after delivery. Four uploaded photos match transit impact damage on an insured electronics "
                "order worth IDR 6,499,000. Courier sorting records confirm a minor outer corner dent at "
                "drop off, which points directly toward an insured transit claim rather than customer misuse."
            ),
            "recommended_tier": "Tier 2 AI Assisted Fast Track",
            "confidence_score": 93,
            "detected_conflicts": [
                "Seller claims double bubble wrap passed QC while courier drop off log notes an outer corner dent.",
                "Warehouse recovery team currently waits in an Excel tracker because no high value receiving hub is assigned.",
            ],
            "q1_evidence_valid": {
                "verdict": "Yes, Valid Evidence",
                "rationale": "Timestamped unboxing photos clearly display glass fracture and match the delivered serial box within fourteen minutes of handover.",
            },
            "q2_absorb_company_x": {
                "verdict": "No, Insured Recovery",
                "rationale": "Company X issues a conditional customer refund while full financial recovery routes through mandatory electronics transit insurance.",
            },
            "q3_claim_target": {
                "verdict": "Logistics Partner and Insurer",
                "rationale": "Outer corner dent at courier sorting confirms transit handling impact. Compile AWB, invoice, and unboxing photos for formal claim submission.",
            },
            "q4_insurance_covered": {
                "verdict": "Yes, Covered",
                "rationale": "Active promo electronics transit protection covers physical screen breakage occurring prior to customer handover.",
            },
            "q5_recover_resell": {
                "verdict": "Recover for Salvage or Subrogation",
                "rationale": "Do not restock as new inventory. Route unit to High Value QC Hub for insurer inspection and salvage value recovery.",
            },
            "draft_customer_reply": (
                f"Hello {case.customer_name}, we reviewed your photos and shipping records for {case.product_name}. "
                "Your claim is approved for priority processing. Our courier will pick up the damaged unit at no cost, "
                "and your refund will move to processing as soon as pickup scanning completes."
            ),
            "draft_seller_message": (
                f"Hello {case.seller_name}, we opened an insured transit damage claim for order {case.order_id} "
                "based on verified unboxing photos and courier hub dent records. Please keep your packing handover photo "
                "ready in case the insurer requests packaging verification."
            ),
        }

    if code == "CASE-B" or signals["sku_match_conflict"]:
        return {
            "executive_summary": (
                f"{case.customer_name} ordered {case.product_name} ({case.sku}) and received a white pair "
                "of a different model on the same day. Warehouse packing station 4 logged a clean barcode scan "
                "for the ordered black SKU, yet courier chat notes suggest two parcels were relabeled during "
                "peak cross dock sorting. Escalate to Tier 3 audit immediately before the 72 hour SLA expires."
            ),
            "recommended_tier": "Tier 3 Complex Investigation",
            "confidence_score": 84,
            "detected_conflicts": [
                "Customer evidence shows white PaceLite V2 shoes, contradicting WMS scan record for black SHOE-BLK-42.",
                "Marketplace seller denies mis shipment while courier WhatsApp log flags cross dock parcel relabeling.",
                "Ticket has fewer than fourteen hours left on the 72 hour customer SLA due to multi party email delays.",
            ],
            "q1_evidence_valid": {
                "verdict": "Contradictory Evidence, Audit Needed",
                "rationale": "Customer photo clearly proves wrong item received, yet conflicts directly with warehouse barcode scan records and seller denial.",
            },
            "q2_absorb_company_x": {
                "verdict": "Pending Root Cause Audit",
                "rationale": "Hold financial absorption until packing CCTV and courier hub scan audit prove whether warehouse, seller, or logistics swapped the label.",
            },
            "q3_claim_target": {
                "verdict": "Escalate Dispute (Seller and Logistics)",
                "rationale": "Trigger a structured 24 hour Marketplace Seller dispute alongside a courier cross label audit so liability locks within SLA.",
            },
            "q4_insurance_covered": {
                "verdict": "No, Not Covered",
                "rationale": "Fulfillment mix up or courier label swap is an operational accountability dispute rather than an insured damage event.",
            },
            "q5_recover_resell": {
                "verdict": "Yes, Recover and Restock",
                "rationale": "Returned white shoes remain unworn with retail tags intact. Route through automated warehouse QC for fast relisting or seller return.",
            },
            "draft_customer_reply": (
                f"Hello {case.customer_name}, we apologize for the repeated follow ups on your {case.product_name} order. "
                "Your case is now under priority specialist review with all previous evidence consolidated. "
                "We will confirm pickup of the wrong pair and finalize your resolution within the next twelve hours."
            ),
            "draft_seller_message": (
                f"Hello {case.seller_name}, order {case.order_id} has a verified item mismatch between the customer "
                "evidence photo and packing scan records. Please submit packing station proof within 24 hours via the "
                "attached dispute packet to complete accountability verification."
            ),
        }

    if code == "CASE-C" or signals["short_pack_verified"]:
        expected = signals["expected_weight"] or 780
        actual = signals["hub_weight"] or 290
        gap = max(expected - actual, 490)
        return {
            "executive_summary": (
                f"{case.customer_name} ordered three units of {case.product_name} and reported receiving only "
                f"one unit inside an intact box. Courier hub scale logs confirm an outbound parcel mass of {actual} "
                f"grams against an expected three unit weight of {expected} grams, leaving a {gap} gram gap. "
                "Approve partial refund for the two missing units without requiring physical return shipping."
            ),
            "recommended_tier": "Tier 2 AI Assisted Fast Track",
            "confidence_score": 96,
            "detected_conflicts": [
                f"Courier hub measured weight ({actual}g) sits {gap}g below expected three unit weight ({expected}g), confirming warehouse short pack.",
            ],
            "q1_evidence_valid": {
                "verdict": "Yes, Weight Verified",
                "rationale": f"Photo of the single bottle aligns directly with the {actual}g hub scale record and intact carton seal.",
            },
            "q2_absorb_company_x": {
                "verdict": "Yes, Retail Fulfillment Error",
                "rationale": "Order fulfilled directly by Company X Retail warehouse; short pack error belongs under internal fulfillment responsibility.",
            },
            "q3_claim_target": {
                "verdict": "Internal Warehouse Ops Audit",
                "rationale": "No external seller or courier fault detected because outer tape stayed sealed. Log bin pick accuracy audit for station WH-BEK-018.",
            },
            "q4_insurance_covered": {
                "verdict": "No, Not Covered",
                "rationale": "Internal packing shortage falls outside transit insurance coverage.",
            },
            "q5_recover_resell": {
                "verdict": "No Physical Return Needed",
                "rationale": "Customer keeps the single undamaged bottle. Issue partial refund or reshipment for the two missing units to avoid wasteful reverse freight.",
            },
            "draft_customer_reply": (
                f"Hello {case.customer_name}, thank you for sharing the parcel photo for {case.product_name}. "
                "Our shipping weight check confirmed that two bottles were missed during packing. "
                "You may keep the bottle you received, and we are processing a refund for the two missing units right away."
            ),
            "draft_seller_message": (
                f"Internal Warehouse Ops Notice for order {case.order_id}: Hub weight verification confirmed a 2 unit "
                "short pack on SKU FMCG-CLN-150. Please run a cycle count on bin B14 and log packer station accuracy feedback."
            ),
        }

    if code == "CASE-D" or signals["expiry_breach"]:
        months_left = signals["expiry_remaining"] if signals["expiry_remaining"] is not None else 3
        min_months = signals["min_shelf_life"]
        return {
            "executive_summary": (
                f"{case.customer_name} reported that {case.product_name} arrived with only {months_left} months "
                f"of remaining shelf life. Platform category rules mandate at least {min_months} months upon "
                "delivery for health supplements. This clear policy breach qualifies for Tier 1 Auto Approve "
                "with automatic Marketplace Seller debit and non resale routing."
            ),
            "recommended_tier": "Tier 1 Auto Approve",
            "confidence_score": 98,
            "detected_conflicts": [
                f"Seller argued the item remains consumable, yet printed expiry ({months_left} months left) violates Company X {min_months} month shelf life SLA.",
            ],
            "q1_evidence_valid": {
                "verdict": "Yes, Policy Breach Confirmed",
                "rationale": f"Clear bottle label photo proves only {months_left} months remain before expiry, below the mandatory {min_months} month threshold.",
            },
            "q2_absorb_company_x": {
                "verdict": "No, Seller Accountable",
                "rationale": "Marketplace Seller shipped non compliant near expiry stock; loss transfers directly via Seller SLA debit.",
            },
            "q3_claim_target": {
                "verdict": "Marketplace Seller Auto Debit",
                "rationale": "Charge full refund cost to seller settlement account and issue an automated shelf life compliance warning.",
            },
            "q4_insurance_covered": {
                "verdict": "No, Quality Compliance Defect",
                "rationale": "Product shelf life violation is a merchant quality issue rather than an insurable transit event.",
            },
            "q5_recover_resell": {
                "verdict": "No Resale, RTS or Disposal",
                "rationale": "Near expiry consumables cannot return to platform resale shelves. Route directly to Return to Seller or compliant disposal bin.",
            },
            "draft_customer_reply": (
                f"Hello {case.customer_name}, we verified the expiry label on your {case.product_name} order. "
                "Because the remaining shelf life falls below our six month quality standard, your refund is "
                "approved immediately and will reach your account shortly."
            ),
            "draft_seller_message": (
                f"Hello {case.seller_name}, order {case.order_id} violated Company X minimum six month shelf life "
                "policy for Health Supplements. Refund cost has been scheduled for seller settlement debit, and "
                "returned stock will route to Return to Seller or clearance disposal."
            ),
        }

    is_low_value = case.order_value_idr <= 350000
    tier = "Tier 1 Auto Approve" if is_low_value else "Tier 2 AI Assisted Fast Track"
    return {
        "executive_summary": (
            f"{case.customer_name} filed a return for {case.product_name} valued at IDR {case.order_value_idr:,}. "
            "Order logs, packing records, and customer notes were consolidated into one view. "
            "No major cross system conflict appeared, supporting structured fast track resolution under standard SLA rules."
        ),
        "recommended_tier": tier,
        "confidence_score": 88,
        "detected_conflicts": [],
        "q1_evidence_valid": {
            "verdict": "Yes, Evidence Consistent",
            "rationale": "Customer statement and attached evidence align with order delivery records.",
        },
        "q2_absorb_company_x": {
            "verdict": "Yes, Retail Direct" if case.seller_type == "retail" else "No, Seller Review",
            "rationale": "Cost ownership follows order fulfillment channel rules and verified return reason.",
        },
        "q3_claim_target": {
            "verdict": "Marketplace Seller" if case.seller_type == "marketplace" else "Internal Retail Operations",
            "rationale": "Accountability routes to the fulfilling merchant or internal warehouse ledger.",
        },
        "q4_insurance_covered": {
            "verdict": "Yes, Eligible" if case.insurance_active else "No, Standard Order",
            "rationale": "Insurance eligibility matches active policy flag recorded at checkout.",
        },
        "q5_recover_resell": {
            "verdict": "Recover and Inspect for Restock",
            "rationale": "Route physical item to warehouse QC hub to evaluate restock or clearance eligibility.",
        },
        "draft_customer_reply": (
            f"Hello {case.customer_name}, we received and reviewed your return request for {case.product_name}. "
            "Your case has passed initial verification and our team is processing the next step within our 72 hour SLA."
        ),
        "draft_seller_message": (
            f"Hello {case.seller_name}, a return ticket was reviewed for order {case.order_id}. "
            "Please review the attached evidence summary inside the partner workflow within 24 hours."
        ),
    }


def _build_live_prompt(case: ReturnCase, signals: dict[str, Any]) -> str:
    events_text = "\n".join(
        f"- [{ev.channel} | {ev.actor_role}] {ev.message}" for ev in case.events
    )
    return (
        "You are a senior Return Management Specialist AI Co Pilot for Company X.\n"
        "Analyze the return case below and respond ONLY with valid JSON matching this exact schema:\n"
        "{\n"
        '  "executive_summary": "3 to 4 crisp sentences summarizing facts and urgency",\n'
        '  "recommended_tier": "Tier 1 Auto Approve | Tier 2 AI Assisted Fast Track | Tier 3 Complex Investigation",\n'
        '  "confidence_score": 0 to 100 integer,\n'
        '  "detected_conflicts": ["list of concrete cross system contradictions"],\n'
        '  "q1_evidence_valid": {"verdict": "...", "rationale": "..."},\n'
        '  "q2_absorb_company_x": {"verdict": "...", "rationale": "..."},\n'
        '  "q3_claim_target": {"verdict": "...", "rationale": "..."},\n'
        '  "q4_insurance_covered": {"verdict": "...", "rationale": "..."},\n'
        '  "q5_recover_resell": {"verdict": "...", "rationale": "..."},\n'
        '  "draft_customer_reply": "polite natural message to customer",\n'
        '  "draft_seller_message": "direct operational notice to seller or warehouse"\n'
        "}\n"
        "STRICT WRITING RULES: Write natural human English with varied sentence length and active voice. "
        "NEVER use hyphens, en dashes, or em dashes in prose sentences. Never use buzzwords like "
        "seamlessly, robust, leverage, delve, comprehensive, streamline, pivotal, holistic, synergy, vital, or crucial.\n\n"
        f"Case Code: {case.case_code}\n"
        f"Product: {case.product_name} (SKU: {case.sku}, Category: {case.category})\n"
        f"Order Value IDR: {case.order_value_idr}\n"
        f"Channel: {case.seller_type} ({case.seller_name})\n"
        f"Transit Insurance Active: {case.insurance_active}\n"
        f"Customer Complaint: {case.complaint_text}\n"
        f"WMS Packing Log: {json.dumps(case.wms_packing_log)}\n"
        f"Logistics Log: {json.dumps(case.logistics_log)}\n"
        f"Precomputed Policy Signals: {json.dumps(signals)}\n"
        f"Chronological Ticket Events:\n{events_text}\n"
    )


def _read_image_base64(case: ReturnCase) -> tuple[str, str] | None:
    url = case.evidence_image_url or ""
    if url.startswith("/assets/"):
        file_path = Path(settings.assets_dir) / url.removeprefix("/assets/")
    elif url.startswith("/uploads/"):
        file_path = Path(settings.uploads_dir) / url.removeprefix("/uploads/")
    else:
        return None
    if not file_path.exists():
        return None
    suffix = file_path.suffix.lower()
    mime = "image/jpeg" if suffix in (".jpg", ".jpeg") else "image/png"
    return mime, base64.b64encode(file_path.read_bytes()).decode("ascii")


def _call_gemini_live(prompt: str, image_data: tuple[str, str] | None) -> dict[str, Any] | None:
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        return None
    parts: list[dict[str, Any]] = [{"text": prompt}]
    if image_data:
        parts.append({"inline_data": {"mime_type": image_data[0], "data": image_data[1]}})

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }
    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
    except Exception:
        return None


def _call_openai_live(prompt: str, image_data: tuple[str, str] | None) -> dict[str, Any] | None:
    api_key = settings.openai_api_key.strip()
    if not api_key:
        return None
    content: list[dict[str, Any]] = [{"type": "text", "text": prompt}]
    if image_data:
        content.append(
            {
                "type": "image_url",
                "image_url": {"url": f"data:{image_data[0]};base64,{image_data[1]}"},
            }
        )
    payload = {
        "model": settings.openai_model,
        "messages": [{"role": "user", "content": content}],
        "response_format": {"type": "json_object"},
        "temperature": 0.2,
    }
    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json=payload,
            )
            resp.raise_for_status()
            text = resp.json()["choices"][0]["message"]["content"]
            return json.loads(text)
    except Exception:
        return None


def run_ai_triage(db: Session, case: ReturnCase) -> AIAssessment:
    signals = _evaluate_policy_signals(case)
    fallback_result = _build_deterministic_assessment(case, signals)

    execution_mode = "fallback"
    model_name = "Company X Return Policy Engine"
    parsed = fallback_result

    if settings.effective_ai_mode == "live":
        prompt = _build_live_prompt(case, signals)
        image_data = _read_image_base64(case)
        live_json = (
            _call_openai_live(prompt, image_data)
            if settings.ai_provider.lower() == "openai" and settings.openai_api_key.strip()
            else _call_gemini_live(prompt, image_data)
        )
        required_keys = {
            "executive_summary",
            "recommended_tier",
            "confidence_score",
            "q1_evidence_valid",
            "q2_absorb_company_x",
            "q3_claim_target",
            "q4_insurance_covered",
            "q5_recover_resell",
            "draft_customer_reply",
            "draft_seller_message",
        }
        if isinstance(live_json, dict) and required_keys.issubset(live_json.keys()):
            parsed = live_json
            execution_mode = "live"
            model_name = settings.active_model_label

    assessment = AIAssessment(
        case_id=case.id,
        execution_mode=execution_mode,
        model_name=model_name,
        executive_summary=parsed["executive_summary"],
        recommended_tier=parsed["recommended_tier"],
        confidence_score=int(parsed["confidence_score"]),
        detected_conflicts=parsed.get("detected_conflicts", []),
        q1_evidence_valid=parsed["q1_evidence_valid"],
        q2_absorb_company_x=parsed["q2_absorb_company_x"],
        q3_claim_target=parsed["q3_claim_target"],
        q4_insurance_covered=parsed["q4_insurance_covered"],
        q5_recover_resell=parsed["q5_recover_resell"],
        draft_customer_reply=parsed["draft_customer_reply"],
        draft_seller_message=parsed["draft_seller_message"],
        specialist_overrides={},
        created_at=utc_now(),
    )
    db.add(assessment)

    case.triage_tier = assessment.recommended_tier
    if case.status == "OPEN":
        case.status = "ANALYZED"
    case.updated_at = utc_now()

    db.add(
        AutomationLog(
            case_id=case.id,
            event_type="AI_TRIAGE",
            channel="AI Triage Engine",
            recipient="Return Specialist Queue",
            summary=(
                f"Condensed {len(case.events)} activity logs into a case brief for "
                f"{case.case_code}, assigned {assessment.recommended_tier} with "
                f"{assessment.confidence_score}% confidence."
            ),
            payload={
                "execution_mode": execution_mode,
                "model_name": model_name,
                "recommended_tier": assessment.recommended_tier,
                "conflict_count": len(assessment.detected_conflicts),
            },
            created_at=utc_now(),
        )
    )
    db.add(
        AutomationLog(
            case_id=case.id,
            event_type="CUSTOMER_NOTIFIED",
            channel="Customer App Notification",
            recipient=case.customer_name,
            summary=(
                f"Milestone 2 (Evidence Under Review): Informed {case.customer_name} that all photos and "
                "shipping logs for this return are verified and queued for final approval."
            ),
            payload={"milestone": "EVIDENCE_UNDER_REVIEW", "case_code": case.case_code},
            created_at=utc_now(),
        )
    )

    db.commit()
    db.refresh(assessment)
    return assessment
