import { MapPin } from "lucide-react";

import { ACCENT_THEMES } from "@/lib/cardThemes";
import type { Card } from "@/types/card";

interface TemplateCardProps {
  card: Card;
}

export function WarmLocalCard({ card }: TemplateCardProps) {
  const theme = ACCENT_THEMES[card.visual_profile.accent_token];
  const visibleTags = card.tags.slice(0, 3);

  return (
    <article
      className={`card-sheen bg-warm-dots relative flex aspect-[1.75/1] min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-[28px] border-2 ${theme.warmBorder} ${theme.warmSurface} p-5 text-left text-[#141413] shadow-[0_8px_20px_-10px_rgba(120,80,30,0.28)]`}
    >
      {/* Soft organic corner tint */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full ${theme.warmBlob} blur-xl`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold tracking-wide text-stone-600">
            {card.company || "Local Craft"}
          </p>
          <h3 className="mt-0.5 truncate font-warm text-2xl font-bold tracking-tight text-[#141413]">
            {card.full_name}
          </h3>
          {card.role ? (
            <p className="mt-0.5 truncate text-xs font-medium text-stone-600">
              {card.role}
            </p>
          ) : null}
        </div>

        {card.location ? (
          <span
            className={`inline-flex max-w-[44%] shrink-0 items-center gap-1 rounded-full border border-dashed border-current/25 px-2.5 py-1 text-[10px] font-bold ${theme.warmBadgeBg} ${theme.warmBadgeText}`}
          >
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{card.location}</span>
          </span>
        ) : null}
      </div>

      <p className="relative line-clamp-2 rounded-2xl border border-white/80 bg-white/75 px-3.5 py-2 text-xs font-medium leading-relaxed text-stone-700 backdrop-blur-xs">
        {card.visual_profile.tagline}
      </p>

      <footer className="relative flex flex-wrap items-center gap-1.5">
        {visibleTags.map((tag) => (
          <span
            key={tag}
            className={`rounded-full border ${theme.warmBorder} bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-stone-700`}
          >
            {tag}
          </span>
        ))}
      </footer>
    </article>
  );
}
