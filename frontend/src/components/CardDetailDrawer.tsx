"use client";

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AdaptiveCard } from "@/components/cards/AdaptiveCard";
import { getVcardUrl } from "@/lib/api";
import { ACCENT_THEMES, TEMPLATE_META } from "@/lib/cardThemes";
import type { Card } from "@/types/card";

interface CardDetailDrawerProps {
  card: Card | null;
  onClose: () => void;
}

export function CardDetailDrawer({ card, onClose }: CardDetailDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (card && !dialog.open) {
      dialog.showModal();
    } else if (!card && dialog.open) {
      dialog.close();
    }
  }, [card]);

  // Fallback light-dismiss for browsers lacking native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1600);
    } catch {
      // Clipboard API unavailable in non-secure context.
    }
  };

  const accentTheme = card ? ACCENT_THEMES[card.visual_profile.accent_token] : null;
  const templateMeta = card ? TEMPLATE_META[card.visual_profile.template] : null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="drawer-card-title"
      onClose={() => {
        setCopiedKey(null);
        onClose();
      }}
      className="drawer-slide my-0 ml-auto mr-0 h-dvh max-h-dvh w-full max-w-lg border-l-2 border-[#141413] bg-[#F4F1EA] p-0 text-[#141413] shadow-2xl"
    >
      {card && accentTheme && templateMeta ? (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-4 border-b-2 border-[#141413]/15 bg-white px-6 py-4">
            <div className="min-w-0">
              <p className="truncate font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                {card.company || "Contact Card"}
              </p>
              <h1
                id="drawer-card-title"
                className="truncate font-display text-xl font-extrabold tracking-tight text-[#141413]"
              >
                {card.full_name}
              </h1>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              aria-label="Close detail drawer"
              className="cursor-pointer rounded-xl border border-stone-300 bg-stone-50 p-2 text-stone-600 transition-colors hover:border-[#141413] hover:bg-white hover:text-[#141413]"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            <div className="rounded-3xl border border-stone-300/80 bg-white/60 p-3">
              <AdaptiveCard card={card} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#141413]/20 bg-white px-3 py-1 text-xs font-bold text-[#141413]">
                {templateMeta.label} style
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border border-current/15 px-3 py-1 text-xs font-bold ${accentTheme.softBg} ${accentTheme.softText}`}
              >
                <span className={`h-2 w-2 rounded-full ${accentTheme.dot}`} />
                {accentTheme.label} palette
              </span>
            </div>

            <section className="rounded-2xl border-2 border-[#141413]/15 bg-white p-4">
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                The quick take
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-800">
                {card.semantic_summary}
              </p>
            </section>

            <section className="space-y-2.5 rounded-2xl border-2 border-[#141413]/15 bg-white p-4">
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Reach out
              </h2>

              {card.email ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#F4F1EA]/65 px-3 py-2.5">
                  <a
                    href={`mailto:${card.email}`}
                    className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[#141413] hover:underline"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-stone-600" aria-hidden="true" />
                    <span className="truncate">{card.email}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopy("email", card.email ?? "")}
                    aria-label="Copy email address"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px] font-bold text-stone-700 transition-colors hover:border-[#141413] hover:text-[#141413]"
                  >
                    {copiedKey === "email" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}

              {card.phone ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#F4F1EA]/65 px-3 py-2.5">
                  <a
                    href={`tel:${card.phone}`}
                    className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[#141413] hover:underline"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-stone-600" aria-hidden="true" />
                    <span className="truncate">{card.phone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopy("phone", card.phone ?? "")}
                    aria-label="Copy phone number"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px] font-bold text-stone-700 transition-colors hover:border-[#141413] hover:text-[#141413]"
                  >
                    {copiedKey === "phone" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}

              {card.website ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#F4F1EA]/65 px-3 py-2.5">
                  <a
                    href={
                      card.website.startsWith("http")
                        ? card.website
                        : `https://${card.website}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[#141413] hover:underline"
                  >
                    <ExternalLink
                      className="h-4 w-4 shrink-0 text-stone-600"
                      aria-hidden="true"
                    />
                    <span className="truncate">{card.website}</span>
                  </a>
                </div>
              ) : null}

              {card.location ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-[#F4F1EA]/65 px-3 py-2.5 text-sm font-medium text-stone-700">
                  <MapPin className="h-4 w-4 shrink-0 text-stone-600" aria-hidden="true" />
                  <span>{card.location}</span>
                </div>
              ) : null}

              {!card.email && !card.phone && !card.website && !card.location ? (
                <p className="text-xs text-stone-500">
                  No direct email, phone, or website was listed on this card.
                </p>
              ) : null}
            </section>

            {card.tags.length > 0 ? (
              <section className="rounded-2xl border-2 border-[#141413]/15 bg-white p-4">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Vibe &amp; skills
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-stone-300 bg-[#F4F1EA] px-3 py-1 text-xs font-bold text-[#141413]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {card.raw_input ? (
              <section className="rounded-2xl border-2 border-[#141413]/15 bg-white p-4">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Original notes
                </h2>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-stone-600">
                  {card.raw_input}
                </pre>
              </section>
            ) : null}
          </div>

          <footer className="border-t-2 border-[#141413]/15 bg-white px-6 py-4">
            <a
              href={getVcardUrl(card.id)}
              download
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#141413] bg-[#D9FF4B] px-4 py-3 text-sm font-extrabold text-[#141413] shadow-[3px_3px_0_0_#141413] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#141413] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              <Download className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              Save to Contacts (.vcf)
            </a>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
