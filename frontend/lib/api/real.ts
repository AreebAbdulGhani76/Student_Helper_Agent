import type { ChatEvent } from "@/types/chat";
import type { StudyPlan } from "@/types/planner";

/**
 * Real Backend API Client (Placeholder)
 *
 * When your FastAPI / LangChain backend is ready:
 * 1. Set NEXT_PUBLIC_USE_MOCK=false in .env.local
 * 2. Set NEXT_PUBLIC_API_URL=http://localhost:8000 (or your deployed URL)
 *
 * Expected backend endpoints:
 * - POST ${API_URL}/api/chat
 *   Body: { message: string, thread_id: string }
 *   Response: text/event-stream (Server-Sent Events) emitting JSON-encoded ChatEvent lines:
 *     data: {"type":"tool_start","id":"...","name":"course_schedule","args":{"course":"python"}}
 *     data: {"type":"tool_end","id":"...","output":"Mon & Wed, 7-9 PM"}
 *     data: {"type":"token","content":"Hello"}
 *     data: {"type":"done"}
 *
 * - POST ${API_URL}/api/plan
 *   Body: { request: string }
 *   Response: application/json matching StudyPlan
 */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export async function* streamChat(
  message: string,
  threadId: string,
  signal: AbortSignal
): AsyncGenerator<ChatEvent> {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, thread_id: threadId }),
    signal,
  });

  if (!response.ok || !response.body) {
    yield {
      type: "error",
      content: `Backend request failed with status ${response.status}`,
    };
    yield { type: "done" };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;

        const event = JSON.parse(payload) as ChatEvent;
        yield event;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function createStudyPlan(request: string): Promise<StudyPlan> {
  const response = await fetch(`${API_URL}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ request }),
  });

  if (!response.ok) {
    throw new Error(`Failed to generate study plan (${response.status})`);
  }

  return (await response.json()) as StudyPlan;
}
