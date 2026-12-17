import base64
import binascii
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Card
from app.schemas import CardIngestRequest, CardResponse, CardSearchResult
from app.services.gemini import GeminiService, build_embedding_text, get_gemini_service
from app.services.vcard import generate_vcard, make_vcard_filename

router = APIRouter(prefix="/api/cards", tags=["cards"])

SUPPORTED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}


def decode_image_payload(
    image_base64: str,
    image_mime_type: Optional[str],
) -> tuple[bytes, str]:
    """Decode raw base64 or data-URI image payload into bytes and MIME type."""
    payload = image_base64.strip()
    detected_mime = image_mime_type.strip().lower() if image_mime_type else None

    if payload.startswith("data:"):
        header, separator, data_part = payload.partition(",")
        if not separator or ";base64" not in header.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image data URI format.",
            )
        uri_mime = header[5:].split(";", 1)[0].strip().lower()
        if not detected_mime and uri_mime:
            detected_mime = uri_mime
        payload = data_part.strip()

    mime = detected_mime or "image/jpeg"
    if mime not in SUPPORTED_IMAGE_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image MIME type '{mime}'. Supported: image/jpeg, image/png, image/webp.",
        )

    try:
        decoded = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64-encoded image payload.",
        ) from exc

    if not decoded:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image payload is empty.",
        )
    return decoded, mime


def _compute_hybrid_score(card: Card, cosine_distance: float, query: str) -> float:
    """Combine pgvector cosine similarity with exact/substring boosts on name and company."""
    base_similarity = max(0.0, 1.0 - cosine_distance)
    q_norm = query.strip().lower()
    if not q_norm:
        return min(1.0, base_similarity)

    fields = [card.full_name.strip().lower(), card.company.strip().lower()]
    boost = 0.0
    for field_val in fields:
        if not field_val:
            continue
        if field_val == q_norm:
            boost = max(boost, 0.30)
        elif q_norm in field_val:
            boost = max(boost, 0.18)

    return min(1.0, base_similarity + boost)


@router.post("/ingest", response_model=CardResponse, status_code=status.HTTP_201_CREATED)
async def ingest_card(
    payload: CardIngestRequest,
    db: AsyncSession = Depends(get_db),
    gemini: GeminiService = Depends(get_gemini_service),
) -> CardResponse:
    """Ingest raw contact text and/or a card photo, extract metadata, embed, and store."""
    image_bytes: Optional[bytes] = None
    image_mime: Optional[str] = None
    if payload.image_base64 and payload.image_base64.strip():
        image_bytes, image_mime = decode_image_payload(
            payload.image_base64,
            payload.image_mime_type,
        )

    raw_text = payload.raw_text.strip() if payload.raw_text and payload.raw_text.strip() else None

    extracted = await gemini.extract_card(
        raw_text=raw_text,
        image_bytes=image_bytes,
        image_mime_type=image_mime,
    )
    embedding = await gemini.embed_text(
        build_embedding_text(extracted),
        task_type="RETRIEVAL_DOCUMENT",
    )

    card = Card(
        full_name=extracted.full_name.strip(),
        role=extracted.role.strip(),
        company=extracted.company.strip(),
        email=extracted.email.strip() if extracted.email else None,
        phone=extracted.phone.strip() if extracted.phone else None,
        website=extracted.website.strip() if extracted.website else None,
        location=extracted.location.strip() if extracted.location else None,
        tags=extracted.tags,
        semantic_summary=extracted.semantic_summary.strip(),
        raw_input=raw_text if raw_text else "[Uploaded business card image]",
        template=extracted.visual_profile.template.value,
        accent_token=extracted.visual_profile.accent_token.value,
        tagline=extracted.visual_profile.tagline.strip(),
        embedding=embedding,
    )
    db.add(card)
    await db.commit()
    await db.refresh(card)
    return CardResponse.from_card(card)


@router.get("", response_model=list[CardResponse])
async def list_cards(
    db: AsyncSession = Depends(get_db),
) -> list[CardResponse]:
    """List all saved cards ordered newest first."""
    stmt = select(Card).order_by(Card.created_at.desc())
    result = await db.execute(stmt)
    cards = result.scalars().all()
    return [CardResponse.from_card(card) for card in cards]


@router.get("/search", response_model=list[CardSearchResult])
async def search_cards(
    q: str = "",
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    gemini: GeminiService = Depends(get_gemini_service),
) -> list[CardSearchResult]:
    """Search cards using pgvector cosine similarity plus exact name/company boosting."""
    query_text = q.strip()
    if not query_text:
        stmt = select(Card).order_by(Card.created_at.desc()).limit(limit)
        result = await db.execute(stmt)
        cards = result.scalars().all()
        return [CardSearchResult.from_card_with_score(card, 1.0) for card in cards]

    query_vec = await gemini.embed_text(query_text, task_type="RETRIEVAL_QUERY")
    distance_expr = Card.embedding.cosine_distance(query_vec).label("distance")

    vector_stmt = (
        select(Card, distance_expr)
        .order_by(distance_expr)
        .limit(max(limit, 20))
    )
    vector_rows = (await db.execute(vector_stmt)).all()

    candidates: dict[UUID, tuple[Card, float]] = {}
    for card, distance in vector_rows:
        candidates[card.id] = (card, float(distance))

    # Ensure exact/substring name or company matches are never missed outside the top vector slice
    like_pattern = f"%{query_text}%"
    keyword_stmt = select(Card, distance_expr).where(
        or_(
            Card.full_name.ilike(like_pattern),
            Card.company.ilike(like_pattern),
        )
    )
    keyword_rows = (await db.execute(keyword_stmt)).all()
    for card, distance in keyword_rows:
        if card.id not in candidates:
            candidates[card.id] = (card, float(distance))

    scored: list[tuple[float, Card]] = []
    for card, distance in candidates.values():
        score = _compute_hybrid_score(card, distance, query_text)
        scored.append((score, card))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [
        CardSearchResult.from_card_with_score(card, score)
        for score, card in scored[:limit]
    ]


@router.get("/{card_id}/vcard")
async def download_vcard(
    card_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Download an RFC-compliant .vcf vCard file for a specific card."""
    stmt = select(Card).where(Card.id == card_id)
    card = (await db.execute(stmt)).scalar_one_or_none()
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Card not found.",
        )

    vcard_body = generate_vcard(card)
    filename = make_vcard_filename(card.full_name)
    return Response(
        content=vcard_body,
        media_type="text/vcard; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )
