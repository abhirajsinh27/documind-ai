
def format_previous_agent_outputs(
    agent_outputs: list[dict] | None = None
) -> str:
    if not agent_outputs:
        return "No previous specialist agent findings are available."

    sections = []

    for output in agent_outputs:
        sections.append(
            f"""
AGENT: {output.get("agent", "Unknown Agent")}

FINDINGS:
{output.get("answer", "No findings available.")}
"""
        )

    return "\n\n".join(sections)
