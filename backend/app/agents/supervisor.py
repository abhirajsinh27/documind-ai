
import json

from app.agents.prompts import SUPERVISOR_PROMPT
from app.services.gemini_service import client


ALLOWED_AGENTS = {
    "research_agent",
    "comparison_agent",
    "extraction_agent",
    "report_agent",
}

AGENT_TASK_TYPES = {
    "research_agent": "research",
    "comparison_agent": "comparison",
    "extraction_agent": "extraction",
    "report_agent": "report",
}


def supervisor_node(state: dict) -> dict:
    question = state["question"]

    prompt = f"""
{SUPERVISOR_PROMPT}

PREVIOUS CONVERSATION:
{state.get("conversation_history", [])}

USER REQUEST:
{question}

Return only valid JSON.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
    )

    if not response.text:
        raise ValueError("Supervisor returned an empty response.")

    try:
        result = json.loads(response.text.strip())
    except json.JSONDecodeError as exc:
        raise ValueError("Supervisor returned invalid JSON.") from exc

    selected_agents = result.get("selected_agents", [])

    if not isinstance(selected_agents, list):
        selected_agents = []

    # Remove invalid and duplicate agents.
    selected_agents = list(dict.fromkeys(
        agent
        for agent in selected_agents
        if isinstance(agent, str) and agent in ALLOWED_AGENTS
    ))

    # Determine task type from the validated agent plan.
    if len(selected_agents) > 1:
        task_type = "multi_agent"
    elif len(selected_agents) == 1:
        task_type = AGENT_TASK_TYPES[selected_agents[0]]
    else:
        task_type = "general"

    reason = result.get(
        "reason",
        "Supervisor created an execution plan."
    )

    execution_steps = [
        "Supervisor analysed the user request.",
        f"Task classified as: {task_type}",
        f"Selected agents: {', '.join(selected_agents) if selected_agents else 'None'}",
        f"Execution plan: {reason}",
    ]

    return {
        "task_type": task_type,
        "selected_agents": selected_agents,
        "execution_steps": execution_steps,
        "error": None,
    }
