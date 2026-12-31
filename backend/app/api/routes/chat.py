
import logging
import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db

from app.models.models import (
    User,
    Workspace,
    Conversation,
    Message,
    AgentExecution
)

from app.schemas.schemas import (
    ChatRequest,
    ChatResponse,
    ConversationResponse,
    MessageResponse,
    AgentChatResponse,
    AgentExecutionResponse
)

from app.services.rag_service import answer_workspace_question
from app.services.memory_service import get_conversation_history
from app.agents.graph import agent_graph


router = APIRouter()
logger = logging.getLogger(__name__)


# -------------------------
# NORMAL WORKSPACE CHAT
# -------------------------

@router.post(
    "/workspaces/{workspace_id}/chat",
    response_model=ChatResponse
)
def chat_with_workspace(
    workspace_id: int,
    chat_data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    if chat_data.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == chat_data.conversation_id,
            Conversation.workspace_id == workspace_id
        ).first()

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )
    else:
        conversation = Conversation(
            title=chat_data.question[:100],
            workspace_id=workspace_id
        )
        db.add(conversation)
        db.flush()

    try:
        user_message = Message(
            role="user",
            content=chat_data.question,
            conversation_id=conversation.id
        )
        db.add(user_message)

        result = answer_workspace_question(
            db=db,
            workspace_id=workspace_id,
            question=chat_data.question
        )

        sources = [
            {
                "document_id": chunk["document_id"],
                "filename": chunk["filename"],
                "page": chunk["page"],
                "text": chunk["text"],
                "score": chunk.get("rerank_score")
            }
            for chunk in result["sources"]
        ]

        assistant_message = Message(
            role="assistant",
            content=result["answer"],
            sources=sources,
            conversation_id=conversation.id
        )
        db.add(assistant_message)

        conversation.updated_at = datetime.now(timezone.utc)

        db.commit()

        return {
            "conversation_id": conversation.id,
            "answer": result["answer"],
            "sources": sources
        }

    except Exception as exc:
        db.rollback()

        logger.exception(
            "Unable to process chat request for workspace %s",
            workspace_id
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to process your question. Please try again."
        ) from exc


# -------------------------
# GET WORKSPACE CONVERSATIONS
# -------------------------

