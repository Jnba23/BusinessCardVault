from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models import Card


class TemplateEnum(str, Enum):
    """Allowed adaptive card template presets defined in DESIGN.md."""

    executive = "executive"
    tech_modern = "tech_modern"
    creative_studio = "creative_studio"
    warm_local = "warm_local"


class AccentEnum(str, Enum):
    """Allowed accent color tokens defined in DESIGN.md."""

    slate = "slate"
    emerald = "emerald"
    indigo = "indigo"
    amber = "amber"
    rose = "rose"
    teal = "teal"


class VisualProfile(BaseModel):
    """Constrained visual classification returned by the LLM."""

    template: TemplateEnum
    accent_token: AccentEnum
    tagline: str = Field(..., min_length=1, max_length=255)


class ExtractedCardData(BaseModel):
    """Structured extraction schema passed directly to Gemini response_schema."""

    full_name: str = Field(..., min_length=1, max_length=255)
    role: str = Field(default="", max_length=255)
    company: str = Field(default="", max_length=255)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=100)
    website: Optional[str] = Field(default=None, max_length=500)
    location: Optional[str] = Field(default=None, max_length=255)
    tags: list[str] = Field(default_factory=list, max_length=5)
    semantic_summary: str = Field(..., min_length=1)
    visual_profile: VisualProfile


class CardIngestRequest(BaseModel):
    """Request payload for POST /api/cards/ingest."""

    raw_text: Optional[str] = None
    image_base64: Optional[str] = None
    image_mime_type: Optional[str] = None

    @model_validator(mode="after")
    def validate_at_least_one_input(self) -> "CardIngestRequest":
        has_text = bool(self.raw_text and self.raw_text.strip())
        has_image = bool(self.image_base64 and self.image_base64.strip())
        if not has_text and not has_image:
            raise ValueError("Either raw_text or image_base64 must be provided.")
        return self


class CardResponse(BaseModel):
    """Serialized card returned by the API."""

    id: UUID
    full_name: str
    role: str
    company: str
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None
    tags: list[str]
    semantic_summary: str
    raw_input: Optional[str] = None
    visual_profile: VisualProfile
    created_at: datetime

    @classmethod
    def from_card(cls, card: Card) -> "CardResponse":
        """Build a CardResponse from a SQLAlchemy Card ORM instance."""
        return cls(
            id=card.id,
            full_name=card.full_name,
            role=card.role,
            company=card.company,
            email=card.email,
            phone=card.phone,
            website=card.website,
            location=card.location,
            tags=list(card.tags),
            semantic_summary=card.semantic_summary,
            raw_input=card.raw_input,
            visual_profile=VisualProfile(
                template=TemplateEnum(card.template),
                accent_token=AccentEnum(card.accent_token),
                tagline=card.tagline or card.role or card.company,
            ),
            created_at=card.created_at,
        )


class CardSearchResult(CardResponse):
    """CardResponse enriched with hybrid semantic + keyword similarity score."""

    similarity_score: float

    @classmethod
    def from_card_with_score(cls, card: Card, score: float) -> "CardSearchResult":
        """Build a CardSearchResult from a Card ORM instance and similarity score."""
        base = CardResponse.from_card(card)
        return cls(
            **base.model_dump(),
            similarity_score=round(score, 4),
        )
