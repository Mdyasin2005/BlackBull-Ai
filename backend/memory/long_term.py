# X:\New\backend\memory\long_term.py

from typing import List
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from memory.database import MemoryItem, utc_now


async def add_memory(
    db: AsyncSession,
    user_id: int,
    content: str,
    category: str = "general",
) -> MemoryItem:
    cleaned = " ".join(content.strip().split())
    clean_category = (category or "general").strip().lower()[:50] or "general"

    item = MemoryItem(
        user_id=user_id,
        content=cleaned,
        category=clean_category,
        created_at=utc_now(),
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def list_memories(
    db: AsyncSession,
    user_id: int,
    limit: int = 30,
) -> List[MemoryItem]:
    result = await db.execute(
        select(MemoryItem)
        .where(MemoryItem.user_id == user_id)
        .order_by(desc(MemoryItem.id))
        .limit(max(1, limit))
    )
    return list(result.scalars().all())


async def delete_memory(
    db: AsyncSession,
    memory_id: int,
    user_id: int,
) -> bool:
    result = await db.execute(
        select(MemoryItem).where(
            MemoryItem.id == memory_id,
            MemoryItem.user_id == user_id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        return False
    await db.delete(item)
    await db.commit()
    return True


def format_memories_for_prompt(memories: List[MemoryItem]) -> str:
    if not memories:
        return ""
    lines = ["SAVED LONG-TERM USER MEMORY:"]
    for mem in reversed(memories):
        lines.append(f"- [{mem.category}] {mem.content}")
    return "\n".join(lines)