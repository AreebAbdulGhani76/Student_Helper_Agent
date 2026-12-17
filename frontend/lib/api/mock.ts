import type { ChatEvent } from "@/types/chat";
import type { StudyPlan } from "@/types/planner";

const SCHEDULE: Record<string, string> = {
  python: "Mon & Wed, 7-9 PM",
  langchain: "Sat, 3-6 PM",
};

const GLOSSARY: Record<string, string> = {
  agent: "An LLM that uses tools in a loop",
  tool: "A function the model can call",
};

const BLOCKED_MESSAGE =
  "Sorry, main sirf class timings, AI concepts aur study planning mein madad kar sakta hoon.";

// In-memory student name store keyed by threadId
const threadMemory = new Map<string, string>();

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function extractName(message: string): string | null {
  const patterns = [
    /(?:my name is|i'm|i am|mera naam)\s+([a-zA-Z][a-zA-Z0-9_-]{1,24})/i,
    /^hi[,!]?\s+i'm\s+([a-zA-Z][a-zA-Z0-9_-]{1,24})/i,
  ];
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match?.[1]) {
      const raw = match[1].trim();
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }
  return null;
}

function isAskingName(lower: string): boolean {
  return (
    lower.includes("what's my name") ||
    lower.includes("what is my name") ||
    lower.includes("who am i") ||
    lower.includes("mera naam kya") ||
    lower.includes("do you remember my name")
  );
}

function isGreetingOrIntro(lower: string): boolean {
  return (
    /\b(hi|hello|hey|salam|assalam)\b/i.test(lower) ||
    lower.includes("my name") ||
    lower.includes("i'm ") ||
    lower.includes("i am ") ||
    isAskingName(lower)
  );
}

interface PlannedTool {
  id: string;
  name: "course_schedule" | "define_term" | "study_hours";
  args: Record<string, unknown>;
  output: string;
}

function detectTools(message: string): PlannedTool[] {
  const lower = message.toLowerCase();
  const planned: PlannedTool[] = [];

  // 1. Course schedule detection
  if (
    lower.includes("class") ||
    lower.includes("timing") ||
    lower.includes("when") ||
    lower.includes("schedule")
  ) {
    const courses: string[] = [];
    if (lower.includes("python")) courses.push("python");
    if (lower.includes("langchain")) courses.push("langchain");
    if (courses.length === 0) courses.push("python", "langchain");

    for (const course of courses) {
      planned.push({
        id: crypto.randomUUID(),
        name: "course_schedule",
        args: { course },
        output: SCHEDULE[course] ?? "Course not found",
      });
    }
  }

  // 2. Define term detection
  if (
    lower.includes("what is") ||
    lower.includes("define") ||
    lower.includes("meaning")
  ) {
    const terms: string[] = [];
    if (lower.includes("agent")) terms.push("agent");
    if (lower.includes("tool")) terms.push("tool");
    if (terms.length === 0) {
      // Extract last meaningful word for realistic lookup
      const cleaned = lower.replace(/[?.,!]/g, "").trim();
      const words = cleaned.split(/\s+/);
      const guess = words[words.length - 1] || "agent";
      terms.push(guess);
    }

    for (const term of terms) {
      planned.push({
        id: crypto.randomUUID(),
        name: "define_term",
        args: { term },
        output: GLOSSARY[term] ?? "Not in glossary",
      });
    }
  }

  // 3. Study hours detection (numbers + hours/topics)
  const hasTimeKeywords =
    lower.includes("hour") ||
    lower.includes("hours") ||
    lower.includes("topic") ||
    lower.includes("topics") ||
    lower.includes("total time");
  const numbers = message.match(/\d+(?:\.\d+)?/g);

  if (hasTimeKeywords && numbers && numbers.length >= 2) {
    const topics = Math.max(1, Math.round(Number(numbers[0])));
    const hoursPerTopic = Number(numbers[1]);
    const total = Number((topics * hoursPerTopic).toFixed(2));
    planned.push({
      id: crypto.randomUUID(),
      name: "study_hours",
      args: { topics, hours_per_topic: hoursPerTopic },
      output: `${total} hours in total`,
    });
  }

  return planned;
}

