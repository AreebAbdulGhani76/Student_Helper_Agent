# Student Helper Agent — Frontend

Modern Next.js (App Router) frontend for the **Student Helper** LangChain AI agent. It ships with a realistic, streaming **Mock API** so the entire experience works standalone without a backend, and is architected for a one-line environment switch to a real backend later.

## Features

- **Streaming AI Chat (`/`)**:
  - Collapsible sidebar (drawer on mobile) with `localStorage` chat history, rename, delete, and **New chat** (`crypto.randomUUID()` thread isolation).
  - Animated, collapsible **Tool Call Cards** (`course_schedule`, `define_term`, `study_hours`) with running spinner, completion checkmark, arguments, and output.
  - **Guardrail UI**: Off-topic questions display a distinct amber **Off-topic question** card.
  - **Thread Memory**: Remembers your name within the same chat thread (e.g., `"Hi, I'm Ali!"` -> `"What's my name?"`).
  - Stop generation, copy response, regenerate last answer, Markdown rendering, Enter-to-send / Shift+Enter newline, and character counter.
- **Study Planner (`/planner`)**:
  - Topic + hours-per-topic form with quick presets.
  - Skeleton loader, animated total-hours counter, interactive topic timeline with progress bar, and highlighted study tip quote.
- **Dark Mode First**: Near-black navy aesthetic with indigo-to-violet accents and a light/dark theme toggle.

## Getting Started (Windows PowerShell)

```powershell
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run a production build check:

```powershell
npm run build
```

## Switching from Mock API to a Real Backend

All UI components import `streamChat` and `createStudyPlan` from [`lib/api/index.ts`](lib/api/index.ts).

1. Copy `.env.local.example` to `.env.local`:
   ```powershell
   Copy-Item .env.local.example .env.local
   ```
2. Update `.env.local`:
   ```env
   NEXT_PUBLIC_USE_MOCK=false
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
3. Implement your FastAPI / LangChain backend endpoints matching [`lib/api/real.ts`](lib/api/real.ts):
   - `POST /api/chat` — accepts `{ message, thread_id }` and streams `text/event-stream` (SSE) JSON lines for `ChatEvent` (`tool_start`, `tool_end`, `token`, `blocked`, `error`, `done`).
   - `POST /api/plan` — accepts `{ request }` and returns a `StudyPlan` JSON object (`{ topics, hours_per_topic, total_hours, tip }`).

## Project Structure

```text
app/
  globals.css
  layout.tsx
  page.tsx                 # Chat page (/)
  planner/page.tsx         # Study Planner page (/planner)
components/
  chat/                    # Sidebar, WelcomeScreen, ChatMessage, ChatInput, ChatInterface
  planner/                 # PlannerForm, StudyPlanResult, PlannerSkeleton
  tools/                   # ToolCallCard
  ui/                      # Button, Skeleton
  theme-provider.tsx
  theme-toggle.tsx
hooks/
  useChat.ts               # Thread state, localStorage persistence, SSE stream consumer
lib/
  api/
    index.ts               # Public API switcher (mock vs real)
    mock.ts                # Realistic mock agent + study planner
    real.ts                # Real backend SSE & fetch client placeholder
  utils.ts
types/
  chat.ts
  planner.ts
```
