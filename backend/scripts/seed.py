import argparse
import asyncio
from dataclasses import dataclass

from sqlalchemy import delete, select

from app.config import settings
from app.database import AsyncSessionLocal
from app.models import Card
from app.routers.cards import _compute_hybrid_score
from app.schemas import TemplateEnum
from app.services.gemini import GeminiService, build_embedding_text


@dataclass(frozen=True)
class SeedSample:
    label: str
    raw_text: str


SEED_SAMPLES: list[SeedSample] = [
    SeedSample(
        label="Tech Modern / Fintech Founder",
        raw_text=(
            "Tariq Al-Mansoor — Co-Founder & CTO, Kinetix Pay\n"
            "Building real-time AI fintech payment rails, instant cross-border settlement, "
            "and B2B treasury SaaS for African and MENA startups.\n"
            "Location: Casablanca, Morocco\n"
            "Email: tariq@kinetixpay.io | Phone: +212 6 61 23 45 67 | Web: https://kinetixpay.io\n"
            "Met at Africa Tech Summit — scaling Rust/Python distributed payment infrastructure."
        ),
    ),
    SeedSample(
        label="Creative Studio / 3D Motion Designer",
        raw_text=(
            "Sora Takahashi — Creative Director & 3D Motion Designer\n"
            "Studio Koma (Tokyo & Berlin) | https://studiokoma.jp | sora@studiokoma.jp | +81 3 5555 0192\n"
            "Specializing in kinetic typography, Houdini and Cinema4D 3D motion systems, "
            "and expressive digital brand identities for design-forward agencies and cultural media."
        ),
    ),
    SeedSample(
        label="Executive / Private Equity Partner",
        raw_text=(
            "Nadia Benali — Managing Partner, Atlas Meridian Capital\n"
            "Cross-border M&A advisory, institutional private equity, and fintech growth investments "
            "across North Africa and Europe.\n"
            "Casablanca & London | nadia.benali@atlasmeridian.com | +44 20 7946 0921 | https://atlasmeridian.com"
        ),
    ),
    SeedSample(
        label="Warm Local / Specialty Coffee Roaster",
        raw_text=(
            "Marco Rossi — Founder & Head Roaster, Casa Sol Specialty Roasters\n"
            "Small-batch organic single-origin coffee roastery, neighborhood espresso bar, "
            "wholesale hospitality partner, and weekend community cupping sessions.\n"
            "Rua da Boavista 84, Lisbon, Portugal | marco@casasol.pt | +351 21 345 6789 | https://casasol.pt"
        ),
    ),
    SeedSample(
        label="Executive / AI & Privacy Legal Counsel",
        raw_text=(
            "Elena Vance, JD — Senior Partner, AI & Privacy Practice\n"
            "Vance & Sterling LLP | New York, NY\n"
            "Enterprise AI governance, EU AI Act & GDPR regulatory compliance, "
            "and Fortune 500 board counsel.\n"
            "evance@vancesterling.com | +1 212 555 0148 | https://vancesterling.com"
        ),
    ),
]


@dataclass(frozen=True)
class SearchAssertion:
    query: str
    expected_names: tuple[str, ...]


SEARCH_ASSERTIONS: list[SearchAssertion] = [
    SearchAssertion(
        query="fintech founder in Casablanca",
        expected_names=("Tariq Al-Mansoor", "Nadia Benali"),
    ),
    SearchAssertion(
        query="3D motion designer",
        expected_names=("Sora Takahashi",),
    ),
    SearchAssertion(
        query="artisanal neighborhood coffee roaster hospitality",
        expected_names=("Marco Rossi",),
    ),
    SearchAssertion(
        query="enterprise AI governance legal counsel",
        expected_names=("Elena Vance", "Elena Vance, JD"),
    ),
]


