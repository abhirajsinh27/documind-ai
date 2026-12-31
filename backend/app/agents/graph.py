
from langgraph.graph import StateGraph, END

from app.agents.state import AgentState
from app.agents.supervisor import supervisor_node

from app.agents.research_agent import research_agent_node
from app.agents.comparison_agent import comparison_agent_node
from app.agents.extraction_agent import extraction_agent_node
from app.agents.report_agent import report_agent_node

from app.services.gemini_service import client


AGENT_NODES = {
    "research_agent": research_agent_node,
    "comparison_agent": comparison_agent_node,
    "extraction_agent": extraction_agent_node,
    "report_agent": report_agent_node,
}


def route_from_supervisor(state: dict):
    task_type = state.get("task_type")

    if task_type == "multi_agent":
        return "multi_agent_runner"

    if task_type == "research":
        return "research_agent"

    if task_type == "comparison":
        return "comparison_agent"

    if task_type == "extraction":
        return "extraction_agent"

    if task_type == "report":
        return "report_agent"

    return "unsupported"


def multi_agent_runner(state: dict) -> dict:
    """
    Executes selected specialist agents sequentially.
    Collects each agent's answer and sources.
    """

    selected_agents = state.get("selected_agents", [])

    agent_outputs = []
    execution_steps = list(state.get("execution_steps", []))
    all_sources = []

    working_state = {
        **state,
        "agent_outputs": [],
    }

    for agent_name in selected_agents:
        agent_node = AGENT_NODES.get(agent_name)

        if not agent_node:
            continue

        execution_steps.append(
            f"{agent_name} started execution."
        )

        # Each agent receives the accumulated state.
        working_state["agent_outputs"] = agent_outputs

        result = agent_node(working_state)

        if result.get("error"):
            raise ValueError(result["error"])

        agent_answer = result.get("answer", "")
        agent_sources = result.get("sources", [])

        agent_outputs.append({
            "agent": agent_name,
            "answer": agent_answer,
            "sources": agent_sources,
        })

        all_sources.extend(agent_sources)

        # Keep the updated state for the next agent.
        working_state.update(result)

        execution_steps.extend(
            result.get("execution_steps", [])
        )

        execution_steps.append(
            f"{agent_name} completed execution."
        )

    # Remove duplicate sources.
    unique_sources = []
    seen_sources = set()

    for source in all_sources:
        source_key = (
            source.get("document_id"),
            source.get("chunk_id"),
            source.get("page"),
        )

        if source_key not in seen_sources:
            seen_sources.add(source_key)
            unique_sources.append(source)

    return {
        "agent_outputs": agent_outputs,
        "sources": unique_sources,
        "retrieved_chunks": unique_sources,
        "execution_steps": execution_steps,
    }


def final_synthesis_node(state: dict) -> dict:
    """
    Combines the outputs from all selected agents
    into one coherent final response.
    """

    agent_outputs = state.get("agent_outputs", [])

    if not agent_outputs:
        return {
            "answer": (
                "The selected agents could not produce "
                "a usable result from the uploaded documents."
            ),
            "error": None,
        }

    agent_results = ""

    for output in agent_outputs:
        agent_results += f"""

AGENT: {output["agent"]}

AGENT OUTPUT:
{output["answer"]}

"""

    prompt = f"""
You are the Final Synthesis Agent of DocuMind AI.

Your job is to combine the outputs of multiple specialist
agents into one accurate, useful and well-organized answer.

USER REQUEST:
{state["question"]}

SPECIALIST AGENT RESULTS:
{agent_results}

INSTRUCTIONS:

1. Answer the original user request completely.
2. Combine relevant findings from all specialist agents.
3. Remove repeated information.
4. Preserve important details, dates, names and amounts.
5. Clearly organize the response using Markdown headings
   and bullet points when useful.
6. Identify conflicting findings instead of hiding them.
7. Do not invent information.
8. Use only the information available in agent outputs.
9. If evidence is insufficient, clearly mention that.
10. Do not claim that an agent found something that is
    not present in its output.

Return only the final response.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
    )

    if not response.text:
        raise ValueError("Final synthesis returned an empty response.")

    execution_steps = list(state.get("execution_steps", []))
    execution_steps.append(
        "Final Synthesis combined specialist agent outputs."
    )

    return {
        "answer": response.text.strip(),
        "execution_steps": execution_steps,
        "error": None,
    }


def unsupported_node(state: dict):
    task_type = state.get("task_type", "general")

    return {
        "answer": (
            f"The request type '{task_type}' is not currently "
            "supported by the available specialist agents."
        ),
        "sources": [],
        "retrieved_chunks": [],
        "agent_outputs": [],
        "execution_steps": [
            *state.get("execution_steps", []),
            f"No specialist agent available for: {task_type}.",
        ],
        "error": None,
    }


def build_agent_graph():
    workflow = StateGraph(AgentState)

    workflow.add_node("supervisor", supervisor_node)

    workflow.add_node(
        "research_agent",
        research_agent_node,
    )

    workflow.add_node(
        "comparison_agent",
        comparison_agent_node,
    )

    workflow.add_node(
        "extraction_agent",
        extraction_agent_node,
    )

    workflow.add_node(
        "report_agent",
        report_agent_node,
    )

    workflow.add_node(
        "multi_agent_runner",
        multi_agent_runner,
    )

    workflow.add_node(
        "final_synthesis",
        final_synthesis_node,
    )

    workflow.add_node("unsupported", unsupported_node)

    workflow.set_entry_point("supervisor")

    workflow.add_conditional_edges(
        "supervisor",
        route_from_supervisor,
        {
            "research_agent": "research_agent",
            "comparison_agent": "comparison_agent",
            "extraction_agent": "extraction_agent",
            "report_agent": "report_agent",
            "multi_agent_runner": "multi_agent_runner",
            "unsupported": "unsupported",
        },
    )

    # Single-agent workflows remain unchanged.
    workflow.add_edge("research_agent", END)
    workflow.add_edge("comparison_agent", END)
    workflow.add_edge("extraction_agent", END)
    workflow.add_edge("report_agent", END)

    # Multi-agent workflow.
    workflow.add_edge(
        "multi_agent_runner",
        "final_synthesis",
    )

    workflow.add_edge("final_synthesis", END)
    workflow.add_edge("unsupported", END)

    return workflow.compile()


agent_graph = build_agent_graph()
