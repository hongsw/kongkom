from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON, Text, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum
from app.core.database import Base


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class TaskPriority(str, enum.Enum):
    LOW = "L"
    MEDIUM = "M"
    HIGH = "H"
    CRITICAL = "C"


class TaskSource(str, enum.Enum):
    AUTO_GENERATED = "auto_generated"
    MANUAL = "manual"
    TEMPLATE = "template"


class Task(Base):
    __tablename__ = "tasks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    report_id = Column(UUID(as_uuid=True), ForeignKey("reports.id"), nullable=True)
    assignee_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

    # Task details
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(SQLEnum(TaskPriority), default=TaskPriority.MEDIUM)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.PENDING)
    source = Column(SQLEnum(TaskSource), default=TaskSource.AUTO_GENERATED)

    # Template information
    template_name = Column(String, nullable=True)  # e.g., "market_research", "risk_definition"

    # External integration
    external_id = Column(String, nullable=True)  # Slack/Jira/Notion task ID
    external_platform = Column(String, nullable=True)  # "slack", "jira", "notion"
    external_metadata = Column(JSON, default=dict)

    # Tracking
    due_date = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    report = relationship("Report", back_populates="tasks")
    assignee = relationship("User", back_populates="tasks")