async def seed_database(reset: bool = False) -> None:
    """Seed 5 diverse sample cards via Gemini and verify semantic search."""
    gemini = GeminiService(api_key=settings.gemini_api_key)

    async with AsyncSessionLocal() as session:
        if reset:
            await session.execute(delete(Card))
            await session.commit()
            print("Cleared existing cards (--reset).")

        existing_raw_inputs = set(
            (await session.execute(select(Card.raw_input))).scalars().all()
        )

        for sample in SEED_SAMPLES:
            raw_clean = sample.raw_text.strip()
            if raw_clean in existing_raw_inputs:
                print(f"[SKIP] Already seeded: {sample.label}")
                continue

            print(f"[INGEST] Extracting & embedding: {sample.label}...")
            extracted = await gemini.extract_card(raw_text=raw_clean)
            embedding = await gemini.embed_text(
                build_embedding_text(extracted),
                task_type="RETRIEVAL_DOCUMENT",
            )

            existing_contact = (
                await session.execute(
                    select(Card).where(
                        Card.full_name == extracted.full_name.strip(),
                        Card.company == extracted.company.strip(),
                    )
                )
            ).scalar_one_or_none()

            if existing_contact is not None:
                print(
                    f"[SKIP] Contact already exists: {extracted.full_name} ({extracted.company})"
                )
                continue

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
                raw_input=raw_clean,
                template=extracted.visual_profile.template.value,
                accent_token=extracted.visual_profile.accent_token.value,
                tagline=extracted.visual_profile.tagline.strip(),
                embedding=embedding,
            )
            session.add(card)
            await session.commit()
            print(
                f"  -> Saved {card.full_name} | {card.company} "
                f"[template={card.template}, accent={card.accent_token}]"
            )

        all_cards = (
            await session.execute(select(Card).order_by(Card.created_at.asc()))
        ).scalars().all()

        print("\n=== Seeded Cards Summary ===")
        templates_present: set[str] = set()
        for card in all_cards:
            templates_present.add(card.template)
            print(
                f"- {card.full_name} ({card.role} @ {card.company}) | "
                f"template={card.template} | accent={card.accent_token} | "
                f"tagline=\"{card.tagline}\" | tags={card.tags}"
            )

        expected_templates = {t.value for t in TemplateEnum}
        missing_templates = expected_templates - templates_present
        if missing_templates:
            raise RuntimeError(
                f"Missing TemplateEnum presets after seeding: {sorted(missing_templates)}. "
                f"Found: {sorted(templates_present)}"
            )
        print(f"\nAll 4 TemplateEnum presets verified: {sorted(templates_present)}")

        print("\n=== Semantic Search Verification ===")
        for assertion in SEARCH_ASSERTIONS:
            query_vec = await gemini.embed_text(
                assertion.query,
                task_type="RETRIEVAL_QUERY",
            )
            distance_expr = Card.embedding.cosine_distance(query_vec).label("distance")
            rows = (
                await session.execute(
                    select(Card, distance_expr).order_by(distance_expr).limit(5)
                )
            ).all()

            ranked = sorted(
                (
                    (
                        _compute_hybrid_score(card, float(distance), assertion.query),
                        card,
                    )
                    for card, distance in rows
                ),
                key=lambda item: item[0],
                reverse=True,
            )

            print(f'\nQuery: "{assertion.query}"')
            for idx, (score, card) in enumerate(ranked[:3], start=1):
                print(
                    f"  {idx}. {card.full_name} ({card.company}) — score={score:.4f} [{card.template}]"
                )

            top_card_name = ranked[0][1].full_name
            if not any(exp.lower() in top_card_name.lower() for exp in assertion.expected_names):
                raise RuntimeError(
                    f'Semantic search mismatch for "{assertion.query}": '
                    f"expected one of {assertion.expected_names}, got {top_card_name}"
                )

        print("\nAll semantic search assertions passed!")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed sample digital business cards and verify pgvector semantic search."
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete existing cards before seeding.",
    )
    args = parser.parse_args()
    asyncio.run(seed_database(reset=args.reset))


if __name__ == "__main__":
    main()
