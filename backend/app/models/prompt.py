from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, JSON, Text, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from app.core.database import Base


class Prompt(Base):
    __tablename__ = "prompts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)

    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)

    # Current active version
    active_version_id = Column(UUID(as_uuid=True), nullable=True)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    organization = relationship("Organization", back_populates="prompts")
    versions = relationship("PromptVersion", back_populates="prompt", cascade="all, delete-orphan")


class PromptVersion(Base):
    __tablename__ = "prompt_versions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    prompt_id = Column(UUID(as_uuid=True), ForeignKey("prompts.id"), nullable=False)

    version_number = Column(Integer, nullable=False)

    # Prompt content structure
    content = Column(JSON, nullable=False)
    # Example structure:
    # {
    #   "strategic_principles": ["principle1", "principle2"],
    #   "required_sections": ["hypothesis", "metrics", "risks"],
    #   "evaluation_criteria": {
    #     "alignment": {"weight": 0.3, "rules": [...]},
    #     "logic": {"weight": 0.3, "rules": [...]},
    #     "completeness": {"weight": 0.4, "rules": [...]}
    #   },
    #   "forbidden_patterns": ["vague language", "no metrics"],
    #   "templates": {
    #     "risk_assessment": "template text",
    #     "hypothesis": "template text"
    #   }
    # }

    # System prompt for LLM
    system_prompt = Column(Text, nullable=False)

    # User prompt template
    user_prompt_template = Column(Text, nullable=False)

    # Metadata
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    change_notes = Column(Text, nullable=True)

    is_published = Column(Boolean, default=False)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    prompt = relationship("Prompt", back_populates="versions")
    reports = relationship("Report", back_populates="prompt_version")