import os
from typing import Iterator, Optional
from dotenv import load_dotenv
from google import genai
from google.genai import types
from agent.system_prompt import BLACK_BULL_SYSTEM_INSTRUCTION
from agent.tool_registry import AGENT_TOOLS

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("GEMINI_API_KEY not found in backend/.env")

client = genai.Client(api_key=API_KEY)

MODEL_NAME = "gemini-3.5-flash-lite"


def _build_config(user_name: Optional[str] = None) -> types.GenerateContentConfig:
    instruction = BLACK_BULL_SYSTEM_INSTRUCTION
    if user_name and user_name.strip():
        instruction = (
            f"{instruction}\n\n"
            f"Current authenticated account owner: {user_name.strip()}. "
            f"Address this user by their name ({user_name.strip()}) when appropriate, "
            f"and do not assume a different user's identity."
        )

    return types.GenerateContentConfig(
        system_instruction=instruction,
        tools=AGENT_TOOLS,
        temperature=0.5,
        max_output_tokens=300,
    )


def get_ai_response(prompt: str, user_name: Optional[str] = None) -> str:
    if not prompt or not prompt.strip():
        return "Please enter a message."

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=_build_config(user_name=user_name),
        )

        return response.text or "BlackBull returned an empty response."

    except Exception as error:
        print("GEMINI ERROR:", repr(error))
        raise RuntimeError("BlackBull request failed.") from error


def stream_ai_response(
    prompt: str,
    user_name: Optional[str] = None,
) -> Iterator[str]:
    """
    Yields text chunks progressively from Gemini using BlackBull's system instruction
    and registered tools.
    """
    if not prompt or not prompt.strip():
        yield "Please enter a message."
        return

    try:
        response_stream = client.models.generate_content_stream(
            model=MODEL_NAME,
            contents=prompt,
            config=_build_config(user_name=user_name),
        )

        for chunk in response_stream:
            if chunk.text:
                yield chunk.text

    except Exception as error:
        print("GEMINI STREAM ERROR:", repr(error))
        raise RuntimeError("BlackBull stream failed.") from error


