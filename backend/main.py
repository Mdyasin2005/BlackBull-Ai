# X:\New\backend\main.py

import asyncio
import json
import os
from contextlib import asynccontextmanager
from datetime import datetime
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from auth import get_current_user, router as auth_router
from memory.database import AsyncSessionLocal, Conversation, Message, User, get_db, init_db, utc_now
from memory.long_term import add_memory, delete_memory, format_memories_for_prompt, list_memories
from memory.short_term import build_prompt_with_history, get_recent_messages
from models.llm import get_ai_response, stream_ai_response


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="BLACK BULL API",
    description="Backend API for the BLACK BULL AI Agent",
    version="1.5.0",
    lifespan=lifespan,
)

# Allow local Next.js and deployed frontend origins to communicate with this backend
allowed_origins = ["http://localhost:3000"]
frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    for origin in frontend_url.split(","):
        cleaned_origin = origin.strip().rstrip("/")
        if cleaned_origin and cleaned_origin not in allowed_origins:
            allowed_origins.append(cleaned_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)


# --- Pydantic Schemas ---


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None


class ChatResponse(BaseModel):
    reply: str
    conversation_id: int
    title: str


class ConversationCreate(BaseModel):
    title: Optional[str] = "New Chat"


class ConversationRename(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)


class MemoryCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)
    category: Optional[str] = "general"


class MemoryOut(BaseModel):
    id: int
    content: str
    category: str
    created_at: datetime

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationSummaryOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ConversationDetailOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageOut]

    class Config:
        from_attributes = True


def build_title_from_message(text: str) -> str:
    cleaned = " ".join(text.strip().split())
    if len(cleaned) <= 40:
        return cleaned or "New Chat"
    return cleaned[:37].rstrip() + "..."


def assemble_model_prompt(
    current_message: str,
    history: List[dict[str, str]],
    long_term_block: str,
) -> str:
    base_prompt = build_prompt_with_history(current_message, history)
    if not long_term_block:
        return base_prompt
    return f"{long_term_block}\n\n{base_prompt}"


# --- Routes ---


@app.get("/")
def home():
    return {
        "message": "BLACK BULL API is running!"
    }


@app.get("/memories", response_model=List[MemoryOut])
async def get_memories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await list_memories(db, user_id=current_user.id)


@app.post("/memories", response_model=MemoryOut, status_code=201)
async def create_memory(
    payload: MemoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    clean_content = " ".join(payload.content.strip().split())
    if not clean_content:
        raise HTTPException(status_code=400, detail="Memory content cannot be empty.")
    return await add_memory(
        db,
        user_id=current_user.id,
        content=clean_content,
        category=payload.category or "general",
    )


@app.delete("/memories/{memory_id}")
async def remove_memory(
    memory_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = await delete_memory(db, memory_id=memory_id, user_id=current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Memory not found.")
    return {"deleted": True, "id": memory_id}


@app.get("/conversations", response_model=List[ConversationSummaryOut])
async def list_conversations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == current_user.id)
        .order_by(desc(Conversation.updated_at), desc(Conversation.id))
    )
    return result.scalars().all()


@app.post("/conversations", response_model=ConversationDetailOut, status_code=201)
async def create_conversation(
    payload: Optional[ConversationCreate] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    title = (payload.title.strip() if payload and payload.title else "") or "New Chat"
    now = utc_now()
    conversation = Conversation(
        user_id=current_user.id,
        title=title[:200],
        created_at=now,
        updated_at=now,
    )
    db.add(conversation)
    await db.commit()
    await db.refresh(conversation)

    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation.id, Conversation.user_id == current_user.id)
    )
    return result.scalar_one()


@app.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
async def get_conversation(
    conversation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conversation


@app.patch("/conversations/{conversation_id}", response_model=ConversationSummaryOut)
async def rename_conversation(
    conversation_id: int,
    payload: ConversationRename,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    new_title = " ".join(payload.title.strip().split())
    if not new_title:
        raise HTTPException(status_code=400, detail="Title cannot be empty.")

    conversation.title = new_title[:200]
    conversation.updated_at = utc_now()
    await db.commit()
    await db.refresh(conversation)
    return conversation


@app.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    await db.delete(conversation)
    await db.commit()
    return {"deleted": True, "id": conversation_id}


@app.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    clean_message = request.message.strip()
    if not clean_message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    conversation: Optional[Conversation] = None
    if request.conversation_id is not None:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == request.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conversation = result.scalar_one_or_none()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        now = utc_now()
        conversation = Conversation(
            user_id=current_user.id,
            title=build_title_from_message(clean_message),
            created_at=now,
            updated_at=now,
        )
        db.add(conversation)
        await db.flush()

    prior_history = await get_recent_messages(db, conversation.id, limit=10)
    saved_memories = await list_memories(db, user_id=current_user.id)
    long_term_block = format_memories_for_prompt(saved_memories)
    model_prompt = assemble_model_prompt(clean_message, prior_history, long_term_block)

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=clean_message,
        created_at=utc_now(),
    )
    db.add(user_msg)

    try:
        answer = await asyncio.to_thread(
            get_ai_response,
            model_prompt,
            user_name=current_user.name,
        )
    except Exception as error:
        await db.rollback()
        print(f"Chat endpoint error: {error}")
        raise HTTPException(
            status_code=500,
            detail="Failed to generate AI response."
        )

    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=answer,
        created_at=utc_now(),
    )
    db.add(assistant_msg)
    conversation.updated_at = utc_now()

    await db.commit()
    await db.refresh(conversation)

    return ChatResponse(
        reply=answer,
        conversation_id=conversation.id,
        title=conversation.title,
    )


