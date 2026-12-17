# AGENTS.md

## Project Overview
AI-powered digital business card vault with semantic vector search (`pgvector`) and adaptive, profile-aware card visualizations.

## Tech Stack & Structure
- `frontend/`: Next.js (App Router), TypeScript, Tailwind CSS
- `backend/`: Python 3.11+, FastAPI, SQLAlchemy (async), Pydantic v2, `pgvector`
- `docker-compose.yml`: Local PostgreSQL 16 with `pgvector` extension enabled

## Commands
- Start DB: `docker compose up -d db`
- Backend dev: `cd backend && uvicorn app.main:app --reload --port 8000`
- Backend tests & types: `cd backend && pytest && mypy app`
- Frontend dev: `cd frontend && npm run dev`
- Frontend check: `cd frontend && npm run lint && npx tsc --noEmit`

## Engineering Rules
- **Strict Typing:** Use Pydantic v2 schemas for all FastAPI inputs/outputs and LLM structured outputs. Never use `any` in TypeScript.
- **No Raw Generated CSS:** Never store or render arbitrary LLM-generated CSS/HTML. LLMs must output a constrained `theme_preset` enum and color token key defined in `DESIGN.md`.
- **Database Migrations:** Use Alembic for all schema changes, including `CREATE EXTENSION IF NOT EXISTS vector;` and HNSW index creation.
- **Verification:** Run type-checks (`mypy` and `tsc`) after every feature before marking a task complete.
