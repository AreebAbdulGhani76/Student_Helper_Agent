# Student Helper Agent — FastAPI Backend

FastAPI + Server-Sent Events (SSE) wrapper around the LangChain v1 Student Helper Agent (`main.py`, `tools.py`, `guardrails.py`, `planner.py`).

## Setup & Run (Windows PowerShell)

```powershell
cd backend

# 1. Create and activate a virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables (copy .env.example if needed)
# Copy-Item .env.example .env

# 4. Start the FastAPI server
uvicorn server:app --reload --port 8000
```

- Swagger UI: [http://localhost:8000/docs](http://localhost:8000/docs)
- Health check: [http://localhost:8000/api/health](http://localhost:8000/api/health)

## Connect the Next.js Frontend

In the project root (`.env.local`):

```env
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Manual Testing with `curl.exe` (Windows PowerShell)

Health check:
```powershell
curl.exe http://localhost:8000/api/health
```

Stream `/api/chat` (tool call + tokens):
```powershell
curl.exe -N -X POST http://localhost:8000/api/chat -H "Content-Type: application/json" -d "{\"message\":\"When is the LangChain class?\",\"thread_id\":\"t1\"}"
```

Test guardrail (off-topic question):
```powershell
curl.exe -N -X POST http://localhost:8000/api/chat -H "Content-Type: application/json" -d "{\"message\":\"Who won the cricket match yesterday?\",\"thread_id\":\"t1\"}"
```

Generate a study plan:
```powershell
curl.exe -X POST http://localhost:8000/api/plan -H "Content-Type: application/json" -d "{\"request\":\"Plan LangChain basics, 1.5 hours per topic\"}"
```

Clear thread memory:
```powershell
curl.exe -X DELETE http://localhost:8000/api/chat/t1
```

## Running Automated Tests

```powershell
cd backend
pytest -v
```
