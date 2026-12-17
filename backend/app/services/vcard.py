import re

from app.models import Card


def _escape_vcard_value(value: str) -> str:
    """Escape special characters according to RFC 2426 / vCard 3.0."""
    return (
        value.replace("\\", "\\\\")
        .replace("\r\n", "\\n")
        .replace("\n", "\\n")
        .replace(";", "\\;")
        .replace(",", "\\,")
    )


def _split_name_parts(full_name: str) -> tuple[str, str]:
    """Split full_name into (family_name, given_name) for the N property."""
    parts = [part for part in full_name.strip().split() if part]
    if not parts:
        return ("", "")
    if len(parts) == 1:
        return ("", parts[0])
    return (parts[-1], " ".join(parts[:-1]))


def make_vcard_filename(full_name: str) -> str:
    """Generate a safe ASCII .vcf filename from a contact's full name."""
    slug = re.sub(r"[^a-z0-9]+", "-", full_name.lower()).strip("-")
    return f"{slug or 'contact'}.vcf"


def generate_vcard(card: Card) -> str:
    """Serialize a Card ORM record into an RFC-compliant vCard 3.0 payload."""
    family_name, given_name = _split_name_parts(card.full_name)
    lines: list[str] = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        f"FN:{_escape_vcard_value(card.full_name)}",
        f"N:{_escape_vcard_value(family_name)};{_escape_vcard_value(given_name)};;;",
    ]

    if card.company:
        lines.append(f"ORG:{_escape_vcard_value(card.company)}")
    if card.role:
        lines.append(f"TITLE:{_escape_vcard_value(card.role)}")
    if card.email:
        lines.append(f"EMAIL;TYPE=INTERNET,WORK:{card.email.strip()}")
    if card.phone:
        lines.append(f"TEL;TYPE=WORK,VOICE:{card.phone.strip()}")
    if card.website:
        lines.append(f"URL:{card.website.strip()}")
    if card.location:
        lines.append(f"ADR;TYPE=WORK:;;{_escape_vcard_value(card.location)};;;;")

    note_parts: list[str] = []
    if card.tagline:
        note_parts.append(card.tagline)
    if card.semantic_summary:
        note_parts.append(card.semantic_summary)
    if card.tags:
        note_parts.append(f"Tags: {', '.join(card.tags)}")
    if note_parts:
        lines.append(f"NOTE:{_escape_vcard_value(' | '.join(note_parts))}")

    lines.append("END:VCARD")
    return "\r\n".join(lines) + "\r\n"
