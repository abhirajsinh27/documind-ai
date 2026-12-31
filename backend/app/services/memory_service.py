
from app.models.models import Message


def get_conversation_history(
    db,
    conversation_id: int,
    limit: int = 10
):
    """
    Retrieve recent conversation messages from PostgreSQL.
    Returns messages in chronological order.
    """

    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(
        Message.id.desc()
    ).limit(limit).all()

    messages.reverse()

    return [
        {
            "role": message.role,
            "content": message.content
        }
        for message in messages
    ]


def format_conversation_history(
    conversation_history: list[dict]
) -> str:
    """
    Convert conversation history into readable prompt context.
    """

    if not conversation_history:
        return "No previous conversation."

    return "\n".join(
        f"{message['role'].upper()}: {message['content']}"
        for message in conversation_history
    )
