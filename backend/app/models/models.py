
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Text,
    DateTime,
    ForeignKey,
    JSON,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


def current_time():
    return datetime.now(timezone.utc)


# -------------------------
# USER MODEL
# -------------------------

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )

    password_hash: Mapped[str] = mapped_column(
        String(255), nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    workspaces: Mapped[list["Workspace"]] = relationship(
        back_populates="owner",
        cascade="all, delete-orphan"
    )


# -------------------------
# WORKSPACE MODEL
# -------------------------

class Workspace(Base):
    __tablename__ = "workspaces"

    __table_args__ = (
        UniqueConstraint(
            "owner_id",
            "name",
            name="uq_workspace_owner_name"
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    owner: Mapped["User"] = relationship(
        back_populates="workspaces"
    )

    documents: Mapped[list["Document"]] = relationship(
        back_populates="workspace",
        cascade="all, delete-orphan"
    )

    conversations: Mapped[list["Conversation"]] = relationship(
        back_populates="workspace",
        cascade="all, delete-orphan"
    )


# -------------------------
# DOCUMENT MODEL
# -------------------------

class Document(Base):
    __tablename__ = "documents"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    filename: Mapped[str] = mapped_column(
        String(255), nullable=False
    )

    file_path: Mapped[str] = mapped_column(
        String(500), nullable=False
    )

    file_size: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    page_count: Mapped[int] = mapped_column(
        Integer, default=0
    )

    chunk_count: Mapped[int] = mapped_column(
        Integer, default=0
    )

    status: Mapped[str] = mapped_column(
        String(30), default="pending", index=True
    )

    index_path: Mapped[str | None] = mapped_column(
        String(500), nullable=True
    )
    
    # AI-generated document insights

    summary: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    key_topics: Mapped[list | None] = mapped_column(
        JSON, nullable=True
    )

    key_information: Mapped[list | None] = mapped_column(
        JSON, nullable=True
    )

    insights_generated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    workspace_id: Mapped[int] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    workspace: Mapped["Workspace"] = relationship(
        back_populates="documents"
    )


# -------------------------
# CONVERSATION MODEL
# -------------------------

class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    title: Mapped[str] = mapped_column(
        String(200), default="New Conversation"
    )

    workspace_id: Mapped[int] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time,
        onupdate=current_time
    )

    workspace: Mapped["Workspace"] = relationship(
        back_populates="conversations"
    )

    messages: Mapped[list["Message"]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="Message.created_at"
    )
    
    agent_executions: Mapped[list["AgentExecution"]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan"
    )

# -------------------------
# MESSAGE MODEL
# -------------------------

class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    role: Mapped[str] = mapped_column(
        String(20), nullable=False
    )

    content: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    sources: Mapped[list | None] = mapped_column(
        JSON, nullable=True
    )

    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    conversation: Mapped["Conversation"] = relationship(
        back_populates="messages"
    )
    
    agent_execution: Mapped["AgentExecution | None"] = relationship(
        back_populates="message",
        uselist=False
    )

# -------------------------
# AGENT EXECUTION MODEL
# -------------------------

class AgentExecution(Base):
    __tablename__ = "agent_executions"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    task_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )

    selected_agent: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30), default="running", index=True
    )

    execution_steps: Mapped[list | None] = mapped_column(
        JSON, nullable=True
    )

    error: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    duration_ms: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )

    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    conversation: Mapped["Conversation"] = relationship(
        back_populates="agent_executions"
    )
    
    message_id: Mapped[int | None] = mapped_column(
        ForeignKey("messages.id", ondelete="SET NULL"),
        nullable=True,
        unique=True,
        index=True
        )
    
    message: Mapped["Message | None"] = relationship(
        back_populates="agent_execution"
        )