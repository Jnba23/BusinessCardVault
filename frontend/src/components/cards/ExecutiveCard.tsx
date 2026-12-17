import { ACCENT_THEMES } from "@/lib/cardThemes";
import type { Card } from "@/types/card";

interface TemplateCardProps {
  card: Card;
}

function getMonogram(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !p.endsWith("."));
  if (parts.length === 0) return "CV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ExecutiveCard({ card }: TemplateCardProps) {
  const theme = ACCENT_THEMES[card.visual_profile.accent_token];
  const visibleTags = card.tags.slice(0, 3);
  const monogram = getMonogram(card.full_name);

  return (
    <article className="card-sheen relative flex aspect-[1.75/1] min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-xl border border-stone-300/90 bg-[#FDFBF7] p-5 pl-6 text-left text-[#141413] shadow-[0_6px_18px_-8px_rgba(20,20,19,0.22)]">
      {/* Subtle letterpress inner border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-lg border border-stone-200/80"
      />
      {/* Crisp vertical accent edge */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-1.5 ${theme.solidBg}`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
            {card.company || "Independent Practice"}
          </p>
          <h3 className="mt-1 truncate font-serif text-2xl font-bold tracking-tight text-[#141413]">
            {card.full_name}
          </h3>
          {card.role ? (
            <p className="mt-0.5 truncate text-xs font-medium text-stone-600">
              {card.role}
            </p>
          ) : null}
        </div>

        <div
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${theme.border} ${theme.softBg} font-serif text-xs font-bold tracking-widest ${theme.softText}`}
        >
          {monogram}
        </div>
      </div>

      <div className="relative my-2 border-t border-stone-200/90 pt-2.5">
        <p className="line-clamp-2 font-serif text-sm italic leading-snug text-stone-700">
          &ldquo;{card.visual_profile.tagline}&rdquo;
        </p>
      </div>

      <footer className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className="rounded-sm border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-medium tracking-wide text-stone-600"
            >
              {tag}
            </span>
          ))}
        </div>
        {card.location ? (
          <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            {card.location}
          </span>
        ) : null}
      </footer>
    </article>
  );
}
