from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, Field


class QuestionVerdict(BaseModel):
    verdict: str
    rationale: str


class CaseEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    actor_role: str
    channel: str
    message: str
    created_at: datetime


class AIAssessmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    execution_mode: str
    model_name: str
    executive_summary: str
    recommended_tier: str
    confidence_score: int
    detected_conflicts: list[str]
    q1_evidence_valid: QuestionVerdict
    q2_absorb_company_x: QuestionVerdict
    q3_claim_target: QuestionVerdict
    q4_insurance_covered: QuestionVerdict
    q5_recover_resell: QuestionVerdict
    draft_customer_reply: str
    draft_seller_message: str
    specialist_overrides: dict[str, Any] = Field(default_factory=dict)
    approved_by: str | None = None
    approved_at: datetime | None = None
    created_at: datetime


class PostResolutionTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    case_code: str | None = None
    product_name: str | None = None
    task_type: str
    owner_team: str
    title: str
    details: str
    evidence_packet: dict[str, Any]
    status: str
    sla_hours: int
    hours_elapsed: int
    disposition_outcome: str | None = None
    created_at: datetime
    updated_at: datetime


class AutomationLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int | None = None
    case_code: str | None = None
    task_id: int | None = None
    event_type: str
    channel: str
    recipient: str
    summary: str
    payload: dict[str, Any]
    created_at: datetime


class ReturnCaseSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_code: str
    title: str
    order_id: str
    customer_name: str
    product_name: str
    sku: str
    category: str
    order_value_idr: int
    seller_type: str
    seller_name: str
    insurance_active: bool
    evidence_image_url: str
    triage_tier: str | None = None
    status: str
    sla_deadline: datetime
    sla_remaining_hours: float
    virtual_clock_offset_hours: int
    event_count: int
    task_count: int
    has_assessment: bool
    created_at: datetime


class ReturnCaseDetailOut(ReturnCaseSummaryOut):
    complaint_text: str
    wms_packing_log: dict[str, Any]
    logistics_log: dict[str, Any]
    events: list[CaseEventOut]
    latest_assessment: AIAssessmentOut | None = None
    tasks: list[PostResolutionTaskOut]
    logs: list[AutomationLogOut]


class CaseCreateIn(BaseModel):
    title: str = Field(..., min_length=4, max_length=200)
    customer_name: str = Field(..., min_length=2, max_length=120)
    product_name: str = Field(..., min_length=2, max_length=200)
    sku: str = Field(..., min_length=2, max_length=80)
    category: str = Field(..., min_length=2, max_length=100)
    order_value_idr: int = Field(..., ge=1000)
    seller_type: str = Field(default="marketplace")
    seller_name: str = Field(default="Marketplace Partner Store")
    insurance_active: bool = False
    complaint_text: str = Field(..., min_length=10)
    packed_weight_grams: int = Field(default=500, ge=10)
    courier_weight_grams: int = Field(default=500, ge=10)
    expiry_months_remaining: int | None = None


class DecisionApprovalIn(BaseModel):
    approved_by: str = Field(default="Return Specialist")
    q1_verdict: str | None = None
    q2_verdict: str | None = None
    q3_verdict: str | None = None
    q4_verdict: str | None = None
    q5_verdict: str | None = None
    customer_reply: str | None = None
    seller_message: str | None = None


class TaskUpdateIn(BaseModel):
    status: str
    disposition_outcome: str | None = None
    note: str | None = None


class SimulateTimeIn(BaseModel):
    hours: int = Field(default=24, ge=1, le=72)


class HealthOut(BaseModel):
    status: str
    database: str
    ai_mode: str
    model_name: str
    watermark: str
