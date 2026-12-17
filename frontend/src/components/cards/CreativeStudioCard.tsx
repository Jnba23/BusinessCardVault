import { ArrowUpRight } from "lucide-react";

import { ACCENT_THEMES } from "@/lib/cardThemes";
import type { Card } from "@/types/card";

interface TemplateCardProps {
  card: Card;
}

export function CreativeStudioCard({ card }: TemplateCardProps) {
  const theme = ACCENT_THEMES[card.visual_profile.accent_token];
  const visibleTags = card.tags.slice(0, 3);

  return (
    <article className="card-sheen relative grid aspect-[1.75/1] min-h-[210px] w-full grid-cols-[1.95fr_1.05fr] overflow-hidden rounded-2xl border-2 border-[#141413] bg-white text-left text-[#141413] shadow-[4px_4px_0_0_#141413]">
      <div className="flex min-w-0 flex-col justify-between p-5">
        <div className="min-w-0">
          <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">
            {card.company || "Creative Studio"}
          </p>
          <h3 className="mt-1.5 line-clamp-2 font-display text-2xl font-extrabold leading-[1.02] tracking-tight text-[#141413]">
            {card.full_name}
          </h3>
          {card.role ? (
            <p className="mt-1.5 truncate text-xs font-semibold text-stone-600">
              {card.role}
            </p>
          ) : null}
        </div>

        <footer className="mt-3 flex flex-wrap gap-1.5">
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide ${theme.studioTagBg} ${theme.studioTagText}`}
            >
              {tag}
            </span>
          ))}
        </footer>
      </div>

      <div
        className={`flex flex-col justify-between border-l-2 border-[#141413] p-4 ${theme.studioDuotoneBg} ${theme.studioDuotoneText}`}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest opacity-75">
            STUDIO
          </span>
          <ArrowUpRight className="h-4 w-4 opacity-90" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="line-clamp-3 text-xs font-bold leading-snug">
            {card.visual_profile.tagline}
          </p>
          {card.location ? (
            <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-wider opacity-80">
              {card.location}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
