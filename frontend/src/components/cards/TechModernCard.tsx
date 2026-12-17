import { Terminal } from "lucide-react";

import { ACCENT_THEMES } from "@/lib/cardThemes";
import type { Card } from "@/types/card";

interface TemplateCardProps {
  card: Card;
}

export function TechModernCard({ card }: TemplateCardProps) {
  const theme = ACCENT_THEMES[card.visual_profile.accent_token];
  const visibleTags = card.tags.slice(0, 3);

  return (
    <article
      className={`card-sheen bg-tech-grid relative flex aspect-[1.75/1] min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-2xl border ${theme.darkSurfaceBorder} bg-[#0D1117] p-5 text-left text-slate-100 shadow-[0_12px_28px_-10px_rgba(13,17,23,0.55)]`}
    >
      {/* Ambient top edge sheen */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${theme.darkGlow} to-transparent`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${theme.dot} shadow-[0_0_8px_currentColor]`}
            />
            <span
              className={`truncate font-mono text-[11px] font-semibold uppercase tracking-wider ${theme.darkHighlight}`}
            >
              {card.company || "Tech Venture"}
            </span>
          </div>
          <h3 className="mt-1.5 truncate font-display text-xl font-bold tracking-tight text-white">
            {card.full_name}
          </h3>
          {card.role ? (
            <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
              {card.role}
            </p>
          ) : null}
        </div>

        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 ${theme.darkTagBg} ${theme.darkTagText}`}
        >
          <Terminal className="h-4 w-4" />
        </span>
      </div>

      <p className="relative line-clamp-2 text-xs leading-relaxed text-slate-300">
        {card.visual_profile.tagline}
      </p>

      <footer className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className={`rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[10px] font-medium ${theme.darkTagBg} ${theme.darkTagText}`}
            >
              {tag}
            </span>
          ))}
        </div>
        {card.location ? (
          <span className="truncate font-mono text-[10px] text-slate-500">
            {`// ${card.location}`}
          </span>
        ) : null}
      </footer>
    </article>
  );
}
