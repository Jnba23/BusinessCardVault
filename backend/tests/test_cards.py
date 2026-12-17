import base64
from datetime import datetime, timezone
import uuid

from httpx import AsyncClient
from pydantic import ValidationError
import pytest

from app.models import Card
from app.schemas import CardIngestRequest, ExtractedCardData
from app.services.vcard import generate_vcard, make_vcard_filename
from tests.conftest import FakeGeminiService, InMemoryAsyncSession


def test_ingest_request_requires_text_or_image() -> None:
    with pytest.raises(ValidationError):
        CardIngestRequest(raw_text="   ", image_base64=None)

    valid_text = CardIngestRequest(raw_text="Jane Doe, CEO at Acme")
    assert valid_text.raw_text == "Jane Doe, CEO at Acme"

    valid_img = CardIngestRequest(image_base64="data:image/png;base64,iVBORw0KGgo=")
    assert valid_img.image_base64 is not None


def test_extracted_schema_rejects_invalid_theme_enum() -> None:
    with pytest.raises(ValidationError):
        ExtractedCardData.model_validate(
            {
                "full_name": "Test User",
                "role": "Designer",
                "company": "Test Co",
                "tags": ["Design"],
                "semantic_summary": "A test designer.",
                "visual_profile": {
                    "template": "neon_cyberpunk",
                    "accent_token": "indigo",
                    "tagline": "Test tagline",
                },
            }
        )


def test_generate_vcard_formatting_and_escaping() -> None:
    now = datetime.now(timezone.utc)
    card = Card(
        id=uuid.uuid4(),
        full_name="Marco Rossi",
        role="Founder; Head Roaster",
        company="Casa Sol, Roasters",
        email="marco@casasol.pt",
        phone="+351 21 000 1122",
        website="https://casasol.pt",
        location="Lisbon, Portugal",
        tags=["Coffee", "Hospitality"],
        semantic_summary="Small-batch organic coffee roaster in Lisbon.",
        raw_input=None,
        template="warm_local",
        accent_token="amber",
        tagline="Organic Lisbon coffee roastery",
        embedding=[0.0] * 1536,
        created_at=now,
        updated_at=now,
    )
    vcf = generate_vcard(card)
    assert "BEGIN:VCARD\r\nVERSION:3.0\r\n" in vcf
    assert "FN:Marco Rossi\r\n" in vcf
    assert "N:Rossi;Marco;;;\r\n" in vcf
    assert r"ORG:Casa Sol\, Roasters" in vcf
    assert r"TITLE:Founder\; Head Roaster" in vcf
    assert "EMAIL;TYPE=INTERNET,WORK:marco@casasol.pt\r\n" in vcf
    assert "END:VCARD\r\n" in vcf
    assert make_vcard_filename("Elena Vance, JD") == "elena-vance-jd.vcf"


async def test_health_endpoint(
    api_client: tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService],
) -> None:
    client, _, _ = api_client
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_ingest_text_card(
    api_client: tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService],
) -> None:
    client, fake_db, _ = api_client
    initial_count = len(fake_db.cards)

    resp = await client.post(
        "/api/cards/ingest",
        json={"raw_text": "Tariq Al-Mansoor, Co-Founder & CTO at Kinetix Pay, Casablanca"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["full_name"] == "Tariq Al-Mansoor"
    assert data["visual_profile"]["template"] == "tech_modern"
    assert data["visual_profile"]["accent_token"] == "emerald"
    assert len(fake_db.cards) == initial_count + 1


async def test_ingest_image_card_and_reject_invalid_base64(
    api_client: tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService],
) -> None:
    client, _, fake_gemini = api_client
    raw_png = b"\x89PNG\r\n\x1a\nfake-card-image"
    b64_uri = "data:image/png;base64," + base64.b64encode(raw_png).decode("ascii")

    resp = await client.post(
        "/api/cards/ingest",
        json={"image_base64": b64_uri},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["full_name"] == "Sora Takahashi"
    assert data["visual_profile"]["template"] == "creative_studio"
    assert fake_gemini.last_image_bytes == raw_png
    assert fake_gemini.last_image_mime == "image/png"

    bad_resp = await client.post(
        "/api/cards/ingest",
        json={"image_base64": "not-valid-base64!!!"},
    )
    assert bad_resp.status_code == 400


async def test_list_and_search_cards(
    api_client: tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService],
) -> None:
    client, _, _ = api_client

    list_resp = await client.get("/api/cards")
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 2

    empty_search = await client.get("/api/cards/search?q=")
    assert empty_search.status_code == 200
    assert len(empty_search.json()) == 2
    assert empty_search.json()[0]["similarity_score"] == 1.0

    semantic_resp = await client.get("/api/cards/search?q=fintech%20founder%20Casablanca")
    assert semantic_resp.status_code == 200
    results = semantic_resp.json()
    assert results[0]["full_name"] == "Tariq Al-Mansoor"
    assert results[0]["similarity_score"] > results[1]["similarity_score"]

    # Exact company match gets boosted to top
    company_resp = await client.get("/api/cards/search?q=Atlas%20Meridian%20Capital")
    assert company_resp.status_code == 200
    assert company_resp.json()[0]["full_name"] == "Nadia Benali"


async def test_download_vcard_and_404(
    api_client: tuple[AsyncClient, InMemoryAsyncSession, FakeGeminiService],
) -> None:
    client, _, _ = api_client

    ok_resp = await client.get("/api/cards/11111111-1111-1111-1111-111111111111/vcard")
    assert ok_resp.status_code == 200
    assert "text/vcard" in ok_resp.headers["content-type"]
    assert 'filename="tariq-al-mansoor.vcf"' in ok_resp.headers["content-disposition"]
    assert "FN:Tariq Al-Mansoor" in ok_resp.text

    missing_resp = await client.get("/api/cards/99999999-9999-9999-9999-999999999999/vcard")
    assert missing_resp.status_code == 404
