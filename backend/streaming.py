import json
import logging
import time
from collections.abc import AsyncGenerator
from typing import Any

from fastapi import Request

logger = logging.getLogger("student_helper")


def extract_text(message: Any) -> str:
    """Safely extract text from LangChain/Gemini message chunks or AIMessages."""
    if message is None:
        return ""

    # LangChain >=0.3/1.0 message.text property
    text_attr = getattr(message, "text", None)
    if isinstance(text_attr, str) and text_attr:
        return text_attr

    content = getattr(message, "content", message)
    if isinstance(content, str):
        return content

    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and block.get("type") == "text":
                text_val = block.get("text")
                if isinstance(text_val, str):
                    parts.append(text_val)
        return "".join(parts)

    return ""


def map_friendly_error(exc: Exception) -> tuple[int, str]:
    """Map raw backend/LLM exceptions to safe user-facing messages and HTTP status."""
    raw = f"{type(exc).__name__}: {exc}".lower()

    if any(
        k in raw
        for k in ("429", "resourceexhausted", "rate limit", "ratelimit", "quota")
    ):
        return 429, "Too many requests, please wait a moment"

    if any(
        k in raw
        for k in (
            "api_key",
            "api key",
            "gemini_api_key",
            "unauthenticated",
            "permissiondenied",
            "permission denied",
            "invalid authentication",
            "401",
            "403",
        )
    ):
        return 500, "API key is missing or invalid. Please check server configuration."

    if any(k in raw for k in ("404", "not found", "not_found", "model_not_found")):
        return 404, "Requested AI model was not found."

    return 500, "Something went wrong"


async def stream_agent_events(
    agent: Any,
    message: str,
    thread_id: str,
    request: Request,
) -> AsyncGenerator[dict[str, str], None]:
    """Stream agent.astream(stream_mode=['updates', 'messages']) as SSE data dicts."""
    start_time = time.perf_counter()
    tools_used: list[str] = []
    config = {"configurable": {"thread_id": thread_id}}
    inputs = {"messages": [{"role": "user", "content": message}]}

    def sse(payload: dict[str, Any]) -> dict[str, str]:
        return {"data": json.dumps(payload)}

    try:
        async for mode, chunk in agent.astream(
            inputs,
            config,
            stream_mode=["updates", "messages"],
        ):
            if await request.is_disconnected():
                logger.info(
                    "Client disconnected thread_id=%s after %.1fms",
                    thread_id,
                    (time.perf_counter() - start_time) * 1000,
                )
                return

            if mode == "messages":
                if not isinstance(chunk, (tuple, list)) or len(chunk) != 2:
                    continue
                msg_chunk, metadata = chunk
                node = (metadata or {}).get("langgraph_node")
                if node != "model":
                    continue
                token_text = extract_text(msg_chunk)
                if token_text:
                    yield sse({"type": "token", "content": token_text})

            elif mode == "updates" and isinstance(chunk, dict):
                for node_name, update in chunk.items():
                    if not isinstance(update, dict):
                        continue
                    msgs = update.get("messages") or []

                    if "topic_guardrail" in node_name:
                        for msg in msgs:
                            refusal_text = extract_text(msg)
                            if refusal_text:
                                yield sse({"type": "blocked", "content": refusal_text})

                    elif node_name == "model":
                        for msg in msgs:
                            for call in getattr(msg, "tool_calls", None) or []:
                                call_id = str(call.get("id") or "")
                                call_name = str(call.get("name") or "")
                                call_args = call.get("args") or {}
                                if call_name:
                                    tools_used.append(call_name)
                                yield sse(
                                    {
                                        "type": "tool_start",
                                        "id": call_id,
                                        "name": call_name,
                                        "args": call_args,
                                    }
                                )

                    elif node_name == "tools":
                        for msg in msgs:
                            tool_call_id = str(getattr(msg, "tool_call_id", "") or "")
                            output_text = extract_text(msg) or str(
                                getattr(msg, "content", "")
                            )
                            yield sse(
                                {
                                    "type": "tool_end",
                                    "id": tool_call_id,
                                    "output": output_text,
                                }
                            )

    except Exception as exc:
        logger.exception("Error while streaming chat for thread_id=%s", thread_id)
        _, friendly = map_friendly_error(exc)
        yield sse({"type": "error", "content": friendly})
    finally:
        duration_ms = (time.perf_counter() - start_time) * 1000
        logger.info(
            "chat_complete thread_id=%s tools=%s duration_ms=%.1f",
            thread_id,
            tools_used,
            duration_ms,
        )
        if not await request.is_disconnected():
            yield sse({"type": "done"})
