# Business Card Vault

A personal vault for capturing and organizing business cards. Add a card from text or a photo, then browse adaptive card designs, search contacts by meaning or keywords, and download contact details as a `.vcf` file.

## Features

- Extracts contact details, tags, and a visual profile from pasted text or card images using Google Gemini.
- Stores cards in PostgreSQL with `pgvector` embeddings for semantic search, combined with name and company matching.
- Displays cards in a responsive gallery with four visual styles and a contact detail view.
- Exports saved contacts as vCards.

This is currently a single-user local vault; authentication is not included.

## Requirements

- Python 3.10+
- Node.js and npm
- Docker with Docker Compose
- A Google Gemini API key

## Run locally

1. Start PostgreSQL with the `pgvector` extension from the repository root:

   ```bash
   docker compose up -d db
   ```

2. Create a `.env` file in the repository root (the backend reads this file):

   ```dotenv
   GEMINI_API_KEY=your_gemini_api_key
   DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5435/cards_db
   ```

   `GEMINI_MODEL` and `GEMINI_EMBEDDING_MODEL` can optionally override the defaults in `backend/app/config.py`. The root `.env` is ignored by Git.

3. Install backend dependencies and apply database migrations:

   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   alembic upgrade head
   ```

4. Start the API from `backend/`:

   ```bash
   uvicorn app.main:app --reload
   ```

   The API runs at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`.

5. In another terminal, install and start the frontend:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

   Open `http://localhost:3000`. The frontend defaults to the API at `http://localhost:8000`; set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if your API runs elsewhere.

## API overview

- `GET /health` — API health check
- `GET /api/cards` — list saved cards
- `POST /api/cards/ingest` — ingest text and/or a base64-encoded JPEG, PNG, or WebP image
- `GET /api/cards/search?q=...` — semantic and keyword search
- `GET /api/cards/{id}/vcard` — download a contact as a vCard

See [ARCHITECTURE.md](ARCHITECTURE.md) for API and storage details, and [PRD.md](PRD.md) for product scope.