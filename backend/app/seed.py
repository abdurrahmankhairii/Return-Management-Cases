from datetime import timedelta
from sqlalchemy.orm import Session

from app.models import (
    AIAssessment,
    AutomationLog,
    CaseEvent,
    PostResolutionTask,
    ReturnCase,
    utc_now,
)


def seed_initial_cases(db: Session, force: bool = False) -> list[ReturnCase]:
    existing_count = db.query(ReturnCase).count()
    if existing_count > 0 and not force:
        return db.query(ReturnCase).order_by(ReturnCase.id).all()

    if force:
        db.query(AutomationLog).delete()
        db.query(PostResolutionTask).delete()
        db.query(AIAssessment).delete()
        db.query(CaseEvent).delete()
        db.query(ReturnCase).delete()
        db.commit()

    now = utc_now()

    cases_payload = [
        {
            "case_code": "CASE-A",
            "title": "Cracked Smartphone Screen During Weekend Promotion",
            "order_id": "ORD-2026-88412",
            "customer_name": "Nadia Pratama",
            "product_name": "NovaPhone Pro 15 256GB (Weekend Promo)",
            "sku": "PHN-PRO15-256",
            "category": "Electronics",
            "order_value_idr": 6499000,
            "seller_type": "marketplace",
            "seller_name": "GadgetHub Official Marketplace",
            "insurance_active": True,
            "complaint_text": (
                "I opened the delivery parcel right after the courier handed it over. "
                "The smartphone glass is cracked across the upper right screen even though "
                "the inner retail seal looked intact. I uploaded unboxing photos immediately "
                "and need a fast replacement or refund."
            ),
            "evidence_image_url": "/assets/case_a_smartphone_crack.png",
            "wms_packing_log": {
                "scanned_sku": "PHN-PRO15-256",
                "packer_id": "MP-HUB-119",
                "packed_at": (now - timedelta(hours=36)).isoformat(),
                "packed_weight_grams": 540,
                "expected_weight_grams": 540,
                "seal_status": "Factory seal verified before courier handover",
            },
            "logistics_log": {
                "courier_name": "FastLine Express",
                "airway_bill": "AWB-FLX-991048221",
                "hub_weight_grams": 545,
                "delivered_at": (now - timedelta(hours=22)).isoformat(),
                "transit_notes": "Parcel routed through Jakarta East sorting hub. Minor outer corner dent noted at drop off.",
            },
            "triage_tier": None,
            "status": "OPEN",
            "sla_deadline": now + timedelta(hours=44),
            "events": [
                ("CUSTOMER", "RMS", "Submitted return request with four clear photos of the cracked display fourteen minutes after delivery.", 21),
                ("CS", "RMS", "Logged initial complaint ticket and told customer that Return Team will review within three working days.", 20),
                ("SELLER", "WHATSAPP", "Seller admin replied on WhatsApp group claiming the device passed factory QC and double bubble wrap before pickup.", 18),
                ("CS", "EMAIL", "Forwarded seller WhatsApp screenshot to Return Coordinator via email thread and asked whether transit insurance applies.", 16),
                ("LOGISTICS", "PORTAL", "Courier partner requested AWB copy, invoice value, and outer corner dent photo inside external claim portal.", 12),
                ("WAREHOUSE", "EXCEL", "Added pending row to Return Recovery Excel tracker waiting for approval on which high value hub receives the phone.", 8),
                ("CUSTOMER", "RMS", "Customer contacted CS again asking why nobody has shared an update after almost one full day.", 4),
            ],
        },
        {
            "case_code": "CASE-B",
            "title": "Wrong Running Shoes Color and Model Despite Correct Packing Scan",
            "order_id": "ORD-2026-87905",
            "customer_name": "Dimas Santoso",
            "product_name": "AeroRun Pro Black Running Shoes Size 42",
            "sku": "SHOE-BLK-42",
            "category": "Sports Footwear",
            "order_value_idr": 1299000,
            "seller_type": "marketplace",
            "seller_name": "StrideLab Marketplace Store",
            "insurance_active": False,
            "complaint_text": (
                "I ordered black AeroRun Pro running shoes in size 42, yet the box contained "
                "a white pair of PaceLite V2 shoes instead. I submitted this return on the same day "
                "with full photos of the shoes and shipping label. Why do I have to repeat this story "
                "to different agents?"
            ),
            "evidence_image_url": "/assets/case_b_white_shoes_mismatch.png",
            "wms_packing_log": {
                "scanned_sku": "SHOE-BLK-42",
                "packer_id": "WH-JKT-042",
                "packed_at": (now - timedelta(hours=68)).isoformat(),
                "packed_weight_grams": 890,
                "expected_weight_grams": 890,
                "seal_status": "Barcode scan matched SHOE-BLK-42 at packing desk 4",
            },
            "logistics_log": {
                "courier_name": "Nusantara Cargo",
                "airway_bill": "AWB-NSC-774120319",
                "hub_weight_grams": 885,
                "delivered_at": (now - timedelta(hours=58)).isoformat(),
                "transit_notes": "Cross dock relabeling occurred at West Sorting Hub during peak batch.",
            },
            "triage_tier": None,
            "status": "OPEN",
            "sla_deadline": now + timedelta(hours=14),
            "events": [
                ("CUSTOMER", "RMS", "Opened same day complaint showing white PaceLite V2 shoes beside the order slip for black AeroRun Pro.", 57),
                ("CS", "RMS", "Asked customer to upload another picture of the box barcode even though it appeared in the first attachment.", 52),
                ("WAREHOUSE", "EMAIL", "Warehouse clerk replied by email confirming packer station 4 scanned SKU SHOE-BLK-42 cleanly.", 45),
                ("SELLER", "EMAIL", "Marketplace seller disputed financial liability and insisted the right stock left their facility.", 39),
                ("WAREHOUSE", "EMAIL", "Return coordinator emailed warehouse supervisor and inventory controller asking to inspect CCTV footage.", 31),
                ("LOGISTICS", "WHATSAPP", "Courier coordinator mentioned in WhatsApp chat that two shoe parcels were relabeled during peak sorting.", 24),
                ("CUSTOMER", "RMS", "Customer escalated ticket saying answers keep changing and no decision arrived after two days.", 9),
                ("SYSTEM", "RMS", "SLA warning triggered: fewer than fourteen hours remain before breaching the strict 72 hour target.", 2),
            ],
        },
        {
            "case_code": "CASE-C",
            "title": "Short Pack Claim: 1 Facial Cleanser Received Out of 3 Ordered",
            "order_id": "ORD-2026-88540",
            "customer_name": "Rina Wijaya",
            "product_name": "PureGlow Facial Cleanser 150ml (Qty 3)",
            "sku": "FMCG-CLN-150",
            "category": "Personal Care",
            "order_value_idr": 267000,
            "seller_type": "retail",
            "seller_name": "Company X Retail Direct",
            "insurance_active": False,
            "complaint_text": (
                "My order clearly lists three bottles of PureGlow facial cleanser, but the sealed box "
                "only had one bottle inside. I attached a photo of the open box contents. Please send "
                "the missing two units or refund the difference."
            ),
            "evidence_image_url": "/assets/case_c_single_cleanser_parcel.png",
            "wms_packing_log": {
                "scanned_sku": "FMCG-CLN-150",
                "ordered_qty": 3,
                "packer_id": "WH-BEK-018",
                "packed_at": (now - timedelta(hours=40)).isoformat(),
                "packed_weight_grams": 290,
                "expected_weight_grams": 780,
                "seal_status": "Standard carton tape intact",
            },
            "logistics_log": {
                "courier_name": "Company X Express",
                "airway_bill": "AWB-CMX-550192884",
                "hub_weight_grams": 290,
                "delivered_at": (now - timedelta(hours=26)).isoformat(),
                "transit_notes": "Parcel arrived clean with intact outer tape. Hub scale recorded 290 grams.",
            },
            "triage_tier": None,
            "status": "OPEN",
            "sla_deadline": now + timedelta(hours=46),
            "events": [
                ("CUSTOMER", "RMS", "Reported receiving 1 bottle instead of 3 with photo of open parcel and short text explanation.", 25),
                ("CS", "RMS", "Created follow up note asking customer if the outer tape looked cut during transit.", 22),
                ("CUSTOMER", "RMS", "Customer confirmed tape was completely intact and box only fit one bottle comfortably.", 19),
                ("WAREHOUSE", "EXCEL", "Inventory clerk logged manual stock count check in spreadsheet for bin B14.", 14),
                ("LOGISTICS", "PORTAL", "Hub scale record confirmed outbound weight at 290 grams compared to 780 grams expected for three units.", 10),
                ("CS", "WHATSAPP", "Pinged Return Team on WhatsApp asking if partial refund can proceed without returning the single good bottle.", 5),
            ],
        },
        {
            "case_code": "CASE-D",
            "title": "Vitamin Supplements Delivered With Only 3 Months Remaining Shelf Life",
            "order_id": "ORD-2026-88601",
            "customer_name": "Budi Hartono",
            "product_name": "Daily Vitamin C 1000mg 60 Tablets",
            "sku": "HLTH-VITC-60",
            "category": "Health Supplements",
            "order_value_idr": 185000,
            "seller_type": "marketplace",
            "seller_name": "NutriCare Wellness Store",
            "insurance_active": False,
            "complaint_text": (
                "I bought these vitamin supplements for daily family use, then noticed the printed "
                "expiry date is March 2027, which is only three months away. I do not feel comfortable "
                "consuming near expiry supplements and want an immediate return approval."
            ),
            "evidence_image_url": "/assets/case_d_vitamin_near_expiry.png",
            "wms_packing_log": {
                "scanned_sku": "HLTH-VITC-60",
                "packer_id": "MP-NUTRI-09",
                "packed_at": (now - timedelta(hours=30)).isoformat(),
                "packed_weight_grams": 220,
                "expected_weight_grams": 220,
                "expiry_date": "2027-03-15",
                "expiry_months_remaining": 3,
                "min_policy_shelf_life_months": 6,
                "seal_status": "Bottle cap seal intact",
            },
            "logistics_log": {
                "courier_name": "FastLine Express",
                "airway_bill": "AWB-FLX-991053102",
                "hub_weight_grams": 225,
                "delivered_at": (now - timedelta(hours=18)).isoformat(),
                "transit_notes": "Delivered on schedule with zero transit damage.",
            },
            "triage_tier": None,
            "status": "OPEN",
            "sla_deadline": now + timedelta(hours=54),
            "events": [
                ("CUSTOMER", "RMS", "Submitted return ticket with close up batch photo showing expiry date of 15 March 2027.", 17),
                ("CS", "RMS", "Verified photo legibility and tagged Health Supplements policy threshold (minimum 6 months shelf life).", 15),
                ("SELLER", "PORTAL", "Seller claimed the product is still safe to consume before expiry and asked to reject the return.", 11),
                ("CS", "EMAIL", "Escalated to Return Team by email asking whether platform policy overrides seller objection automatically.", 7),
                ("WAREHOUSE", "WHATSAPP", "Warehouse team noted on WhatsApp not to restock near expiry supplements into resale shelves.", 4),
                ("CUSTOMER", "RMS", "Customer sent repeat message saying the platform should approve clear expiry violations immediately.", 2),
            ],
        },
    ]

    created_cases: list[ReturnCase] = []
    for item in cases_payload:
        events_data = item.pop("events")
        case = ReturnCase(**item)
        db.add(case)
        db.flush()

        for actor_role, channel, message, hours_ago in events_data:
            db.add(
                CaseEvent(
                    case_id=case.id,
                    actor_role=actor_role,
                    channel=channel,
                    message=message,
                    created_at=now - timedelta(hours=hours_ago),
                )
            )

        db.add(
            AutomationLog(
                case_id=case.id,
                event_type="CUSTOMER_NOTIFIED",
                channel="Customer App Notification",
                recipient=case.customer_name,
                summary=(
                    f"Milestone 1 (Intake Confirmed): Ticket {case.case_code} logged cleanly inside "
                    f"Return Operations Workbench with active 72 hour SLA tracking."
                ),
                payload={"milestone": "INTAKE_CONFIRMED", "order_id": case.order_id},
                created_at=now - timedelta(hours=events_data[0][3]),
            )
        )
        created_cases.append(case)

    db.commit()
    return created_cases
