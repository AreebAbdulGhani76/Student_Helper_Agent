import * as mockApi from "./mock";
import * as realApi from "./real";
import type { ChatEvent } from "@/types/chat";
import type { StudyPlan } from "@/types/planner";

export type { ChatEvent } from "@/types/chat";
export type { StudyPlan } from "@/types/planner";

const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const activeApi = useMock ? mockApi : realApi;

export function streamChat(
  message: string,
  threadId: string,
  signal: AbortSignal
): AsyncGenerator<ChatEvent> {
  return activeApi.streamChat(message, threadId, signal);
}

export function createStudyPlan(request: string): Promise<StudyPlan> {
  return activeApi.createStudyPlan(request);
}
