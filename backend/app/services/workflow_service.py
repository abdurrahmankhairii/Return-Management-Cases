from typing import Any
from sqlalchemy.orm import Session

from app.models import (
    AIAssessment,
    AutomationLog,
    PostResolutionTask,
    ReturnCase,
    utc_now,
)
from app.schemas import DecisionApprovalIn, TaskUpdateIn


def _build_evidence_packet(case: ReturnCase, assessment: AIAssessment) -> dict[str, Any]:
    return {
        "case_code": case.case_code,
        "order_id": case.order_id,
        "sku": case.sku,
        "order_value_idr": case.order_value_idr,
        "evidence_image": case.evidence_image_url,
        "wms_scan": case.wms_packing_log,
        "logistics_record": case.logistics_log,
        "approved_tier": assessment.recommended_tier,
        "q3_accountability": assessment.q3_claim_target.get("verdict"),
        "q5_disposition": assessment.q5_recover_resell.get("verdict"),
    }


def _generate_case_tasks(case: ReturnCase, assessment: AIAssessment) -> list[PostResolutionTask]:
    packet = _build_evidence_packet(case, assessment)
    code = case.case_code.upper()
    q3_text = str(assessment.q3_claim_target.get("verdict", "")).lower()
    q4_text = str(assessment.q4_insurance_covered.get("verdict", "")).lower()
    q5_text = str(assessment.q5_recover_resell.get("verdict", "")).lower()

    tasks: list[PostResolutionTask] = []

    if code == "CASE-A" or ("yes" in q4_text and "logistics" in q3_text):
        tasks.extend(
            [
                PostResolutionTask(
                    case_id=case.id,
                    task_type="INSURANCE_CLAIM",
                    owner_team="Logistics and Insurance Desk",
                    title="Submit Insured Electronics Transit Claim Packet",
                    details=(
                        "Compiled invoice, courier AWB, outer dent record, and four unboxing photos "
                        "ready for insurer portal submission."
                    ),
                    evidence_packet=packet,
                    status="WAITING_PARTNER",
                    sla_hours=48,
                    hours_elapsed=0,
                    disposition_outcome="Claim Submitted to Insurer",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="WAREHOUSE_DISPOSITION",
                    owner_team="Warehouse Operations",
                    title="High Value Reverse Pickup and Salvage QC Routing",
                    details=(
                        "Zone HV2 transfer pre approved for High Value QC Hub. Hold damaged unit "
                        "for insurer inspection and salvage recovery."
                    ),
                    evidence_packet=packet,
                    status="IN_PROGRESS",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Salvage / Subrogation",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="FINANCE_ACTION",
                    owner_team="Finance Reconciliation",
                    title="Process Conditional Customer Refund and Recovery Ledger",
                    details=(
                        f"Queue IDR {case.order_value_idr:,} customer refund upon reverse pickup scan "
                        "and link receivable entry to active insurance claim ID."
                    ),
                    evidence_packet=packet,
                    status="PENDING",
                    sla_hours=4,
                    hours_elapsed=0,
                    disposition_outcome="Pending Recovery Offset",
                ),
            ]
        )
        return tasks

    if code == "CASE-B" or "complex" in assessment.recommended_tier.lower():
        tasks.extend(
            [
                PostResolutionTask(
                    case_id=case.id,
                    task_type="SELLER_DISPUTE",
                    owner_team="Seller Operations",
                    title="Marketplace Seller Evidence Dispute (24 Hour Timer)",
                    details=(
                        "Structured dispute packet sent to StrideLab Marketplace Store. Automated reminders "
                        "fire at 12 and 20 hours, with policy default debit at 24 hours if unanswered."
                    ),
                    evidence_packet=packet,
                    status="WAITING_PARTNER",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Awaiting Seller Proof",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="WAREHOUSE_DISPOSITION",
                    owner_team="Warehouse Operations",
                    title="Pull Station 4 Packing CCTV and Restock Unworn Shoes",
                    details=(
                        "Verify packing desk 4 video timestamp against barcode SHOE-BLK-42 scan and route "
                        "returned unworn white shoes into Restock QC bin automatically."
                    ),
                    evidence_packet=packet,
                    status="IN_PROGRESS",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Restock After QC",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="LOGISTICS_CLAIM",
                    owner_team="Logistics and Insurance Desk",
                    title="Courier Hub Cross Label Verification Ticket",
                    details=(
                        "Verify West Sorting Hub batch relabeling log for AWB-NSC-774120319 to lock "
                        "final accountability between seller and carrier."
                    ),
                    evidence_packet=packet,
                    status="WAITING_PARTNER",
                    sla_hours=48,
                    hours_elapsed=0,
                    disposition_outcome="Carrier Audit Open",
                ),
            ]
        )
        return tasks

    if code == "CASE-C" or "no physical return" in q5_text:
        partial_refund = round(case.order_value_idr * 2 / 3)
        tasks.extend(
            [
                PostResolutionTask(
                    case_id=case.id,
                    task_type="FINANCE_ACTION",
                    owner_team="Finance Reconciliation",
                    title="Execute 2 Unit Partial Refund Without Reverse Shipping",
                    details=(
                        f"Issue IDR {partial_refund:,} refund for two missing cleanser bottles verified by "
                        "courier 290g weight check. Customer retains the single delivered unit."
                    ),
                    evidence_packet=packet,
                    status="IN_PROGRESS",
                    sla_hours=4,
                    hours_elapsed=0,
                    disposition_outcome="Partial Refund Queued",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="WAREHOUSE_DISPOSITION",
                    owner_team="Warehouse Operations",
                    title="Internal Bin B14 Pick Accuracy Audit",
                    details=(
                        "Automated cycle count and packer station WH-BEK-018 feedback triggered for "
                        "SKU FMCG-CLN-150 short pack variance (490 grams short)."
                    ),
                    evidence_packet=packet,
                    status="PENDING",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Cycle Count Scheduled",
                ),
            ]
        )
        return tasks

    if code == "CASE-D" or "auto approve" in assessment.recommended_tier.lower():
        tasks.extend(
            [
                PostResolutionTask(
                    case_id=case.id,
                    task_type="FINANCE_ACTION",
                    owner_team="Finance Reconciliation",
                    title="Instant Customer Refund and Marketplace Seller Auto Debit",
                    details=(
                        f"Auto approve IDR {case.order_value_idr:,} customer refund under six month shelf "
                        "life policy and schedule automatic debit on NutriCare Wellness Store ledger."
                    ),
                    evidence_packet=packet,
                    status="COMPLETED",
                    sla_hours=4,
                    hours_elapsed=1,
                    disposition_outcome="Refund Issued and Seller Debited",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="SELLER_DISPUTE",
                    owner_team="Seller Operations",
                    title="Deliver Shelf Life Policy Breach Notice to Marketplace Seller",
                    details=(
                        "Automated compliance warning sent with batch label photo showing 3 months remaining "
                        "shelf life. Seller has 24 hours to select Return to Seller pickup or disposal."
                    ),
                    evidence_packet=packet,
                    status="WAITING_PARTNER",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Compliance Notice Sent",
                ),
                PostResolutionTask(
                    case_id=case.id,
                    task_type="WAREHOUSE_DISPOSITION",
                    owner_team="Warehouse Operations",
                    title="Route Near Expiry Consumables to Non Resale RTS Bin",
                    details=(
                        "Pre approved non resale rule skips normal resale QC and moves returned bottle "
                        "straight to Return to Seller or compliant disposal zone."
                    ),
                    evidence_packet=packet,
                    status="PENDING",
                    sla_hours=24,
                    hours_elapsed=0,
                    disposition_outcome="Return to Seller / Dispose",
                ),
            ]
        )
        return tasks

    tasks.extend(
        [
            PostResolutionTask(
                case_id=case.id,
                task_type="WAREHOUSE_DISPOSITION",
                owner_team="Warehouse Operations",
                title="Standard Reverse Arrival and QC Inspection",
                details="Pre approved zone transfer into Return QC Hub to determine restock or clearance.",
                evidence_packet=packet,
                status="PENDING",
                sla_hours=24,
                hours_elapsed=0,
                disposition_outcome="Restock After QC",
            ),
            PostResolutionTask(
                case_id=case.id,
                task_type="SELLER_DISPUTE" if case.seller_type == "marketplace" else "FINANCE_ACTION",
                owner_team="Seller Operations" if case.seller_type == "marketplace" else "Finance Reconciliation",
                title="Accountability Settlement and Refund Dispatch",
                details=f"Structured resolution packet dispatched for order {case.order_id}.",
                evidence_packet=packet,
                status="WAITING_PARTNER" if case.seller_type == "marketplace" else "IN_PROGRESS",
                sla_hours=24,
                hours_elapsed=0,
                disposition_outcome="In Processing",
            ),
        ]
    )
    return tasks