async function* streamTextWords(
  text: string,
  signal: AbortSignal
): AsyncGenerator<ChatEvent> {
  const tokens = text.split(/(\s+)/);
  for (const token of tokens) {
    if (signal.aborted) return;
    if (token.length === 0) continue;
    yield { type: "token", content: token };
    const delay = 30 + Math.floor(Math.random() * 11); // 30-40ms
    await sleep(delay, signal);
  }
}

export async function* streamChat(
  message: string,
  threadId: string,
  signal: AbortSignal
): AsyncGenerator<ChatEvent> {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // Simulated error trigger for testing error states
  if (lower.includes("error")) {
    await sleep(450, signal);
    if (signal.aborted) return;
    yield {
      type: "error",
      content:
        "Simulated agent error: Unable to reach the language model. Please try again or rephrase your prompt.",
    };
    yield { type: "done" };
    return;
  }

  // Extract and remember student name if introduced
  const introducedName = extractName(trimmed);
  if (introducedName) {
    threadMemory.set(threadId, introducedName);
  }
  const rememberedName = threadMemory.get(threadId);

  const plannedTools = detectTools(trimmed);

  // If no tools matched, check greeting/memory or block off-topic
  if (plannedTools.length === 0) {
    if (isGreetingOrIntro(lower)) {
      await sleep(350, signal);
      if (signal.aborted) return;

      let reply: string;
      if (isAskingName(lower)) {
        reply = rememberedName
          ? `Your name is **${rememberedName}**! How can I help you with your classes, AI concepts, or study planning today?`
          : "I don't know your name yet! Tell me something like *\"Hi, I'm Ali!\"* and I'll remember it for this chat.";
      } else if (introducedName) {
        reply = `Nice to meet you, **${introducedName}**! I've noted your name for this session.\n\nI can help you with:\n- **Class timings** (Python & LangChain)\n- **AI concepts** (like *agent* or *tool*)\n- **Study time calculations** & planning\n\nWhat would you like to explore first?`;
      } else if (rememberedName) {
        reply = `Hey **${rememberedName}**! Ready to help with your **class schedule**, **AI definitions**, or **study hours**. What's on your mind?`;
      } else {
        reply =
          "Hello! I'm **Student Helper**, your AI study assistant.\n\nAsk me about **Python or LangChain class timings**, **AI concepts** (e.g., *agent*, *tool*), or **study hour estimates**.";
      }

      yield* streamTextWords(reply, signal);
      if (!signal.aborted) {
        yield { type: "done" };
      }
      return;
    }

    // Guardrail: off-topic blocked
    await sleep(400, signal);
    if (signal.aborted) return;
    yield { type: "blocked", content: BLOCKED_MESSAGE };
    yield { type: "done" };
    return;
  }

  // Execute one or more tools sequentially with realistic delays
  for (const tool of plannedTools) {
    await sleep(600, signal);
    if (signal.aborted) return;

    yield {
      type: "tool_start",
      id: tool.id,
      name: tool.name,
      args: tool.args,
    };

    await sleep(800, signal);
    if (signal.aborted) return;

    yield {
      type: "tool_end",
      id: tool.id,
      output: tool.output,
    };
  }

  // Build final Markdown response from tool outputs
  const sections: string[] = [];
  const greetingPrefix = rememberedName ? `Here you go, **${rememberedName}**:\n\n` : "";

  const scheduleTools = plannedTools.filter((t) => t.name === "course_schedule");
  if (scheduleTools.length > 0) {
    const lines = scheduleTools.map((t) => {
      const course = String(t.args.course);
      const label = course.charAt(0).toUpperCase() + course.slice(1);
      return `- **${label}**: \`${t.output}\``;
    });
    sections.push(`### Class Schedule\n${lines.join("\n")}`);
  }

  const defineTools = plannedTools.filter((t) => t.name === "define_term");
  if (defineTools.length > 0) {
    const lines = defineTools.map((t) => {
      const term = String(t.args.term);
      if (t.output === "Not in glossary") {
        return `- **${term}**: Not found in my glossary yet. Try asking about **agent** or **tool**!`;
      }
      return `- **${term}**: ${t.output}`;
    });
    sections.push(`### AI Concept\n${lines.join("\n")}`);
  }

  const hoursTools = plannedTools.filter((t) => t.name === "study_hours");
  if (hoursTools.length > 0) {
    const lines = hoursTools.map((t) => {
      const topics = Number(t.args.topics);
      const perTopic = Number(t.args.hours_per_topic);
      return `For **${topics} topics** at **${perTopic} hours each**, you'll need **${t.output}**.`;
    });
    sections.push(`### Study Time Estimate\n${lines.join("\n")}`);
  }

  const finalText = `${greetingPrefix}${sections.join("\n\n")}`;
  yield* streamTextWords(finalText, signal);

  if (!signal.aborted) {
    yield { type: "done" };
  }
}

