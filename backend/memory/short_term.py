# X:\New\backend\memory\short_term.py

from typing import List, Optional
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from memory.database import Message


async def get_recent_messages(
    db: AsyncSession,
    conversation_id: Optional[int],
    limit: int = 10,
) -> List[dict[str, str]]:
    """
    Fetches up to `limit` most recent messages for `conversation_id` in chronological order.
    """
    if conversation_id is None:
        return []

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(desc(Message.id))
        .limit(max(1, limit))
    )
    rows = list(reversed(result.scalars().all()))
    return [{"role": row.role, "content": row.content} for row in rows]


def build_prompt_with_history(
    current_message: str,
    history: List[dict[str, str]],
) -> str:
    """
    Combines recent conversation turns with the current user message so the model
    maintains context within the active chat thread.
    """
    clean_current = current_message.strip()
    if not history:
        return clean_current

    lines: List[str] = [
        "RECENT CONVERSATION CONTEXT (use this to understand follow-ups):",
    ]
    for item in history:
        speaker = "Assistant (BlackBull)" if item["role"] == "assistant" else "User"
        lines.append(f"{speaker}: {item['content']}")

    lines.append("")
    lines.append(f"CURRENT USER MESSAGE: {clean_current}")
    return "\n".join(lines)