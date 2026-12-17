from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from typing import Any, Optional
import uuid

from httpx import ASGITransport, AsyncClient
import pytest

from app.database import get_db
from app.main import app
from app.models import Card
from app.schemas import AccentEnum, ExtractedCardData, TemplateEnum, VisualProfile
from app.services.gemini import get_gemini_service


def _unit_vec(index: int) -> list[float]:
    vec = [0.0] * 1536
    vec[index] = 1.0
    return vec


class FakeScalarResult:
    def __init__(self, items: list[Card]) -> None:
        self._items = items

    def all(self) -> list[Card]:
        return self._items

    def first(self) -> Optional[Card]:
        return self._items[0] if self._items else None


class FakeExecuteResult:
    def __init__(self, items: list[Any], scalar_mode: bool = False) -> None:
        self._items = items
        self._scalar_mode = scalar_mode

    def scalars(self) -> FakeScalarResult:
        return FakeScalarResult(self._items)

    def all(self) -> list[Any]:
        return self._items

    def scalar_one_or_none(self) -> Optional[Card]:
        return self._items[0] if self._items else None


class InMemoryAsyncSession:
    """Minimal async session double supporting Card CRUD and search queries in tests."""

    def __init__(self, initial_cards: Optional[list[Card]] = None) -> None:
        self.cards: list[Card] = list(initial_cards or [])

    def add(self, obj: Card) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if getattr(obj, "created_at", None) is None:
            now = datetime.now(timezone.utc)
            obj.created_at = now
            obj.updated_at = now
        self.cards.append(obj)

    async def commit(self) -> None:
        return None

    async def refresh(self, obj: Card) -> None:
        if getattr(obj, "created_at", None) is None:
            now = datetime.now(timezone.utc)
            obj.created_at = now
            obj.updated_at = now

    async def execute(self, stmt: Any) -> FakeExecuteResult:
        sql_text = str(stmt)
        params = stmt.compile().params

        # Download vCard lookup by primary key
        if "WHERE cards.id =" in sql_text:
            target_id = next(iter(params.values()), None)
            matched = [c for c in self.cards if c.id == target_id]
            return FakeExecuteResult(matched)

        # Keyword fallback ILIKE search
        if "ILIKE" in sql_text:
            raw_pattern = next(
                (v for v in params.values() if isinstance(v, str) and "%" in v),
                "%%",
            )
            needle = raw_pattern.strip("%").lower()
            rows = []
            for c in self.cards:
                if needle in c.full_name.lower() or needle in c.company.lower():
                    rows.append((c, 0.45))
            return FakeExecuteResult(rows)

        # Vector cosine_distance search
        if "<=>" in sql_text:
            query_vec = next(
                (v for v in params.values() if isinstance(v, list)),
                [0.0] * 1536,
            )
            scored_rows: list[tuple[Card, float]] = []
            for c in self.cards:
                dot = sum(a * b for a, b in zip(c.embedding, query_vec))
                distance = max(0.0, 1.0 - dot)
                scored_rows.append((c, distance))
            scored_rows.sort(key=lambda item: item[1])
            return FakeExecuteResult(scored_rows)

        # Default list ordered by created_at DESC
        ordered = sorted(self.cards, key=lambda c: c.created_at, reverse=True)
        return FakeExecuteResult(ordered)


