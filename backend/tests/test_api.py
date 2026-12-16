import json
import sys
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import httpx
import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main as agent_module  # noqa: E402
import planner as planner_module  # noqa: E402
import server  # noqa: E402
from planner import StudyPlan  # noqa: E402


def parse_sse_events(raw_text: str) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    for line in raw_text.splitlines():
        line = line.strip()
        if not line.startswith("data:"):
            continue
        payload = line[5:].strip()
        if payload:
            events.append(json.loads(payload))
    return events


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    server.rate_limiter._hits.clear()


@pytest.mark.anyio
async def test_health():
    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


@pytest.mark.anyio
async def test_chat_validation_422():
    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp_empty = await client.post(
            "/api/chat", json={"message": "", "thread_id": "t1"}
        )
        resp_blank = await client.post(
            "/api/chat", json={"message": "   ", "thread_id": "t1"}
        )
    assert resp_empty.status_code == 422
    assert resp_blank.status_code == 422


@pytest.mark.anyio
async def test_chat_tool_streaming_order(monkeypatch):
    class FakeCheckpointer:
        def __init__(self) -> None:
            self.deleted: list[str] = []

        def delete_thread(self, thread_id: str) -> None:
            self.deleted.append(thread_id)

    class FakeAgent:
        def __init__(self) -> None:
            self.checkpointer = FakeCheckpointer()

        async def astream(self, inputs, config, stream_mode):
            # 1. Model decides to call course_schedule
            ai_tool_call = SimpleNamespace(
                tool_calls=[
                    {
                        "id": "call_1",
                        "name": "course_schedule",
                        "args": {"course": "langchain"},
                    }
                ]
            )
            yield ("updates", {"model": {"messages": [ai_tool_call]}})

            # 2. Tool executes and returns ToolMessage
            tool_msg = SimpleNamespace(
                tool_call_id="call_1",
                content="Sat, 3-6 PM",
            )
            yield ("updates", {"tools": {"messages": [tool_msg]}})

            # 3. Model streams tokens (including Gemini list-of-blocks & empty chunk ignored)
            yield ("messages", (SimpleNamespace(content=""), {"langgraph_node": "model"}))
            yield (
                "messages",
                (
                    SimpleNamespace(content=[{"type": "text", "text": "LangChain "}]),
                    {"langgraph_node": "model"},
                ),
            )
            yield (
                "messages",
                (
                    SimpleNamespace(content="class is Sat, 3-6 PM."),
                    {"langgraph_node": "model"},
                ),
            )

    fake_agent = FakeAgent()
    monkeypatch.setattr(agent_module, "agent", fake_agent)

    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/chat",
            json={"message": "When is the LangChain class?", "thread_id": "t1"},
        )

    assert resp.status_code == 200
    events = parse_sse_events(resp.text)
    assert [e["type"] for e in events] == [
        "tool_start",
        "tool_end",
        "token",
        "token",
        "done",
    ]
    assert events[0] == {
        "type": "tool_start",
        "id": "call_1",
        "name": "course_schedule",
        "args": {"course": "langchain"},
    }
    assert events[1] == {
        "type": "tool_end",
        "id": "call_1",
        "output": "Sat, 3-6 PM",
    }
    assert events[2]["content"] + events[3]["content"] == "LangChain class is Sat, 3-6 PM."


@pytest.mark.anyio
async def test_chat_blocked_question(monkeypatch):
    refusal = (
        "Sorry, main sirf class timings, AI concepts aur study planning "
        "mein madad kar sakta hoon."
    )

    class FakeBlockedAgent:
        async def astream(self, inputs, config, stream_mode):
            yield (
                "updates",
                {
                    "topic_guardrail.before_agent": {
                        "messages": [SimpleNamespace(content=refusal)],
                        "jump_to": "end",
                    }
                },
            )

    monkeypatch.setattr(agent_module, "agent", FakeBlockedAgent())

    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/chat",
            json={"message": "Who won the cricket match?", "thread_id": "t2"},
        )

    assert resp.status_code == 200
    events = parse_sse_events(resp.text)
    assert [e["type"] for e in events] == ["blocked", "done"]
    assert events[0]["content"] == refusal


@pytest.mark.anyio
async def test_plan_endpoint(monkeypatch):
    class FakePlanner:
        async def ainvoke(self, inputs):
            return {
                "structured_response": StudyPlan(
                    topics=["Prompts", "Tools", "Agents"],
                    hours_per_topic=1.5,
                    total_hours=4.5,
                    tip="Build a small tool after each section.",
                )
            }

    monkeypatch.setattr(planner_module, "planner", FakePlanner())

    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/plan",
            json={"request": "Plan LangChain basics, 1.5 hours per topic"},
        )

    assert resp.status_code == 200
    assert resp.json() == {
        "topics": ["Prompts", "Tools", "Agents"],
        "hours_per_topic": 1.5,
        "total_hours": 4.5,
        "tip": "Build a small tool after each section.",
    }


@pytest.mark.anyio
async def test_delete_thread(monkeypatch):
    deleted_threads: list[str] = []

    class FakeCheckpointer:
        def delete_thread(self, thread_id: str) -> None:
            deleted_threads.append(thread_id)

    monkeypatch.setattr(
        agent_module,
        "agent",
        SimpleNamespace(checkpointer=FakeCheckpointer()),
    )

    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.delete("/api/chat/thread-abc")

    assert resp.status_code == 200
    assert resp.json() == {"ok": True}
    assert deleted_threads == ["thread-abc"]