def approve_case_decision(
    db: Session,
    case: ReturnCase,
    assessment: AIAssessment,
    payload: DecisionApprovalIn,
) -> list[PostResolutionTask]:
    overrides: dict[str, dict[str, str]] = {}
    field_map = [
        ("q1_evidence_valid", payload.q1_verdict),
        ("q2_absorb_company_x", payload.q2_verdict),
        ("q3_claim_target", payload.q3_verdict),
        ("q4_insurance_covered", payload.q4_verdict),
        ("q5_recover_resell", payload.q5_verdict),
    ]
    for field_name, new_verdict in field_map:
        if new_verdict and new_verdict.strip():
            current = dict(getattr(assessment, field_name) or {})
            old_verdict = current.get("verdict", "")
            if new_verdict.strip() != old_verdict:
                overrides[field_name] = {"ai_verdict": old_verdict, "specialist_verdict": new_verdict.strip()}
                current["verdict"] = new_verdict.strip()
                setattr(assessment, field_name, current)

    if payload.customer_reply and payload.customer_reply.strip():
        assessment.draft_customer_reply = payload.customer_reply.strip()
    if payload.seller_message and payload.seller_message.strip():
        assessment.draft_seller_message = payload.seller_message.strip()

    assessment.specialist_overrides = overrides
    assessment.approved_by = payload.approved_by
    assessment.approved_at = utc_now()

    db.query(PostResolutionTask).filter(PostResolutionTask.case_id == case.id).delete()
    db.flush()

    created_tasks = _generate_case_tasks(case, assessment)
    for task in created_tasks:
        db.add(task)
    db.flush()

    case.status = "IN_RECOVERY"
    case.updated_at = utc_now()

    db.add(
        AutomationLog(
            case_id=case.id,
            event_type="DECISION_APPROVED",
            channel="Return Operations Workbench",
            recipient=payload.approved_by,
            summary=(
                f"{payload.approved_by} approved 5 question verdicts for {case.case_code} "
                f"({len(overrides)} specialist override logged) and triggered {len(created_tasks)} "
                "automated post resolution tasks."
            ),
            payload={"overrides": overrides, "task_count": len(created_tasks)},
            created_at=utc_now(),
        )
    )

    for task in created_tasks:
        db.add(
            AutomationLog(
                case_id=case.id,
                task_id=task.id,
                event_type="TASK_DISPATCHED",
                channel=f"{task.owner_team} Queue",
                recipient=task.owner_team,
                summary=f"Dispatched {task.title} with {task.sla_hours} hour SLA target.",
                payload={"task_type": task.task_type, "sla_hours": task.sla_hours},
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
                f"Milestone 3 (Resolution Approved): Sent proactive update to {case.customer_name}: "
                f'"{assessment.draft_customer_reply}"'
            ),
            payload={"milestone": "RESOLUTION_APPROVED", "message": assessment.draft_customer_reply},
            created_at=utc_now(),
        )
    )

    db.commit()
    for task in created_tasks:
        db.refresh(task)
    return created_tasks