class FakeGeminiService:
    """Deterministic test double for GeminiService."""

    def __init__(self) -> None:
        self.last_image_bytes: Optional[bytes] = None
        self.last_image_mime: Optional[str] = None

    async def extract_card(
        self,
        raw_text: Optional[str] = None,
        image_bytes: Optional[bytes] = None,
        image_mime_type: Optional[str] = None,
    ) -> ExtractedCardData:
        self.last_image_bytes = image_bytes
        self.last_image_mime = image_mime_type
        if image_bytes is not None and not raw_text:
            return ExtractedCardData(
                full_name="Sora Takahashi",
                role="3D Motion Designer",
                company="Studio Koma",
                email="sora@studiokoma.jp",
                phone="+81 3 5555 0192",
                website="https://studiokoma.jp",
                location="Tokyo, Japan",
                tags=["3D Motion", "Kinetic Typography", "Creative Direction"],
                semantic_summary=(
                    "Sora Takahashi is a 3D motion designer and creative director at Studio Koma in Tokyo. "
                    "She crafts kinetic typography and 3D visual systems for design-forward agencies."
                ),
                visual_profile=VisualProfile(
                    template=TemplateEnum.creative_studio,
                    accent_token=AccentEnum.rose,
                    tagline="Kinetic 3D systems for bold brands",
                ),
            )
        return ExtractedCardData(
            full_name="Tariq Al-Mansoor",
            role="Co-Founder & CTO",
            company="Kinetix Pay",
            email="tariq@kinetixpay.io",
            phone="+212 6 00 11 22 33",
            website="https://kinetixpay.io",
            location="Casablanca, Morocco",
            tags=["Fintech", "AI Payments", "SaaS", "Casablanca"],
            semantic_summary=(
                "Tariq Al-Mansoor is the Co-Founder and CTO of Kinetix Pay in Casablanca, Morocco. "
                "He builds AI-powered real-time B2B payment rails and treasury SaaS for MENA startups."
            ),
            visual_profile=VisualProfile(
                template=TemplateEnum.tech_modern,
                accent_token=AccentEnum.emerald,
                tagline="Real-time AI payment rails for MENA",
            ),
        )

    async def embed_text(
        self,
        text: str,
        task_type: str = "RETRIEVAL_DOCUMENT",
    ) -> list[float]:
        lowered = text.lower()
        if "motion" in lowered or "studio koma" in lowered or "sora" in lowered:
            return _unit_vec(1)
        if "casablanca" in lowered or "fintech" in lowered or "tariq" in lowered:
            return _unit_vec(0)
        return _unit_vec(2)


@pytest.fixture
def seed_cards() -> list[Card]:
    now = datetime.now(timezone.utc)
    return [
        Card(
            id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
            full_name="Tariq Al-Mansoor",
            role="Co-Founder & CTO",
            company="Kinetix Pay",
            email="tariq@kinetixpay.io",
            phone="+212 6 00 11 22 33",
            website="https://kinetixpay.io",
            location="Casablanca, Morocco",
            tags=["Fintech", "AI Payments", "SaaS"],
            semantic_summary="Fintech founder building real-time payment rails in Casablanca.",
            raw_input="Tariq Al-Mansoor | Kinetix Pay",
            template="tech_modern",
            accent_token="emerald",
            tagline="Real-time AI payment rails for MENA",
            embedding=_unit_vec(0),
            created_at=now,
            updated_at=now,
        ),
        Card(
            id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
            full_name="Nadia Benali",
            role="Managing Partner",
            company="Atlas Meridian Capital",
            email="nadia@atlasmeridian.com",
            phone="+44 20 7946 0921",
            website="https://atlasmeridian.com",
            location="Casablanca & London",
            tags=["Private Equity", "M&A", "Finance"],
            semantic_summary="Managing Partner leading cross-border M&A and institutional capital.",
            raw_input="Nadia Benali | Atlas Meridian Capital",
            template="executive",
            accent_token="slate",
            tagline="Institutional capital across EMEA corridors",
            embedding=_unit_vec(2),
            created_at=now,
            updated_at=now,
        ),
    ]


@pytest.fixture
async def api_client(
    seed_cards: list[Card],
) -> AsyncGenerator[tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService], None]:
    fake_db = InMemoryAsyncSession(seed_cards)
    fake_gemini = FakeGeminiService()

    async def _override_db() -> AsyncGenerator[Any, None]:
        yield fake_db

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_gemini_service] = lambda: fake_gemini

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        yield client, fake_db, fake_gemini

    app.dependency_overrides.clear()
