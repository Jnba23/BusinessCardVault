import type { AccentEnum, TemplateEnum } from "@/types/card";

export interface AccentThemeTokens {
  label: string;
  solidBg: string;
  solidText: string;
  softBg: string;
  softText: string;
  border: string;
  ring: string;
  dot: string;
  darkSurfaceBorder: string;
  darkTagBg: string;
  darkTagText: string;
  darkHighlight: string;
  darkGlow: string;
  warmSurface: string;
  warmBorder: string;
  warmBadgeBg: string;
  warmBadgeText: string;
  warmBlob: string;
  studioDuotoneBg: string;
  studioDuotoneText: string;
  studioTagBg: string;
  studioTagText: string;
}

/**
 * Strictly curated Tailwind class tokens mapped to AccentEnum.
 * Every value is a complete static literal so Tailwind CSS generates all styles safely.
 */
export const ACCENT_THEMES: Record<AccentEnum, AccentThemeTokens> = {
  slate: {
    label: "Slate",
    solidBg: "bg-slate-900",
    solidText: "text-white",
    softBg: "bg-slate-100",
    softText: "text-slate-800",
    border: "border-slate-300",
    ring: "ring-slate-300",
    dot: "bg-slate-600",
    darkSurfaceBorder: "border-slate-700/90",
    darkTagBg: "bg-slate-800/90",
    darkTagText: "text-slate-200",
    darkHighlight: "text-slate-300",
    darkGlow: "from-slate-500/20",
    warmSurface: "bg-stone-100/95",
    warmBorder: "border-stone-300",
    warmBadgeBg: "bg-stone-200/90",
    warmBadgeText: "text-stone-900",
    warmBlob: "bg-stone-300/45",
    studioDuotoneBg: "bg-slate-800",
    studioDuotoneText: "text-slate-50",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-white",
  },
  emerald: {
    label: "Emerald",
    solidBg: "bg-emerald-500",
    solidText: "text-[#092218]",
    softBg: "bg-emerald-50",
    softText: "text-emerald-900",
    border: "border-emerald-300",
    ring: "ring-emerald-300",
    dot: "bg-emerald-400",
    darkSurfaceBorder: "border-emerald-500/45",
    darkTagBg: "bg-emerald-500/15",
    darkTagText: "text-emerald-300",
    darkHighlight: "text-emerald-400",
    darkGlow: "from-emerald-500/25",
    warmSurface: "bg-emerald-50/85",
    warmBorder: "border-emerald-200",
    warmBadgeBg: "bg-emerald-100",
    warmBadgeText: "text-emerald-950",
    warmBlob: "bg-emerald-200/60",
    studioDuotoneBg: "bg-emerald-400",
    studioDuotoneText: "text-[#092218]",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-emerald-200",
  },
  indigo: {
    label: "Indigo",
    solidBg: "bg-indigo-600",
    solidText: "text-white",
    softBg: "bg-indigo-50",
    softText: "text-indigo-900",
    border: "border-indigo-300",
    ring: "ring-indigo-300",
    dot: "bg-indigo-400",
    darkSurfaceBorder: "border-indigo-500/45",
    darkTagBg: "bg-indigo-500/20",
    darkTagText: "text-indigo-200",
    darkHighlight: "text-indigo-300",
    darkGlow: "from-indigo-500/25",
    warmSurface: "bg-indigo-50/80",
    warmBorder: "border-indigo-200",
    warmBadgeBg: "bg-indigo-100",
    warmBadgeText: "text-indigo-950",
    warmBlob: "bg-indigo-200/55",
    studioDuotoneBg: "bg-indigo-600",
    studioDuotoneText: "text-white",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-indigo-200",
  },
  amber: {
    label: "Amber",
    solidBg: "bg-amber-400",
    solidText: "text-[#1C1405]",
    softBg: "bg-amber-50",
    softText: "text-amber-950",
    border: "border-amber-300",
    ring: "ring-amber-300",
    dot: "bg-amber-400",
    darkSurfaceBorder: "border-amber-400/45",
    darkTagBg: "bg-amber-400/15",
    darkTagText: "text-amber-300",
    darkHighlight: "text-amber-300",
    darkGlow: "from-amber-400/25",
    warmSurface: "bg-[#FFF7E6]",
    warmBorder: "border-amber-300/80",
    warmBadgeBg: "bg-amber-200/80",
    warmBadgeText: "text-amber-950",
    warmBlob: "bg-amber-300/45",
    studioDuotoneBg: "bg-amber-400",
    studioDuotoneText: "text-[#141413]",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-amber-200",
  },
  rose: {
    label: "Rose",
    solidBg: "bg-rose-500",
    solidText: "text-white",
    softBg: "bg-rose-50",
    softText: "text-rose-900",
    border: "border-rose-300",
    ring: "ring-rose-300",
    dot: "bg-rose-400",
    darkSurfaceBorder: "border-rose-500/45",
    darkTagBg: "bg-rose-500/15",
    darkTagText: "text-rose-200",
    darkHighlight: "text-rose-300",
    darkGlow: "from-rose-500/25",
    warmSurface: "bg-rose-50/90",
    warmBorder: "border-rose-200",
    warmBadgeBg: "bg-rose-100",
    warmBadgeText: "text-rose-950",
    warmBlob: "bg-rose-200/60",
    studioDuotoneBg: "bg-rose-500",
    studioDuotoneText: "text-white",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-rose-200",
  },
  teal: {
    label: "Teal",
    solidBg: "bg-teal-500",
    solidText: "text-[#062322]",
    softBg: "bg-teal-50",
    softText: "text-teal-900",
    border: "border-teal-300",
    ring: "ring-teal-300",
    dot: "bg-teal-400",
    darkSurfaceBorder: "border-teal-500/45",
    darkTagBg: "bg-teal-500/15",
    darkTagText: "text-teal-200",
    darkHighlight: "text-teal-300",
    darkGlow: "from-teal-500/25",
    warmSurface: "bg-teal-50/85",
    warmBorder: "border-teal-200",
    warmBadgeBg: "bg-teal-100",
    warmBadgeText: "text-teal-950",
    warmBlob: "bg-teal-200/60",
    studioDuotoneBg: "bg-teal-400",
    studioDuotoneText: "text-[#062322]",
    studioTagBg: "bg-[#141413]",
    studioTagText: "text-teal-200",
  },
};

export const TEMPLATE_META: Record<
  TemplateEnum,
  { label: string; description: string }
> = {
  executive: {
    label: "Executive",
    description: "Cotton letterpress card with serif type and monogram seal",
  },
  tech_modern: {
    label: "Tech",
    description: "Anodized dark grid card with monospace tags",
  },
  creative_studio: {
    label: "Studio",
    description: "Risograph split card with bold display typography",
  },
  warm_local: {
    label: "Local",
    description: "Rounded tactile card with warm organic tint and stamp",
  },
};