def update_task_status(db: Session, task: PostResolutionTask, payload: TaskUpdateIn) -> PostResolutionTask:
    old_status = task.status
    task.status = payload.status
    if payload.disposition_outcome is not None:
        task.disposition_outcome = payload.disposition_outcome
    task.updated_at = utc_now()

    case = db.query(ReturnCase).filter(ReturnCase.id == task.case_id).first()

    db.add(
        AutomationLog(
            case_id=task.case_id,
            task_id=task.id,
            event_type="TASK_DISPATCHED",
            channel=f"{task.owner_team} Hub",
            recipient=task.owner_team,
            summary=(
                f"Updated task [{task.title}] from {old_status} to {task.status}"
                + (f" ({task.disposition_outcome})." if task.disposition_outcome else ".")
            ),
            payload={"old_status": old_status, "new_status": task.status, "note": payload.note},
            created_at=utc_now(),
        )
    )

    if case:
        open_remaining = (
            db.query(PostResolutionTask)
            .filter(
                PostResolutionTask.case_id == case.id,
                PostResolutionTask.status.notin_(["COMPLETED", "AUTO_RULED"]),
            )
            .count()
        )
        if open_remaining == 0:
            case.status = "CLOSED"
            case.updated_at = utc_now()
            db.add(
                AutomationLog(
                    case_id=case.id,
                    task_id=task.id,
                    event_type="CUSTOMER_NOTIFIED",
                    channel="Customer App Notification",
                    recipient=case.customer_name,
                    summary=(
                        f"Milestone 4 (Refund and Recovery Completed): Closed {case.case_code} and "
                        f"notified {case.customer_name} that all refund and inventory actions are complete."
                    ),
                    payload={"milestone": "RECOVERY_COMPLETED", "case_code": case.case_code},
                    created_at=utc_now(),
                )
            )

    db.commit()
    db.refresh(task)
    return task


