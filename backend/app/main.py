from contextlib import asynccontextmanager
from datetime import timedelta
from pathlib import Path
import uuid

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import Base, SessionLocal, engine, get_db
from app.generate_assets import WATERMARK, ensure_sample_assets
from app.models import (
    AIAssessment,
    AutomationLog,
    CaseEvent,
    PostResolutionTask,
    ReturnCase,
    utc_now,
)
from app.schemas import (
    AIAssessmentOut,
    AutomationLogOut,
    DecisionApprovalIn,
    HealthOut,
    PostResolutionTaskOut,
    ReturnCaseDetailOut,
    ReturnCaseSummaryOut,
    SimulateTimeIn,
    TaskUpdateIn,
)
from app.seed import seed_initial_cases
from app.services.ai_service import run_ai_triage
from app.services.workflow_service import (
    approve_case_decision,
    compute_impact_metrics,
    simulate_sla_time,
    update_task_status,
)


def _remaining_sla_hours(case: ReturnCase) -> float:
    effective_now = utc_now() + timedelta(hours=case.virtual_clock_offset_hours)
    delta_hours = (case.sla_deadline - effective_now).total_seconds() / 3600.0
    return round(delta_hours, 1)


def _to_case_summary(case: ReturnCase) -> ReturnCaseSummaryOut:
    return ReturnCaseSummaryOut(
        id=case.id,
        case_code=case.case_code,
        title=case.title,
        order_id=case.order_id,
        customer_name=case.customer_name,
        product_name=case.product_name,
        sku=case.sku,
        category=case.category,
        order_value_idr=case.order_value_idr,
        seller_type=case.seller_type,
        seller_name=case.seller_name,
        insurance_active=case.insurance_active,
        evidence_image_url=case.evidence_image_url,
        triage_tier=case.triage_tier,
        status=case.status,
        sla_deadline=case.sla_deadline,
        sla_remaining_hours=_remaining_sla_hours(case),
        virtual_clock_offset_hours=case.virtual_clock_offset_hours,
        event_count=len(case.events),
        task_count=len(case.tasks),
        has_assessment=len(case.assessments) > 0,
        created_at=case.created_at,
    )


