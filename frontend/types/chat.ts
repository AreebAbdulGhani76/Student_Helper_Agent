export type ToolName = "course_schedule" | "define_term" | "study_hours";

export type ChatEvent =
  | { type: "token"; content: string }
  | { type: "tool_start"; id: string; name: string; args: Record<string, unknown> }
  | { type: "tool_end"; id: string; output: string }
  | { type: "blocked"; content: string }
  | { type: "error"; content: string }
  | { type: "done" };

export interface ToolCallItem {
  id: string;
  name: string;
  args: Record<string, unknown>;
  output?: string;
  status: "running" | "completed";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCallItem[];
  isBlocked?: boolean;
  isError?: boolean;
  createdAt: number;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
