"""Vercel entrypoint: Vercel runs files in api/ as serverless functions.

This file only re-exports the FastAPI app from server.py, so local
development (uvicorn server:app) keeps working exactly as before.
"""
import os
import sys

# Make backend/ importable (server.py, main.py, tools.py, ...)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import app  # noqa: E402,F401
