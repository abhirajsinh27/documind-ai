
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, ConfigDict


# -------------------------
# USER SCHEMAS
# -------------------------

class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -------------------------
# AUTH SCHEMAS
# -------------------------

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# -------------------------
# WORKSPACE SCHEMAS
# -------------------------

class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None


class WorkspaceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None

class WorkspaceResponse(BaseModel):
    id: int
    name: str
    description: str | None
    owner_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -------------------------
# DOCUMENT SCHEMAS
# -------------------------

class DocumentResponse(BaseModel):
    id: int
    filename: str
    file_size: int
    page_count: int
    chunk_count: int
    status: str
    workspace_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AllDocumentsResponse(DocumentResponse):
    workspace_name: str

# -------------------------
# CHAT SCHEMAS
# -------------------------

class ChatRequest(BaseModel):
    conversation_id: int | None = None
    question: str = Field(min_length=1, max_length=5000)


class SourceResponse(BaseModel):
    document_id: int
    filename: str
    page: int
    text: str
    score: float | None = None


class ChatResponse(BaseModel):
    conversation_id: int
    answer: str
    sources: list[SourceResponse]


# -------------------------
# CONVERSATION SCHEMAS
# -------------------------

class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    sources: list | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationResponse(BaseModel):
    id: int
    title: str
    workspace_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DocumentInsightsResponse(BaseModel):
    summary: str
    key_topics: list[str]
    key_information: list[str]
    

class AgentChatResponse(BaseModel):
    conversation_id: int
    answer: str
    sources: list[SourceResponse]
    task_type: str
    selected_agent: str
    execution_steps: list[str]
    duration_ms: int
    
# -------------------------
# AGENT EXECUTION SCHEMAS
# -------------------------

class AgentExecutionResponse(BaseModel):
    id: int
    task_type: str
    selected_agent: str
    status: str
    execution_steps: list[str] | None = None
    error: str | None = None
    started_at: datetime
    completed_at: datetime | None = None
    duration_ms: int | None = None

    model_config = ConfigDict(from_attributes=True)