@router.get(
    "/workspaces/{workspace_id}/conversations",
    response_model=list[ConversationResponse]
)
def get_workspace_conversations(
    workspace_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    conversations = db.query(Conversation).filter(
        Conversation.workspace_id == workspace_id
    ).order_by(
        Conversation.updated_at.desc()
    ).all()

    return conversations


# -------------------------
# GET CONVERSATION MESSAGES
# -------------------------

@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse]
)
def get_conversation_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversation = db.query(Conversation).join(
        Workspace,
        Conversation.workspace_id == Workspace.id
    ).filter(
        Conversation.id == conversation_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    return conversation.messages


# -------------------------
# AGENTIC WORKSPACE CHAT
# -------------------------

@router.post(
    "/workspaces/{workspace_id}/agent-chat",
    response_model=AgentChatResponse
)
def chat_with_agents(
    workspace_id: int,
    chat_data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Step 1: Verify workspace ownership.

    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=404,
            detail="Workspace not found."
        )

    # Step 2: Find or create conversation.

    if chat_data.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == chat_data.conversation_id,
            Conversation.workspace_id == workspace_id
        ).first()

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )
    else:
        conversation = Conversation(
            title=chat_data.question[:100],
            workspace_id=workspace_id
        )
        db.add(conversation)
        db.flush()

    execution_started_at = datetime.now(timezone.utc)
    execution_timer = time.perf_counter()

    agent_execution = None

    try:
        # Step 3: Load previous conversation history.

        conversation_history = get_conversation_history(
            db=db,
            conversation_id=conversation.id,
            limit=10
        )

        # Step 4: Save user message.

        user_message = Message(
            role="user",
            content=chat_data.question,
            conversation_id=conversation.id
        )
        db.add(user_message)

        # Step 5: Create and persist a running execution record.

        agent_execution = AgentExecution(
            task_type="pending",
            selected_agent="pending",
            status="running",
            execution_steps=[
                "Agent execution started.",
                "Supervisor is analyzing the user request."
            ],
            error=None,
            started_at=execution_started_at,
            conversation_id=conversation.id
        )

        db.add(agent_execution)

        # Commit before executing LangGraph.
        # This preserves the running record even if an agent fails.

        db.commit()
        db.refresh(agent_execution)

        execution_id = agent_execution.id

        # Step 6: Execute LangGraph workflow.

        result = agent_graph.invoke({
            "db": db,
            "user_id": current_user.id,
            "workspace_id": workspace_id,
            "conversation_id": conversation.id,
            "conversation_history": conversation_history,
            "question": chat_data.question,
            "task_type": "",
            "selected_agents": [],
            "retrieved_chunks": [],
            "sources": [],
            "agent_outputs": [],
            "answer": "",
            "execution_steps": [],
            "error": None
        })

        # Step 7: Calculate execution duration.

        execution_completed_at = datetime.now(timezone.utc)

        execution_duration_ms = int(
            (time.perf_counter() - execution_timer) * 1000
        )

        # Step 8: Identify selected agents.

        selected_agents = result.get("selected_agents", [])

        selected_agent = (
            ", ".join(selected_agents)
            if selected_agents
            else "unsupported"
        )

        # Handle graph-returned errors.

        if result.get("error"):
            raise ValueError(result["error"])

        # Step 9: Prepare source information.

        sources = [
            {
                "document_id": chunk["document_id"],
                "filename": chunk["filename"],
                "page": chunk["page"],
                "text": chunk["text"],
                "score": chunk.get(
                    "rerank_score",
                    chunk.get(
                        "fused_score",
                        chunk.get("score")
                    )
                )
            }
            for chunk in result.get("sources", [])
        ]

        # Step 10: Save assistant response.

        assistant_message = Message(
            role="assistant",
            content=result["answer"],
            sources=sources,
            conversation_id=conversation.id
        )

        db.add(assistant_message)
        db.flush()

        # Step 11: Update execution record as completed.

        agent_execution.task_type = result.get(
            "task_type",
            "general"
        )

        agent_execution.selected_agent = selected_agent

        agent_execution.status = "completed"

        agent_execution.execution_steps = (
            result.get("execution_steps", [])
        )

        agent_execution.error = None

        agent_execution.completed_at = execution_completed_at

        agent_execution.duration_ms = execution_duration_ms

        # Link execution to its exact assistant message.

        agent_execution.message_id = assistant_message.id

        conversation.updated_at = execution_completed_at

        # Step 12: Commit successful execution.

        db.commit()

        # Step 13: Return response.

        return {
            "conversation_id": conversation.id,
            "answer": result["answer"],
            "sources": sources,
            "task_type": result.get("task_type", "general"),
            "selected_agent": selected_agent,
            "execution_steps": result.get("execution_steps", []),
            "duration_ms": execution_duration_ms
        }

    except Exception as exc:
        # Preserve the previously committed running record.

        db.rollback()

        execution_duration_ms = int(
            (time.perf_counter() - execution_timer) * 1000
        )

        execution_completed_at = datetime.now(timezone.utc)

        try:
            if agent_execution is not None:
                # Reload the persisted execution after rollback.

                failed_execution = db.query(AgentExecution).filter(
                    AgentExecution.id == agent_execution.id
                ).first()

                if failed_execution:
                    failed_execution.status = "failed"

                    failed_execution.error = str(exc)[:5000]

                    failed_execution.completed_at = (
                        execution_completed_at
                    )

                    failed_execution.duration_ms = (
                        execution_duration_ms
                    )

                    failed_execution.execution_steps = [
                        *(failed_execution.execution_steps or []),
                        "Agent execution failed.",
                        f"Error: {str(exc)[:1000]}"
                    ]

                    db.commit()

        except Exception:
            db.rollback()

            logger.exception(
                "Unable to persist failed agent execution."
            )

        logger.exception(
            "Unable to process agent chat for workspace %s",
            workspace_id
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to process your agent request. "
                "Please try again."
            )
        ) from exc


# -------------------------
# GET AGENT EXECUTION HISTORY
# -------------------------

@router.get(
    "/conversations/{conversation_id}/agent-executions",
    response_model=list[AgentExecutionResponse]
)
def get_agent_execution_history(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversation = db.query(Conversation).join(
        Workspace,
        Conversation.workspace_id == Workspace.id
    ).filter(
        Conversation.id == conversation_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    executions = db.query(AgentExecution).filter(
        AgentExecution.conversation_id == conversation_id
    ).order_by(
        AgentExecution.started_at.desc()
    ).all()

    return executions
