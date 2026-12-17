import type { Card, CardIngestPayload, CardSearchResult } from "@/types/card";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:8000";

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string" && body.detail.trim()) {
      return body.detail;
    }
  } catch {
    // Fallback to HTTP status text when body is not JSON.
  }
  return `Request failed with status ${response.status}`;
}

export async function fetchCards(): Promise<Card[]> {
  const response = await fetch(`${API_BASE_URL}/api/cards`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return (await response.json()) as Card[];
}

export async function searchCards(query: string): Promise<CardSearchResult[]> {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(
    `${API_BASE_URL}/api/cards/search?${params.toString()}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return (await response.json()) as CardSearchResult[];
}

export async function ingestCard(payload: CardIngestPayload): Promise<Card> {
  const response = await fetch(`${API_BASE_URL}/api/cards/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return (await response.json()) as Card;
}

export function getVcardUrl(cardId: string): string {
  return `${API_BASE_URL}/api/cards/${encodeURIComponent(cardId)}/vcard`;
}