const TOPIC_ROADMAPS: Array<{ match: RegExp; topics: string[]; tip: string }> = [
  {
    match: /langchain/i,
    topics: [
      "LLM Models & Prompt Templates",
      "Structured Outputs & Output Parsers",
      "Custom Tools with @tool Decorator",
      "Agent Loops & Tool Calling",
      "Conversation Memory & Guardrails",
    ],
    tip: "Build a mini agent after each topic — hands-on tool calling cements the loop faster than reading docs.",
  },
  {
    match: /python/i,
    topics: [
      "Variables, Types & Control Flow",
      "Functions, Modules & Virtual Environments",
      "Lists, Dicts & Comprehensions",
      "Object-Oriented Programming Basics",
      "Async I/O & Calling External APIs",
    ],
    tip: "Practice 20 minutes of small coding drills daily rather than cramming syntax all at once.",
  },
  {
    match: /next\.?js|react|frontend/i,
    topics: [
      "App Router & Server vs Client Components",
      "Tailwind CSS & Responsive Layouts",
      "State Management & Custom Hooks",
      "Streaming UI & Async Data Fetching",
      "Accessibility & Production Build Checks",
    ],
    tip: "Keep components small and test keyboard navigation early so accessibility comes naturally.",
  },
];

export async function createStudyPlan(request: string): Promise<StudyPlan> {
  // Simulate realistic LLM structured output latency
  await new Promise((resolve) => setTimeout(resolve, 900));

  const trimmed = request.trim();
  const numberMatch = trimmed.match(/(\d+(?:\.\d+)?)/);
  const hoursPerTopic = numberMatch ? Math.max(0.5, Number(numberMatch[1])) : 1.5;

  const matched = TOPIC_ROADMAPS.find((item) => item.match.test(trimmed));

  // Extract clean subject name for fallback roadmap
  const cleanSubject =
    trimmed
      .replace(/,?\s*\d+(?:\.\d+)?\s*hours?(?:\s*per\s*topic)?/gi, "")
      .replace(/^plan\s+/i, "")
      .trim() || "Core Foundations";

  const topics = matched
    ? matched.topics
    : [
        `${cleanSubject}: Core Concepts & Mental Model`,
        `${cleanSubject}: Environment Setup & First Example`,
        `${cleanSubject}: Key Patterns & Building Blocks`,
        `${cleanSubject}: Practical Mini-Project`,
        `${cleanSubject}: Review, Edge Cases & Self-Quiz`,
      ];

  const tip = matched
    ? matched.tip
    : `Use active recall at the end of every ${hoursPerTopic}-hour block: close your notes and explain the concept out loud.`;

  return {
    topics,
    hours_per_topic: hoursPerTopic,
    total_hours: Number((topics.length * hoursPerTopic).toFixed(2)),
    tip,
  };
}
