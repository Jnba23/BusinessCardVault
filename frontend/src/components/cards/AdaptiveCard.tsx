import { CreativeStudioCard } from "@/components/cards/CreativeStudioCard";
import { ExecutiveCard } from "@/components/cards/ExecutiveCard";
import { TechModernCard } from "@/components/cards/TechModernCard";
import { WarmLocalCard } from "@/components/cards/WarmLocalCard";
import type { Card } from "@/types/card";

interface AdaptiveCardProps {
  card: Card;
  similarityScore?: number;
  onSelect?: (card: Card) => void;
  tiltDirection?: "left" | "right";
}

function renderCardTemplate(card: Card) {
  switch (card.visual_profile.template) {
    case "executive":
      return <ExecutiveCard card={card} />;
    case "tech_modern":
      return <TechModernCard card={card} />;
    case "creative_studio":
      return <CreativeStudioCard card={card} />;
    case "warm_local":
      return <WarmLocalCard card={card} />;
  }
}

export function AdaptiveCard({
  card,
  similarityScore,
  onSelect,
  tiltDirection = "left",
}: AdaptiveCardProps) {
  const matchPercent =
    typeof similarityScore === "number"
      ? Math.max(0, Math.min(100, Math.round(similarityScore * 100)))
      : null;

  const hoverTiltClass =
    tiltDirection === "left"
      ? "hover:-translate-y-1.5 hover:-rotate-[0.6deg]"
      : "hover:-translate-y-1.5 hover:rotate-[0.6deg]";

  const content = (
    <div className="relative">
      {renderCardTemplate(card)}
      {matchPercent !== null ? (
        <span className="pointer-events-none absolute -right-2 -top-3 -rotate-2 rounded-full border-2 border-[#141413] bg-[#D9FF4B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#141413] shadow-[2px_2px_0_0_#141413]">
          {matchPercent}% match
        </span>
      ) : null}
    </div>
  );

  if (!onSelect) {
    return content;
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      aria-label={`Open details for ${card.full_name}, ${card.role} at ${card.company}`}
      className={`group block w-full cursor-pointer rounded-3xl text-left transition-all duration-300 ease-out ${hoverTiltClass} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413]`}
    >
      {content}
    </button>
  );
}
