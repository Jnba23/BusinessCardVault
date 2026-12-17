# System Architecture

## Ingestion Pipeline (`POST /api/cards/ingest`)
1. **Input:** Raw text string or base64 image.
2. **Structured Extraction (LLM):** Single LLM call returning a validated Pydantic object:
   - `full_name`, `role`, `company`, `email`, `phone`, `website`, `location`
   - `tags`: list of 3–5 industry/skill keywords
   - `semantic_summary`: 2-sentence natural language summary combining role, industry, and context for embedding
   - `visual_profile`: `{ "template": TemplateEnum, "accent_token": AccentEnum, "tagline": str }`
3. **Embedding:** Generate a 1536-dim vector from `semantic_summary` + `full_name` + `company` + `tags`.
4. **Storage:** Insert row into PostgreSQL `cards` table (`embedding vector(1536)` indexed with `vector_cosine_ops`).

## Search Pipeline (`GET /api/cards/search?q=...`)
- If `q` is empty: return recent cards ordered by `created_at DESC`.
- If `q` is present: embed `q`, run `ORDER BY embedding <=> :query_vec LIMIT 20`, and boost exact matches on `full_name` or `company`.

## API Contracts
- `POST /api/cards/ingest` -> Returns created `CardResponse`
- `GET /api/cards` -> Returns `list[CardResponse]`
- `GET /api/cards/search?q=` -> Returns `list[CardSearchResult]` (includes similarity score)
- `GET /api/cards/{id}/vcard` -> Returns `text/vcard` download