def simulate_sla_time(db: Session, hours: int = 24) -> dict[str, Any]:
    cases = db.query(ReturnCase).filter(ReturnCase.status != "CLOSED").all()
    for case in cases:
        case.virtual_clock_offset_hours += hours
        case.updated_at = utc_now()

    open_tasks = (
        db.query(PostResolutionTask)
        .filter(PostResolutionTask.status.notin_(["COMPLETED", "AUTO_RULED"]))
        .all()
    )

    triggered_events: list[str] = []
    escalations = 0
    auto_rulings = 0
    reminders = 0

    for task in open_tasks:
        task.hours_elapsed += hours
        task.updated_at = utc_now()
        case = db.query(ReturnCase).filter(ReturnCase.id == task.case_id).first()
        case_code = case.case_code if case else f"CASE-{task.case_id}"

        if task.task_type == "SELLER_DISPUTE":
            if task.hours_elapsed >= 24:
                task.status = "AUTO_RULED"
                task.disposition_outcome = "Auto Debit Enforced (24h Seller SLA Expired)"
                auto_rulings += 1
                msg = (
                    f"24h Seller SLA expired on {case_code}: System enforced policy default ruling "
                    "and triggered automatic Marketplace Seller settlement debit."
                )
                triggered_events.append(msg)
                db.add(
                    AutomationLog(
                        case_id=task.case_id,
                        task_id=task.id,
                        event_type="SELLER_AUTO_DEBIT",
                        channel="Seller Settlement Engine",
                        recipient=case.seller_name if case else "Marketplace Seller",
                        summary=msg,
                        payload={"hours_elapsed": task.hours_elapsed, "sla_hours": task.sla_hours},
                        created_at=utc_now(),
                    )
                )
            elif task.hours_elapsed >= 12:
                reminders += 1
                msg = (
                    f"Automated reminder sent to Marketplace Seller on {case_code} "
                    f"({task.hours_elapsed}h elapsed of {task.sla_hours}h dispute window)."
                )
                triggered_events.append(msg)
                db.add(
                    AutomationLog(
                        case_id=task.case_id,
                        task_id=task.id,
                        event_type="SLA_REMINDER",
                        channel="Seller Portal Alert",
                        recipient=case.seller_name if case else "Marketplace Seller",
                        summary=msg,
                        payload={"hours_elapsed": task.hours_elapsed},
                        created_at=utc_now(),
                    )
                )

        elif task.task_type == "WAREHOUSE_DISPOSITION" and task.hours_elapsed >= 18:
            task.status = "ESCALATED"
            escalations += 1
            msg = (
                f"Warehouse SLA escalation on {case_code}: Item sat {task.hours_elapsed}h without "
                "final QC completion. Escalated directly to Warehouse Operations Supervisor."
            )
            triggered_events.append(msg)
            db.add(
                AutomationLog(
                    case_id=task.case_id,
                    task_id=task.id,
                    event_type="SUPERVISOR_ESCALATION",
                    channel="Warehouse Supervisor Alert",
                    recipient="Warehouse Operations Supervisor",
                    summary=msg,
                    payload={"hours_elapsed": task.hours_elapsed, "sla_hours": task.sla_hours},
                    created_at=utc_now(),
                )
            )

        elif task.task_type in ("LOGISTICS_CLAIM", "INSURANCE_CLAIM"):
            if task.hours_elapsed >= 48:
                task.status = "ESCALATED"
                escalations += 1
                msg = (
                    f"Partner claim overdue on {case_code} ({task.hours_elapsed}h elapsed). "
                    "Escalated to Logistics Partnership Manager and added to weekly SLA scorecard."
                )
                triggered_events.append(msg)
                db.add(
                    AutomationLog(
                        case_id=task.case_id,
                        task_id=task.id,
                        event_type="SUPERVISOR_ESCALATION",
                        channel="Logistics Partner Scorecard",
                        recipient="Logistics Partnership Manager",
                        summary=msg,
                        payload={"hours_elapsed": task.hours_elapsed},
                        created_at=utc_now(),
                    )
                )
            elif task.hours_elapsed >= 24:
                reminders += 1
                msg = (
                    f"Automated 24h claim status check dispatched to Logistics and Insurance Desk "
                    f"for {case_code}."
                )
                triggered_events.append(msg)
                db.add(
                    AutomationLog(
                        case_id=task.case_id,
                        task_id=task.id,
                        event_type="SLA_REMINDER",
                        channel="Partner Claim Digest",
                        recipient="Logistics and Insurance Desk",
                        summary=msg,
                        payload={"hours_elapsed": task.hours_elapsed},
                        created_at=utc_now(),
                    )
                )

        elif task.task_type == "FINANCE_ACTION" and task.hours_elapsed >= 4:
            task.status = "COMPLETED"
            task.disposition_outcome = "Batch Settled Automatically"
            msg = f"Finance batch feed settled {case_code} refund and recovery ledger automatically."
            triggered_events.append(msg)
            db.add(
                AutomationLog(
                    case_id=task.case_id,
                    task_id=task.id,
                    event_type="TASK_DISPATCHED",
                    channel="Finance Reconciliation Feed",
                    recipient="Finance System",
                    summary=msg,
                    payload={"hours_elapsed": task.hours_elapsed},
                    created_at=utc_now(),
                )
            )

    db.add(
        AutomationLog(
            case_id=None,
            event_type="TIME_SIMULATED",
            channel="SLA Clock Simulator",
            recipient="Operations Command Center",
            summary=(
                f"Advanced SLA clock +{hours} hours across active tasks: {escalations} supervisor "
                f"escalations, {auto_rulings} seller auto debit rulings, and {reminders} automated reminders."
            ),
            payload={
                "hours_added": hours,
                "escalations": escalations,
                "auto_rulings": auto_rulings,
                "reminders": reminders,
            },
            created_at=utc_now(),
        )
    )
    db.commit()

    return {
        "hours_added": hours,
        "tasks_evaluated": len(open_tasks),
        "escalations": escalations,
        "auto_rulings": auto_rulings,
        "reminders": reminders,
        "triggered_events": triggered_events,
    }