def _to_task_out(task: PostResolutionTask, case: ReturnCase | None = None) -> PostResolutionTaskOut:
    linked_case = case or task.return_case
    return PostResolutionTaskOut(
        id=task.id,
        case_id=task.case_id,
        case_code=linked_case.case_code if linked_case else None,
        product_name=linked_case.product_name if linked_case else None,
        task_type=task.task_type,
        owner_team=task.owner_team,
        title=task.title,
        details=task.details,
        evidence_packet=task.evidence_packet or {},
        status=task.status,
        sla_hours=task.sla_hours,
        hours_elapsed=task.hours_elapsed,
        disposition_outcome=task.disposition_outcome,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _to_log_out(log: AutomationLog) -> AutomationLogOut:
    return AutomationLogOut(
        id=log.id,
        case_id=log.case_id,
        case_code=log.return_case.case_code if log.return_case else None,
        task_id=log.task_id,
        event_type=log.event_type,
        channel=log.channel,
        recipient=log.recipient,
        summary=log.summary,
        payload=log.payload or {},
        created_at=log.created_at,
    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_directories()
    ensure_sample_assets(settings.assets_dir)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_cases(db, force=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Company X Return Operations Workbench API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.ensure_directories()
app.mount("/assets", StaticFiles(directory=settings.assets_dir), name="assets")
app.mount("/uploads", StaticFiles(directory=settings.uploads_dir), name="uploads")


@app.get("/api/health", response_model=HealthOut)
def health_check(db: Session = Depends(get_db)) -> HealthOut:
    db.query(ReturnCase).limit(1).all()
    return HealthOut(
        status="ok",
        database="connected",
        ai_mode=settings.effective_ai_mode,
        model_name=settings.active_model_label,
        watermark=WATERMARK,
    )


@app.get("/api/cases", response_model=list[ReturnCaseSummaryOut])
def list_cases(
    tier: str | None = Query(default=None),
    status: str | None = Query(default=None),
    seller_type: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ReturnCaseSummaryOut]:
    query = db.query(ReturnCase).options(
        joinedload(ReturnCase.events),
        joinedload(ReturnCase.assessments),
        joinedload(ReturnCase.tasks),
    )
    if tier and tier != "ALL":
        query = query.filter(ReturnCase.triage_tier == tier)
    if status and status != "ALL":
        query = query.filter(ReturnCase.status == status)
    if seller_type and seller_type != "ALL":
        query = query.filter(ReturnCase.seller_type == seller_type)

    cases = query.order_by(ReturnCase.sla_deadline.asc()).all()
    if search and search.strip():
        needle = search.strip().lower()
        cases = [
            c
            for c in cases
            if needle in c.case_code.lower()
            or needle in c.title.lower()
            or needle in c.product_name.lower()
            or needle in c.customer_name.lower()
            or needle in c.order_id.lower()
        ]
    return [_to_case_summary(c) for c in cases]


@app.get("/api/cases/{case_id}", response_model=ReturnCaseDetailOut)
def get_case_detail(case_id: int, db: Session = Depends(get_db)) -> ReturnCaseDetailOut:
    case = (
        db.query(ReturnCase)
        .options(
            joinedload(ReturnCase.events),
            joinedload(ReturnCase.assessments),
            joinedload(ReturnCase.tasks),
            joinedload(ReturnCase.logs),
        )
        .filter(ReturnCase.id == case_id)
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Return case not found")

    summary = _to_case_summary(case)
    latest = case.assessments[0] if case.assessments else None
    return ReturnCaseDetailOut(
        **summary.model_dump(),
        complaint_text=case.complaint_text,
        wms_packing_log=case.wms_packing_log or {},
        logistics_log=case.logistics_log or {},
        events=case.events,
        latest_assessment=AIAssessmentOut.model_validate(latest) if latest else None,
        tasks=[_to_task_out(t, case) for t in case.tasks],
        logs=[_to_log_out(l) for l in case.logs],
    )


@app.post("/api/cases", response_model=ReturnCaseDetailOut, status_code=201)
async def create_custom_case(
    title: str = Form(...),
    customer_name: str = Form(...),
    product_name: str = Form(...),
    sku: str = Form(...),
    category: str = Form(...),
    order_value_idr: int = Form(...),
    seller_type: str = Form("marketplace"),
    seller_name: str = Form("Marketplace Partner Store"),
    insurance_active: bool = Form(False),
    complaint_text: str = Form(...),
    packed_weight_grams: int = Form(500),
    courier_weight_grams: int = Form(500),
    expiry_months_remaining: int | None = Form(None),
    evidence_file: UploadFile | None = File(None),
    db: Session = Depends(get_db),
) -> ReturnCaseDetailOut:
    now = utc_now()
    existing_total = db.query(ReturnCase).count()
    case_code = f"CASE-CUSTOM-{existing_total + 1}"
    order_id = f"ORD-2026-{90000 + existing_total + 1}"

    evidence_url = "/assets/case_a_smartphone_crack.png"
    if evidence_file and evidence_file.filename:
        ext = Path(evidence_file.filename).suffix.lower()
        if ext not in (".png", ".jpg", ".jpeg", ".webp"):
            ext = ".png"
        saved_name = f"custom_{uuid.uuid4().hex[:10]}{ext}"
        dest_path = Path(settings.uploads_dir) / saved_name
        content = await evidence_file.read()
        dest_path.write_bytes(content)
        evidence_url = f"/uploads/{saved_name}"

    wms_log = {
        "scanned_sku": sku,
        "packer_id": "WH-CUSTOM-01",
        "packed_at": (now - timedelta(hours=18)).isoformat(),
        "packed_weight_grams": packed_weight_grams,
        "expected_weight_grams": packed_weight_grams,
        "seal_status": "Verified during intake submission",
    }
    if expiry_months_remaining is not None:
        wms_log["expiry_months_remaining"] = expiry_months_remaining
        wms_log["min_policy_shelf_life_months"] = 6

    logistics_log = {
        "courier_name": "FastLine Express",
        "airway_bill": f"AWB-CST-{uuid.uuid4().hex[:8].upper()}",
        "hub_weight_grams": courier_weight_grams,
        "delivered_at": (now - timedelta(hours=6)).isoformat(),
        "transit_notes": "Delivered and logged for return inspection.",
    }

    new_case = ReturnCase(
        case_code=case_code,
        title=title.strip(),
        order_id=order_id,
        customer_name=customer_name.strip(),
        product_name=product_name.strip(),
        sku=sku.strip(),
        category=category.strip(),
        order_value_idr=order_value_idr,
        seller_type=seller_type.strip().lower(),
        seller_name=seller_name.strip(),
        insurance_active=insurance_active,
        complaint_text=complaint_text.strip(),
        evidence_image_url=evidence_url,
        wms_packing_log=wms_log,
        logistics_log=logistics_log,
        status="OPEN",
        sla_deadline=now + timedelta(hours=72),
    )
    db.add(new_case)
    db.flush()

    db.add(
        CaseEvent(
            case_id=new_case.id,
            actor_role="CUSTOMER",
            channel="RMS",
            message=complaint_text.strip(),
            created_at=now - timedelta(minutes=15),
        )
    )
    db.add(
        CaseEvent(
            case_id=new_case.id,
            actor_role="SYSTEM",
            channel="RMS",
            message="Return request created with active 72 hour resolution SLA.",
            created_at=now,
        )
    )
    db.add(
        AutomationLog(
            case_id=new_case.id,
            event_type="CUSTOMER_NOTIFIED",
            channel="Customer App Notification",
            recipient=new_case.customer_name,
            summary=f"Milestone 1 (Intake Confirmed): Created {new_case.case_code} and queued for AI Triage.",
            payload={"milestone": "INTAKE_CONFIRMED", "order_id": order_id},
            created_at=now,
        )
    )
    db.commit()
    return get_case_detail(new_case.id, db)


@app.post("/api/cases/{case_id}/analyze", response_model=AIAssessmentOut)
def analyze_case(case_id: int, db: Session = Depends(get_db)) -> AIAssessmentOut:
    case = (
        db.query(ReturnCase)
        .options(joinedload(ReturnCase.events))
        .filter(ReturnCase.id == case_id)
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Return case not found")
    assessment = run_ai_triage(db, case)
    return AIAssessmentOut.model_validate(assessment)


@app.post("/api/cases/{case_id}/approve", response_model=list[PostResolutionTaskOut])
def approve_case(
    case_id: int,
    payload: DecisionApprovalIn,
    db: Session = Depends(get_db),
) -> list[PostResolutionTaskOut]:
    case = (
        db.query(ReturnCase)
        .options(joinedload(ReturnCase.assessments), joinedload(ReturnCase.events))
        .filter(ReturnCase.id == case_id)
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Return case not found")

    assessment = case.assessments[0] if case.assessments else run_ai_triage(db, case)
    tasks = approve_case_decision(db, case, assessment, payload)
    return [_to_task_out(t, case) for t in tasks]


@app.get("/api/tasks", response_model=list[PostResolutionTaskOut])
def list_tasks(
    task_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    case_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[PostResolutionTaskOut]:
    query = db.query(PostResolutionTask).options(joinedload(PostResolutionTask.return_case))
    if task_type and task_type != "ALL":
        query = query.filter(PostResolutionTask.task_type == task_type)
    if status and status != "ALL":
        query = query.filter(PostResolutionTask.status == status)
    if case_id is not None:
        query = query.filter(PostResolutionTask.case_id == case_id)
    tasks = query.order_by(PostResolutionTask.id.desc()).all()
    return [_to_task_out(t) for t in tasks]


@app.patch("/api/tasks/{task_id}", response_model=PostResolutionTaskOut)
def patch_task(
    task_id: int,
    payload: TaskUpdateIn,
    db: Session = Depends(get_db),
) -> PostResolutionTaskOut:
    task = (
        db.query(PostResolutionTask)
        .options(joinedload(PostResolutionTask.return_case))
        .filter(PostResolutionTask.id == task_id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Post resolution task not found")
    updated = update_task_status(db, task, payload)
    return _to_task_out(updated)


@app.get("/api/automation/logs", response_model=list[AutomationLogOut])
def list_automation_logs(
    limit: int = Query(default=60, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[AutomationLogOut]:
    logs = (
        db.query(AutomationLog)
        .options(joinedload(AutomationLog.return_case))
        .order_by(AutomationLog.created_at.desc(), AutomationLog.id.desc())
        .limit(limit)
        .all()
    )
    return [_to_log_out(l) for l in logs]


@app.post("/api/automation/simulate-time")
def trigger_time_simulation(
    payload: SimulateTimeIn,
    db: Session = Depends(get_db),
) -> dict:
    return simulate_sla_time(db, hours=payload.hours)


@app.get("/api/metrics/impact")
def get_impact_metrics(
    daily_volume: int = Query(default=390, ge=100, le=1000),
    db: Session = Depends(get_db),
) -> dict:
    return compute_impact_metrics(db, daily_volume=daily_volume)


@app.post("/api/demo/reset")
def reset_demo(db: Session = Depends(get_db)) -> dict:
    ensure_sample_assets(settings.assets_dir)
    cases = seed_initial_cases(db, force=True)
    return {"status": "reset_complete", "cases_seeded": len(cases)}
