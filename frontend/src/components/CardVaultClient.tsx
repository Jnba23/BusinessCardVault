"use client";

import { Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AddCardModal } from "@/components/AddCardModal";
import { CardDetailDrawer } from "@/components/CardDetailDrawer";
import { AdaptiveCard } from "@/components/cards/AdaptiveCard";
import { fetchCards, searchCards } from "@/lib/api";
import { TEMPLATE_META } from "@/lib/cardThemes";
import type { Card, CardSearchResult, TemplateEnum } from "@/types/card";

interface DisplayCardItem {
  card: Card;
  similarityScore?: number;
}

const EXAMPLE_QUERIES = [
  "fintech founder in Casablanca",
  "3D motion designer",
  "artisanal coffee roaster",
  "enterprise AI governance legal counsel",
];

const TEMPLATE_FILTERS: Array<{ value: "all" | TemplateEnum; label: string }> = [
  { value: "all", label: "All" },
  { value: "executive", label: TEMPLATE_META.executive.label },
  { value: "tech_modern", label: TEMPLATE_META.tech_modern.label },
  { value: "creative_studio", label: TEMPLATE_META.creative_studio.label },
  { value: "warm_local", label: TEMPLATE_META.warm_local.label },
];

export function CardVaultClient() {
  const [cards, setCards] = useState<Card[]>([]);
  const [searchResults, setSearchResults] = useState<CardSearchResult[] | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [templateFilter, setTemplateFilter] = useState<"all" | TemplateEnum>(
    "all",
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Initial vault fetch
  useEffect(() => {
    let active = true;
    fetchCards()
      .then((loadedCards) => {
        if (!active) return;
        setCards(loadedCards);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Could not load cards from the backend API.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounce live search query (~300ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Execute semantic + keyword search when debouncedQuery changes
  useEffect(() => {
    if (!debouncedQuery) {
      return;
    }

    let active = true;
    const runSearch = async () => {
      setIsSearching(true);
      try {
        const results = await searchCards(debouncedQuery);
        if (!active) return;
        setSearchResults(results);
        setErrorMessage(null);
      } catch (err: unknown) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Search failed.",
        );
      } finally {
        if (active) setIsSearching(false);
      }
    };

    void runSearch();
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const baseItems = useMemo<DisplayCardItem[]>(() => {
    if (debouncedQuery && searchResults !== null) {
      return searchResults.map((result) => ({
        card: result,
        similarityScore: result.similarity_score,
      }));
    }
    return cards.map((card) => ({ card }));
  }, [cards, debouncedQuery, searchResults]);

  const templateCounts = useMemo<Record<"all" | TemplateEnum, number>>(() => {
    const counts: Record<"all" | TemplateEnum, number> = {
      all: baseItems.length,
      executive: 0,
      tech_modern: 0,
      creative_studio: 0,
      warm_local: 0,
    };
    for (const item of baseItems) {
      counts[item.card.visual_profile.template] += 1;
    }
    return counts;
  }, [baseItems]);

  const displayedItems = useMemo<DisplayCardItem[]>(() => {
    if (templateFilter === "all") {
      return baseItems;
    }
    return baseItems.filter(
      (item) => item.card.visual_profile.template === templateFilter,
    );
  }, [baseItems, templateFilter]);

  const handleCardCreated = (created: Card) => {
    setCards((prev) => [created, ...prev]);
    setSearchQuery("");
    setDebouncedQuery("");
    setSearchResults(null);
    setTemplateFilter("all");
    setSelectedCard(created);
  };

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-20 px-4 pt-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-2xl border-2 border-[#141413] bg-white/95 px-4 py-3 shadow-[4px_4px_0_0_#141413] backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-3">
            {/* Playful stacked mini-card emblem */}
            <div aria-hidden="true" className="relative flex h-9 w-10 items-center justify-center">
              <span className="absolute left-0.5 top-1 h-7 w-7 -rotate-6 rounded-lg border-2 border-[#141413] bg-[#FF7A59]" />
              <span className="absolute right-0.5 top-0.5 h-7 w-7 rotate-6 rounded-lg border-2 border-[#141413] bg-[#D9FF4B]" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#141413]">
                cardvault
              </span>
              <span className="hidden rounded-full border border-[#141413]/20 bg-[#F4F1EA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-stone-700 sm:inline-block">
                {String(cards.length).padStart(2, "0")} in deck
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#141413] bg-[#D9FF4B] px-4 py-2 text-sm font-bold text-[#141413] shadow-[3px_3px_0_0_#141413] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#141413] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            Drop a card
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <section className="space-y-5">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141413] sm:text-4xl">
              Your people,{" "}
              <span className="relative inline-block">
                <span className="relative z-10">with their actual vibe.</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-0 right-0 -z-0 h-3 -rotate-[0.6deg] rounded-xs bg-[#D9FF4B]"
                />
              </span>
            </h1>
            <p className="mt-2 text-sm font-medium text-stone-600 sm:text-base">
              Paste any messy intro or snap a physical card — find anyone later by what they do, where you met, or how they work.
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#141413]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setSearchQuery(nextValue);
                  if (!nextValue.trim()) {
                    setDebouncedQuery("");
                    setSearchResults(null);
                  }
                }}
                aria-label="Search cards semantically"
                placeholder='Search by vibe or detail — e.g. "fintech founder in Casablanca" or "3D motion designer"'
                className="w-full rounded-2xl border-2 border-[#141413] bg-white py-3.5 pl-12 pr-28 text-sm font-medium text-[#141413] shadow-[4px_4px_0_0_#141413] transition-shadow placeholder:text-stone-400 focus:shadow-[2px_2px_0_0_#141413] focus:outline-none sm:text-base"
              />
              <div className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center gap-2">
                {isSearching ? (
                  <span className="rounded-full border border-[#141413] bg-[#D9FF4B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#141413]">
                    digging...
                  </span>
                ) : null}
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setDebouncedQuery("");
                      setSearchResults(null);
                    }}
                    aria-label="Clear search query"
                    className="cursor-pointer rounded-lg border border-stone-300 bg-stone-100 p-1.5 text-stone-700 transition-colors hover:border-[#141413] hover:bg-white hover:text-[#141413]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Try:
                </span>
                {EXAMPLE_QUERIES.map((example) => {
                  const isActive = searchQuery.trim() === example;
                  return (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setSearchQuery(example)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                        isActive
                          ? "border-[#141413] bg-[#141413] text-white"
                          : "border-stone-300 bg-white/85 text-stone-700 hover:-translate-y-0.5 hover:border-[#141413] hover:bg-white hover:text-[#141413]"
                      }`}
                    >
                      {example}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Filter by card style"
                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-300 bg-white/80 p-1"
              >
                {TEMPLATE_FILTERS.map((filter) => {
                  const active = templateFilter === filter.value;
                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setTemplateFilter(filter.value)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                        active
                          ? "bg-[#141413] text-white shadow-xs"
                          : "text-stone-600 hover:bg-stone-100 hover:text-[#141413]"
                      }`}
                    >
                      <span>{filter.label}</span>
                      <span
                        className={`font-mono text-[10px] ${
                          active ? "text-[#D9FF4B]" : "text-stone-400"
                        }`}
                      >
                        {templateCounts[filter.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-2xl border-2 border-rose-700 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900 shadow-[3px_3px_0_0_#be123c]"
          >
            {errorMessage}
          </div>
        ) : null}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="aspect-[1.75/1] min-h-[210px] animate-pulse rounded-2xl border-2 border-stone-300/70 bg-white/60"
              />
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-400 bg-white/75 px-6 py-16 text-center">
            <div
              aria-hidden="true"
              className="mb-4 flex h-12 w-12 -rotate-6 items-center justify-center rounded-2xl border-2 border-[#141413] bg-[#D9FF4B] font-display text-lg font-extrabold shadow-[3px_3px_0_0_#141413]"
            >
              ?
            </div>
            <h2 className="font-display text-xl font-bold text-[#141413]">
              Nothing in this slice yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-stone-600">
              {debouncedQuery || templateFilter !== "all"
                ? "Try clearing your search or switching back to All styles."
                : "Your deck is empty. Drop a signature, bio, or card photo to mint your first card."}
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#141413] bg-[#D9FF4B] px-4 py-2.5 text-sm font-bold text-[#141413] shadow-[3px_3px_0_0_#141413] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#141413]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              Drop your first card
            </button>
          </div>
        ) : (
          <section aria-label="Business card gallery">
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
              {displayedItems.map(({ card, similarityScore }, index) => (
                <AdaptiveCard
                  key={card.id}
                  card={card}
                  similarityScore={similarityScore}
                  tiltDirection={index % 2 === 0 ? "left" : "right"}
                  onSelect={setSelectedCard}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <AddCardModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCardCreated={handleCardCreated}
      />

      <CardDetailDrawer
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
      />
    </div>
  );
}