def compute_impact_metrics(db: Session, daily_volume: int = 390) -> dict[str, Any]:
    daily_volume = max(100, min(daily_volume, 1000))
    baseline_volume = 300
    specialists = 18
    productive_hours_per_staff = 6.5
    team_capacity_hours = round(specialists * productive_hours_per_staff, 1)

    as_is_touch_min = 30.0
    to_be_touch_min = 12.0

    as_is_hours_today = round((baseline_volume * as_is_touch_min) / 60.0, 1)
    as_is_hours_projected = round((daily_volume * as_is_touch_min) / 60.0, 1)
    to_be_hours_projected = round((daily_volume * to_be_touch_min) / 60.0, 1)

    extra_staff_needed_as_is = max(
        0, int(round((as_is_hours_projected - team_capacity_hours) / productive_hours_per_staff))
    )
    capacity_buffer_pct = round(
        ((team_capacity_hours - to_be_hours_projected) / team_capacity_hours) * 100.0, 1
    )

    total_cases_db = db.query(ReturnCase).count()
    analyzed_cases_db = db.query(ReturnCase).filter(ReturnCase.triage_tier.isnot(None)).count()
    approved_cases_db = (
        db.query(ReturnCase).filter(ReturnCase.status.in_(["IN_RECOVERY", "CLOSED"])).count()
    )
    total_tasks_db = db.query(PostResolutionTask).count()
    total_logs_db = db.query(AutomationLog).count()

    return {
        "simulated_daily_volume": daily_volume,
        "baseline_daily_volume": baseline_volume,
        "team_headcount_assumption": specialists,
        "team_daily_capacity_hours": team_capacity_hours,
        "live_workbench_counts": {
            "total_cases": total_cases_db,
            "analyzed_cases": analyzed_cases_db,
            "approved_cases": approved_cases_db,
            "active_post_resolution_tasks": total_tasks_db,
            "automated_events_logged": total_logs_db,
        },
        "capacity_comparison": [
            {
                "scenario": "Today (300/day As Is)",
                "as_is_hours": as_is_hours_today,
                "to_be_hours": round((baseline_volume * to_be_touch_min) / 60.0, 1),
                "capacity_ceiling": team_capacity_hours,
            },
            {
                "scenario": f"Projected ({daily_volume}/day)",
                "as_is_hours": as_is_hours_projected,
                "to_be_hours": to_be_hours_projected,
                "capacity_ceiling": team_capacity_hours,
            },
        ],
        "handling_time_breakdown": [
            {"stage": "History Re Reading and Context Switch", "as_is_min": 12, "to_be_min": 3},
            {"stage": "Evidence Review and Policy Check", "as_is_min": 10, "to_be_min": 6},
            {"stage": "Manual Post Decision Follow Up", "as_is_min": 8, "to_be_min": 3},
        ],
        "kpi_scorecard": [
            {
                "metric": "3 Day SLA Breach Rate",
                "baseline": "20% (60 cases/day)",
                "target": "Under 5% (under 20 cases/day)",
                "source": "Operational Baseline",
            },
            {
                "metric": "Average Active Handling Time",
                "baseline": "30 min/case (15 to 60 min range)",
                "target": "12 min/case (60% faster)",
                "source": "Capacity Model Assumption",
            },
            {
                "metric": "Daily Team Hours Needed at Forecast",
                "baseline": f"{as_is_hours_projected} hrs/day (+{extra_staff_needed_as_is} extra staff needed)",
                "target": f"{to_be_hours_projected} hrs/day ({capacity_buffer_pct}% capacity buffer)",
                "source": "Capacity Model Assumption",
            },
            {
                "metric": "Inter Agent Performance Variance",
                "baseline": "High (unstandardized judgment)",
                "target": "Under 10% deviation",
                "source": "Operational Baseline",
            },
            {
                "metric": "Warehouse Disposition Cycle",
                "baseline": "11 days average idle time",
                "target": "3 days or fewer",
                "source": "Model Assumption",
            },
            {
                "metric": "Financial Recovery Capture Rate",
                "baseline": "82% (18% claim leakage)",
                "target": "95% or higher",
                "source": "Model Assumption",
            },
            {
                "metric": "Customer Service Repeat Contacts",
                "baseline": "1.8 contacts per return case",
                "target": "Under 0.6 contacts per case",
                "source": "Model Assumption",
            },
        ],
        "verified_facts": [
            "Current volume sits around 300 return cases per day under a strict 3 day (72 hour) SLA.",
            "Roughly 20% of cases (60 per day) exceed the 3 day SLA under manual coordination.",
            "Volume is forecast to rise 30% (to 390 cases/day) within six months with flat headcount.",
            "Marketplace sellers represent roughly 65% of total platform order volume.",
            "Active case investigation takes 15 to 60 minutes, excluding clarification wait time and history review.",
            "Core RMS connects to Case Management, Logistics, and Finance, while post decision recovery historically ran outside the system.",
        ],
        "explicit_assumptions": [
            "Return Team headcount modeled at 18 active specialists delivering 6.5 productive hours/day (117 hrs/day total capacity).",
            "Baseline average active touch time modeled at 30 minutes/case (12 min history review, 10 min evidence check, 8 min manual follow up).",
            "Blended return order value modeled at IDR 450,000 across electronics, footwear, personal care, and supplements.",
            "Triage tier mix modeled at 30% Tier 1 Auto Approve, 45% Tier 2 AI Assisted Fast Track, and 25% Tier 3 Complex Investigation.",
            "Baseline warehouse disposition idle time modeled at 11 days and financial claim leakage modeled at 18%.",
        ],
    }
