import logging
import os
import time
from collections import defaultdict, deque

from dotenv import load_dotenv

# Load .env before importing main/planner so GEMINI_API_KEY is available
load_dotenv()

from fastapi import Depends, FastAPI, HTTPException, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from sse_starlette.sse import EventSourceResponse  # noqa: E402

import main as agent_module  # noqa: E402
import planner as planner_module  # noqa: E402
from schemas import (  # noqa: E402
    ChatRequest,
    DeleteThreadResponse,
    HealthResponse,
    PlanRequest,
    StudyPlanResponse,
)
from streaming import map_friendly_error, stream_agent_events  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("student_helper")

app = FastAPI(
    title="Student Helper Agent API",
    description="FastAPI + SSE wrapper around the LangChain Student Helper Agent.",
    version="1.0.0",
)

raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
allowed_origins = [
    origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class InMemoryRateLimiter:
    """Simple sliding-window per-IP rate limiter (20 requests/minute)."""

    def __init__(self, max_requests: int = 20, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, client_ip: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        timestamps = self._hits[client_ip]
        while timestamps and timestamps[0] < cutoff:
            timestamps.popleft()
        if len(timestamps) >= self.max_requests:
            raise HTTPException(
                status_code=429,
                detail="Too many requests, please wait a moment",
            )
        timestamps.append(now)


rate_limiter = InMemoryRateLimiter(max_requests=20, window_seconds=60)


async def enforce_rate_limit(request: Request) -> None:
    # On Vercel (behind a proxy) the real user IP is in x-forwarded-for;
    # request.client.host would be the proxy, so every user would share one limit.
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    else:
        client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip)


@app.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok")


@app.post("/api/chat", dependencies=[Depends(enforce_rate_limit)])
async def chat_endpoint(body: ChatRequest, request: Request) -> EventSourceResponse:
    logger.info("chat_start thread_id=%s", body.thread_id)
    return EventSourceResponse(
        stream_agent_events(
            agent=agent_module.agent,
            message=body.message,
            thread_id=body.thread_id,
            request=request,
        ),
        media_type="text/event-stream",
    )


@app.post(
    "/api/plan",
    response_model=StudyPlanResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def plan_endpoint(body: PlanRequest) -> StudyPlanResponse:
    start_time = time.perf_counter()
    try:
        result = await planner_module.planner.ainvoke(
            {"messages": [{"role": "user", "content": body.request}]}
        )
        structured = result["structured_response"]
        duration_ms = (time.perf_counter() - start_time) * 1000
        logger.info("plan_complete duration_ms=%.1f", duration_ms)
        return StudyPlanResponse(**structured.model_dump())
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Error generating study plan")
        status_code, friendly = map_friendly_error(exc)
        raise HTTPException(status_code=status_code, detail=friendly) from exc


@app.delete(
    "/api/chat/{thread_id}",
    response_model=DeleteThreadResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def delete_thread(thread_id: str) -> DeleteThreadResponse:
    checkpointer = getattr(agent_module.agent, "checkpointer", None)
    if checkpointer is not None and hasattr(checkpointer, "delete_thread"):
        checkpointer.delete_thread(thread_id)
    logger.info("thread_deleted thread_id=%s", thread_id)
    return DeleteThreadResponse(ok=True)