@app.post("/chat/stream")
async def chat_stream(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    clean_message = request.message.strip()
    if not clean_message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    user_id = current_user.id
    user_name = current_user.name

    async with AsyncSessionLocal() as db:
        conversation: Optional[Conversation] = None
        if request.conversation_id is not None:
            result = await db.execute(
                select(Conversation).where(
                    Conversation.id == request.conversation_id,
                    Conversation.user_id == user_id,
                )
            )
            conversation = result.scalar_one_or_none()
            if not conversation:
                raise HTTPException(status_code=404, detail="Conversation not found.")
        else:
            now = utc_now()
            conversation = Conversation(
                user_id=user_id,
                title=build_title_from_message(clean_message),
                created_at=now,
                updated_at=now,
            )
            db.add(conversation)
            await db.flush()

        prior_history = await get_recent_messages(db, conversation.id, limit=10)
        saved_memories = await list_memories(db, user_id=user_id)
        long_term_block = format_memories_for_prompt(saved_memories)
        model_prompt = assemble_model_prompt(clean_message, prior_history, long_term_block)

        user_msg = Message(
            conversation_id=conversation.id,
            role="user",
            content=clean_message,
            created_at=utc_now(),
        )
        db.add(user_msg)
        await db.commit()
        conversation_id = conversation.id
        conversation_title = conversation.title

    async def event_generator():
        queue: asyncio.Queue[Optional[str]] = asyncio.Queue()
        loop = asyncio.get_running_loop()
        full_reply_parts: List[str] = []

        def produce_chunks():
            try:
                for token in stream_ai_response(model_prompt, user_name=user_name):
                    asyncio.run_coroutine_threadsafe(queue.put(token), loop).result()
            except Exception as exc:
                asyncio.run_coroutine_threadsafe(
                    queue.put(json.dumps({"type": "error", "detail": str(exc)})),
                    loop,
                ).result()
            finally:
                asyncio.run_coroutine_threadsafe(queue.put(None), loop).result()

        yield json.dumps({
            "type": "meta",
            "conversation_id": conversation_id,
            "title": conversation_title,
        }) + "\n"

        producer_task = asyncio.create_task(asyncio.to_thread(produce_chunks))

        try:
            while True:
                item = await queue.get()
                if item is None:
                    break

                if item.startswith('{"type": "error"'):
                    yield item + "\n"
                    return

                full_reply_parts.append(item)
                yield json.dumps({"type": "token", "content": item}) + "\n"

            final_reply = "".join(full_reply_parts).strip()
            if final_reply:
                async with AsyncSessionLocal() as save_db:
                    conv_res = await save_db.execute(
                        select(Conversation).where(
                            Conversation.id == conversation_id,
                            Conversation.user_id == user_id,
                        )
                    )
                    conv = conv_res.scalar_one_or_none()
                    if conv:
                        assistant_msg = Message(
                            conversation_id=conversation_id,
                            role="assistant",
                            content=final_reply,
                            created_at=utc_now(),
                        )
                        save_db.add(assistant_msg)
                        conv.updated_at = utc_now()
                        await save_db.commit()

            yield json.dumps({
                "type": "done",
                "conversation_id": conversation_id,
                "title": conversation_title,
            }) + "\n"

        except asyncio.CancelledError:
            partial_reply = "".join(full_reply_parts).strip()
            if partial_reply:
                async with AsyncSessionLocal() as save_db:
                    conv_res = await save_db.execute(
                        select(Conversation).where(
                            Conversation.id == conversation_id,
                            Conversation.user_id == user_id,
                        )
                    )
                    conv = conv_res.scalar_one_or_none()
                    if conv:
                        save_db.add(
                            Message(
                                conversation_id=conversation_id,
                                role="assistant",
                                content=partial_reply,
                                created_at=utc_now(),
                            )
                        )
                        conv.updated_at = utc_now()
                        await save_db.commit()
            raise
        finally:
            if not producer_task.done():
                producer_task.cancel()

    return StreamingResponse(
        event_generator(),
        media_type="application/x-ndjson",
    )