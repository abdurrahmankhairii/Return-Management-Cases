from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ReturnCase(Base):
    __tablename__ = "return_cases"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    case_code: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(200))
    order_id: Mapped[str] = mapped_column(String(64), index=True)
    customer_name: Mapped[str] = mapped_column(String(120))
    product_name: Mapped[str] = mapped_column(String(200))
    sku: Mapped[str] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(100))
    order_value_idr: Mapped[int] = mapped_column(Integer)
    seller_type: Mapped[str] = mapped_column(String(32))
    seller_name: Mapped[str] = mapped_column(String(150))
    insurance_active: Mapped[bool] = mapped_column(Boolean, default=False)
    complaint_text: Mapped[str] = mapped_column(Text)
    evidence_image_url: Mapped[str] = mapped_column(String(255))
    wms_packing_log: Mapped[dict] = mapped_column(JSONB, default=dict)
    logistics_log: Mapped[dict] = mapped_column(JSONB, default=dict)
    triage_tier: Mapped[str | None] = mapped_column(String(64), nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="OPEN", index=True)
    sla_deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    virtual_clock_offset_hours: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    events: Mapped[list["CaseEvent"]] = relationship(
        "CaseEvent", back_populates="return_case", cascade="all, delete-orphan", order_by="CaseEvent.created_at"
    )
    assessments: Mapped[list["AIAssessment"]] = relationship(
        "AIAssessment", back_populates="return_case", cascade="all, delete-orphan", order_by="AIAssessment.created_at.desc()"
    )
    tasks: Mapped[list["PostResolutionTask"]] = relationship(
        "PostResolutionTask", back_populates="return_case", cascade="all, delete-orphan", order_by="PostResolutionTask.id"
    )
    logs: Mapped[list["AutomationLog"]] = relationship(
        "AutomationLog", back_populates="return_case", cascade="all, delete-orphan", order_by="AutomationLog.created_at.desc()"
    )


class CaseEvent(Base):
    __tablename__ = "case_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    case_id: Mapped[int] = mapped_column(ForeignKey("return_cases.id", ondelete="CASCADE"), index=True)
    actor_role: Mapped[str] = mapped_column(String(32))
    channel: Mapped[str] = mapped_column(String(32))
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    return_case: Mapped["ReturnCase"] = relationship("ReturnCase", back_populates="events")


class AIAssessment(Base):
    __tablename__ = "ai_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    case_id: Mapped[int] = mapped_column(ForeignKey("return_cases.id", ondelete="CASCADE"), index=True)
    execution_mode: Mapped[str] = mapped_column(String(32))
    model_name: Mapped[str] = mapped_column(String(120))
    executive_summary: Mapped[str] = mapped_column(Text)
    recommended_tier: Mapped[str] = mapped_column(String(64))
    confidence_score: Mapped[int] = mapped_column(Integer)
    detected_conflicts: Mapped[list] = mapped_column(JSONB, default=list)
    q1_evidence_valid: Mapped[dict] = mapped_column(JSONB, default=dict)
    q2_absorb_company_x: Mapped[dict] = mapped_column(JSONB, default=dict)
    q3_claim_target: Mapped[dict] = mapped_column(JSONB, default=dict)
    q4_insurance_covered: Mapped[dict] = mapped_column(JSONB, default=dict)
    q5_recover_resell: Mapped[dict] = mapped_column(JSONB, default=dict)
    draft_customer_reply: Mapped[str] = mapped_column(Text)
    draft_seller_message: Mapped[str] = mapped_column(Text)
    specialist_overrides: Mapped[dict] = mapped_column(JSONB, default=dict)
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    return_case: Mapped["ReturnCase"] = relationship("ReturnCase", back_populates="assessments")


class PostResolutionTask(Base):
    __tablename__ = "post_resolution_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    case_id: Mapped[int] = mapped_column(ForeignKey("return_cases.id", ondelete="CASCADE"), index=True)
    task_type: Mapped[str] = mapped_column(String(48), index=True)
    owner_team: Mapped[str] = mapped_column(String(80))
    title: Mapped[str] = mapped_column(String(200))
    details: Mapped[str] = mapped_column(Text)
    evidence_packet: Mapped[dict] = mapped_column(JSONB, default=dict)
    status: Mapped[str] = mapped_column(String(32), default="PENDING", index=True)
    sla_hours: Mapped[int] = mapped_column(Integer, default=24)
    hours_elapsed: Mapped[int] = mapped_column(Integer, default=0)
    disposition_outcome: Mapped[str | None] = mapped_column(String(80), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    return_case: Mapped["ReturnCase"] = relationship("ReturnCase", back_populates="tasks")


class AutomationLog(Base):
    __tablename__ = "automation_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    case_id: Mapped[int | None] = mapped_column(ForeignKey("return_cases.id", ondelete="CASCADE"), nullable=True, index=True)
    task_id: Mapped[int | None] = mapped_column(ForeignKey("post_resolution_tasks.id", ondelete="SET NULL"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(48), index=True)
    channel: Mapped[str] = mapped_column(String(48))
    recipient: Mapped[str] = mapped_column(String(120))
    summary: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    return_case: Mapped["ReturnCase | None"] = relationship("ReturnCase", back_populates="logs")
