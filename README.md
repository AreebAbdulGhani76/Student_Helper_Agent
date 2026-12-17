# Student Helper Agent

Full-stack AI study assistant powered by **LangChain v1**, **Google Gemini**, **FastAPI**, and **Next.js (App Router)**.

It helps students with:
- **Class schedules** (`course_schedule` tool for Python & LangChain timings)
- **AI & programming concepts** (`define_term` tool)
- **Study time estimation** (`study_hours` tool)
- **Structured study plans** (`planner` agent returning a `StudyPlan`)
- **Topic guardrails** (blocks off-topic questions with a friendly refusal)
- **Per-thread conversation memory** (remembers context like the student's name within a chat)

The Next.js frontend works standalone with a built-in **Mock API** (`NEXT_PUBLIC_USE_MOCK=true`) or connects directly to the **FastAPI + LangChain backend** (`NEXT_PUBLIC_USE_MOCK=false`) over Server-Sent Events (SSE).

---

## Project Structure

```text
Student_Helper_Agent/
├── frontend/                    # Next.js (App Router) frontend (deploy root for Vercel)
│   ├── app/                     # Pages (/, /planner)
│   ├── components/
│   │   ├── chat/                # Sidebar, WelcomeScreen, ChatMessage, ChatInput, ChatInterface
│   │   ├── planner/             # PlannerForm, StudyPlanResult, PlannerSkeleton
│   │   ├── tools/               # Animated collapsible ToolCallCard
│   │   └── ui/                  # Button, Skeleton, ThemeToggle
│   ├── hooks/
│   │   └── useChat.ts           # Thread state, localStorage persistence, SSE consumer
│   ├── lib/
│   │   └── api/
│   │       ├── index.ts         # Public API switcher (mock vs real)
│   │       ├── mock.ts          # Standalone mock agent & planner
│   │       └── real.ts          # Real FastAPI SSE & fetch client
│   ├── types/                   # TypeScript interfaces (ChatEvent, StudyPlan, etc.)
│   └── package.json
│
├── backend/                     # FastAPI + LangChain v1 backend
│   ├── main.py                  # Core LangChain agent + InMemorySaver + middleware
│   ├── tools.py                 # course_schedule, define_term, study_hours tools
│   ├── guardrails.py            # @before_agent topic_guardrail middleware
│   ├── planner.py               # Structured-output StudyPlan agent
│   ├── server.py                # FastAPI app, CORS, rate limiting, routes
│   ├── streaming.py             # Converts agent.astream output into ChatEvent SSEs
│   ├── schemas.py               # Pydantic request/response models
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Backend environment template
│   ├── README.md                # Backend-specific docs & curl.exe examples
│   └── tests/
│       └── test_api.py          # Pytest + httpx API & streaming tests
│
└── README.md
```

---

## Quick Start (Windows PowerShell)

### Option 1: Frontend Only (Mock Mode)

Run the Next.js UI standalone without needing a Gemini API key:

```powershell
cd frontend

# Install Node dependencies
npm install

# Start the Next.js dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

### Option 2: Full-Stack (Next.js Frontend + FastAPI LangChain Backend)

Open **two PowerShell terminals**:

#### Terminal 1 — Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend

# Create and activate virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# Configure your Gemini API key (if backend/.env doesn't exist yet)
Copy-Item .env.example .env
# Edit backend/.env and set GEMINI_API_KEY=...

# Run FastAPI with hot reload
uvicorn server:app --reload --port 8000
```

Swagger API docs are available at [http://localhost:8000/docs](http://localhost:8000/docs).

#### Terminal 2 — Start the Next.js Frontend (`http://localhost:3000`)

In `frontend/.env.local` (or `frontend/.env`):

```env
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Then run:

```powershell
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to chat with the live LangChain agent.

---

## Deploying Frontend on Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variables:
   - `NEXT_PUBLIC_USE_MOCK=true` (for standalone demo without a backend), **or**
   - `NEXT_PUBLIC_USE_MOCK=false` and `NEXT_PUBLIC_API_URL=https://your-backend-url` (when connected to your deployed FastAPI backend; also add your Vercel URL to `ALLOWED_ORIGINS` in the backend).

---

## Backend API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{"status": "ok"}`) |
| `POST` | `/api/chat` | Streams `ChatEvent` JSON objects via SSE (`token`, `tool_start`, `tool_end`, `blocked`, `error`, `done`) |
| `POST` | `/api/plan` | Generates a structured `StudyPlan` (`topics`, `hours_per_topic`, `total_hours`, `tip`) |
| `DELETE` | `/api/chat/{thread_id}` | Clears in-memory conversation state for a thread |

See [backend/README.md](backend/README.md) for `curl.exe` streaming test commands.

---

## Verification & Testing

### Frontend Build & Type Check

```powershell
cd frontend
npx tsc --noEmit
npm run build
```

### Backend Automated Tests (No API Key Required)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest -v
```
