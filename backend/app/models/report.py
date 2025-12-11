from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON, Text, Float, Enum as SQLEnum, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum
from app.core.database import Base


class ReportStatus(str, enum.Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    ANALYZING = "analyzing"
    PASS = "pass"
    NEED_FIX = "need_fix"
    RESET = "reset"
    ERROR = "error"


class ReportSource(str, enum.Enum):
    WEB = "web"
    SLACK = "slack"
    EMAIL = "email"
    NOTION = "notion"
    JIRA = "jira"
    API = "api"


class Report(Base):
    __tablename__ = "reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    team_id = Column(UUID(as_uuid=True), ForeignKey("teams.id"), nullable=True)
    prompt_version_id = Column(UUID(as_uuid=True), ForeignKey("prompt_versions.id"), nullable=False)

    # Report content
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    source = Column(SQLEnum(ReportSource), default=ReportSource.WEB)
    source_metadata = Column(JSON, default=dict)  # e.g., Slack channel, Notion page ID

    # Analysis status
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.DRAFT)

    # Submission tracking
    submission_count = Column(Integer, default=0)
    first_submitted_at = Column(DateTime, nullable=True)
    last_submitted_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="reports")
    team = relationship("Team", back_populates="reports")
    prompt_version = relationship("PromptVersion", back_populates="reports")
    analyses = relationship("ReportAnalysis", back_populates="report", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="report")


class ReportAnalysis(Base):
    __tablename__ = "report_analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    report_id = Column(UUID(as_uuid=True), ForeignKey("reports.id"), nullable=False)

    # Analysis version (increments with each re-analysis)
    version = Column(Integer, nullable=False, default=1)

    # Scores
    alignment_score = Column(Float, nullable=False)  # 0-100
    logic_score = Column(Float, nullable=False)  # 0-100
    completeness_score = Column(Float, nullable=False)  # 0-100
    overall_score = Column(Float, nullable=False)  # Weighted average

    # Detailed analysis
    scores_breakdown = Column(JSON, nullable=False)
    # Example:
    # {
    #   "alignment": {"score": 75, "details": {...}},
    #   "logic": {"score": 80, "details": {...}},
    #   "hypothesis_explicitness": false,
    #   "metrics_present": true
    # }

    missing_items = Column(JSON, default=list)  # ["market data", "risk mitigation"]
    violations = Column(JSON, default=list)  # ["vague language", "no metrics"]

    # AI feedback
    feedback = Column(Text, nullable=False)
    suggestions = Column(JSON, default=list)
    tasks_generated = Column(JSON, default=list)

    # Processing metadata
    llm_model = Column(String, nullable=False)
    llm_tokens_used = Column(Integer, nullable=True)
    processing_time_ms = Column(Integer, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    report = relationship("Report", back_populates="analyses")