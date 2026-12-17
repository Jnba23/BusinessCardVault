from functools import lru_cache
from typing import Optional

from google import genai
from google.genai import types

from app.config import settings
from app.schemas import ExtractedCardData

EXTRACTION_SYSTEM_INSTRUCTION = """You are an expert contact intelligence and visual classification engine for a Digital Business Card Vault.
Given raw contact text (email signature, LinkedIn bio, event notes) and/or an image of a physical business card:
1. Extract accurate contact details: full_name, role, company, email, phone, website, location. Use null for optional contact fields that are absent rather than inventing details.
2. Generate 3 to 5 concise industry, domain, or skill tags (short phrases, 1-3 words each).
3. Write semantic_summary: exactly 2 rich natural-language sentences combining their role, industry/domain, expertise, location, and context for semantic search.
4. Classify visual_profile:
   - template: choose strictly from:
     * "executive": law, finance, private equity, M&A, consulting, enterprise leadership, board counsel.
     * "tech_modern": software engineering, AI, fintech startups, SaaS, cybersecurity, product/cloud tech.
     * "creative_studio": designers, 3D/motion artists, creative directors, agencies, media, architecture, fashion.
     * "warm_local": hospitality, cafes/roasters, restaurants, retail, artisanal trades, wellness, local studios.
   - accent_token: choose strictly from: "slate", "emerald", "indigo", "amber", "rose", "teal" to complement the contact's industry vibe.
   - tagline: a crisp, memorable 4-to-8-word positioning line summarizing what they do or stand for.
"""


def build_embedding_text(extracted: ExtractedCardData) -> str:
    """Build the canonical text payload used to generate a card's vector embedding."""
    parts = [
        extracted.semantic_summary.strip(),
        f"Name: {extracted.full_name.strip()}",
    ]
    if extracted.role.strip():
        parts.append(f"Role: {extracted.role.strip()}")
    if extracted.company.strip():
        parts.append(f"Company: {extracted.company.strip()}")
    if extracted.location and extracted.location.strip():
        parts.append(f"Location: {extracted.location.strip()}")
    if extracted.tags:
        parts.append(f"Tags: {', '.join(extracted.tags)}")
    return "\n".join(parts)


def _normalize_tags(tags: list[str]) -> list[str]:
    """Strip, deduplicate (case-insensitively), and cap tags at 5 items."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw_tag in tags:
        tag = raw_tag.strip()
        lowered = tag.lower()
        if tag and lowered not in seen:
            seen.add(lowered)
            cleaned.append(tag[:100])
        if len(cleaned) >= 5:
            break
    return cleaned


class GeminiService:
    """Wrapper around the official google-genai SDK for extraction and embeddings."""

    def __init__(
        self,
        api_key: str,
        model: str = settings.gemini_model,
        embedding_model: str = settings.gemini_embedding_model,
    ) -> None:
        self._client = genai.Client(api_key=api_key)
        self._model = model
        self._embedding_model = embedding_model

    async def extract_card(
        self,
        raw_text: Optional[str] = None,
        image_bytes: Optional[bytes] = None,
        image_mime_type: Optional[str] = None,
    ) -> ExtractedCardData:
        """Extract structured contact data and visual classification via Gemini."""
        contents: list[str | types.Part] = []
        if image_bytes is not None:
            mime = image_mime_type or "image/jpeg"
            contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime))

        if raw_text and raw_text.strip():
            contents.append(f"Contact information / notes:\n{raw_text.strip()}")
        else:
            contents.append(
                "Extract all contact details from this business card image and classify its visual profile."
            )

        response = await self._client.aio.models.generate_content(
            model=self._model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=EXTRACTION_SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=ExtractedCardData,
                temperature=0.2,
            ),
        )

        if isinstance(response.parsed, ExtractedCardData):
            extracted = response.parsed
        elif response.text:
            extracted = ExtractedCardData.model_validate_json(response.text)
        else:
            raise ValueError("Gemini returned an empty response during card extraction.")

        extracted.tags = _normalize_tags(extracted.tags)
        return extracted

    async def embed_text(
        self,
        text: str,
        task_type: str = "RETRIEVAL_DOCUMENT",
    ) -> list[float]:
        """Generate a 1536-dimensional vector embedding using gemini-embedding-001."""
        response = await self._client.aio.models.embed_content(
            model=self._embedding_model,
            contents=text,
            config=types.EmbedContentConfig(
                output_dimensionality=1536,
                task_type=task_type,
            ),
        )
        embeddings = response.embeddings
        if not embeddings or embeddings[0].values is None:
            raise ValueError("Gemini returned no embedding values.")

        values = [float(v) for v in embeddings[0].values]
        if len(values) != 1536:
            raise ValueError(f"Expected 1536 embedding dimensions, got {len(values)}.")
        return values


@lru_cache(maxsize=1)
def get_gemini_service() -> GeminiService:
    """FastAPI dependency provider for a shared GeminiService instance."""
    return GeminiService(api_key=settings.gemini_api_key)
