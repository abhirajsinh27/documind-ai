
from typing import TypedDict, Any


class AgentState(TypedDict):
    db: Any
    user_id: int
    workspace_id: int
    conversation_id: int | None

    question: str
    conversation_history: list[dict[str, str]]

    task_type: str
    selected_agents: list[str]

    retrieved_chunks: list[dict[str, Any]]
    sources: list[dict[str, Any]]

    # Stores the output produced by each specialist agent.
    agent_outputs: list[dict[str, Any]]

    answer: str
    execution_steps: list[str]
    error: str | None
