"use client";

import Image from "next/image";
import { FileText, ImageUp, Loader2, Plus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ingestCard } from "@/lib/api";
import type { Card } from "@/types/card";

interface AddCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCardCreated: (card: Card) => void;
}

type InputTab = "text" | "image";

const ACCEPTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const SAMPLE_INTRO = `Amine El Idrissi — Principal Architect, Atelier Nord
Sustainable mass-timber studios & cultural spaces across Morocco.
Rabat, Morocco | amine@ateliernord.ma | +212 6 12 34 56 78 | https://ateliernord.ma
Met at Casablanca Design Week after his talk on low-carbon courtyard architecture.`;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read selected image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export function AddCardModal({
  isOpen,
  onClose,
  onCardCreated,
}: AddCardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTab, setActiveTab] = useState<InputTab>("text");
  const [rawText, setRawText] = useState("");
  const [imageNotes, setImageNotes] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      if (pressedOutside && isOutside(event) && !isSubmitting) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isSubmitting]);

  const resetForm = () => {
    setRawText("");
    setImageNotes("");
    setImageDataUrl(null);
    setImageMimeType(null);
    setImageFileName(null);
    setErrorMessage(null);
    setActiveTab("text");
  };

  const handleDialogClose = () => {
    resetForm();
    onClose();
  };

  const handleImageSelection = async (file: File) => {
    setErrorMessage(null);
    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setErrorMessage("Please upload a JPEG, PNG, or WebP photo of a business card.");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImageDataUrl(dataUrl);
      setImageMimeType(file.type);
      setImageFileName(file.name);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not read selected image.",
      );
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (activeTab === "text" && !rawText.trim()) {
      setErrorMessage("Paste an email signature, bio, or contact notes first.");
      return;
    }
    if (activeTab === "image" && !imageDataUrl) {
      setErrorMessage("Upload a business card image first.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await ingestCard(
        activeTab === "text"
          ? { raw_text: rawText.trim() }
          : {
              image_base64: imageDataUrl ?? undefined,
              image_mime_type: imageMimeType ?? undefined,
              raw_text: imageNotes.trim() ? imageNotes.trim() : undefined,
            },
      );
      onCardCreated(created);
      dialogRef.current?.close();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to save card. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="add-card-title"
      onClose={handleDialogClose}
      onCancel={(event) => {
        if (isSubmitting) {
          event.preventDefault();
        }
      }}
      className="dialog-pop m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl border-2 border-[#141413] bg-[#FDFBF7] p-0 text-[#141413] shadow-[8px_8px_0_0_#141413]"
    >
      <div className="flex items-start justify-between gap-4 border-b-2 border-[#141413]/15 bg-white px-6 py-5">
        <div>
          <span className="inline-block rounded-full border border-[#141413] bg-[#D9FF4B] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]">
            New Card
          </span>
          <h1
            id="add-card-title"
            className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#141413]"
          >
            Drop a contact into the deck
          </h1>
          <p className="mt-0.5 text-xs font-medium text-stone-500">
            Paste an email sig, LinkedIn bio, or snap a photo — we&apos;ll style and file it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          disabled={isSubmitting}
          aria-label="Close modal"
          className="cursor-pointer rounded-xl border border-stone-300 bg-stone-50 p-2 text-stone-600 transition-colors hover:border-[#141413] hover:bg-white hover:text-[#141413] disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        <div
          role="tablist"
          aria-label="Card input method"
          className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#141413]/15 bg-stone-200/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "text"}
            onClick={() => {
              setActiveTab("text");
              setErrorMessage(null);
            }}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              activeTab === "text"
                ? "border border-[#141413] bg-[#D9FF4B] text-[#141413] shadow-[2px_2px_0_0_#141413]"
                : "text-stone-600 hover:text-[#141413]"
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Paste notes / bio
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "image"}
            onClick={() => {
              setActiveTab("image");
              setErrorMessage(null);
            }}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              activeTab === "image"
                ? "border border-[#141413] bg-[#D9FF4B] text-[#141413] shadow-[2px_2px_0_0_#141413]"
                : "text-stone-600 hover:text-[#141413]"
            }`}
          >
            <ImageUp className="h-4 w-4" aria-hidden="true" />
            Card photo
          </button>
        </div>

        {activeTab === "text" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="card-raw-text"
                className="block text-xs font-bold text-stone-700"
              >
                Signature, bio, or quick note
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_INTRO);
                  setErrorMessage(null);
                }}
                className="cursor-pointer rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-700 transition-colors hover:border-[#141413] hover:text-[#141413]"
              >
                Fill with sample
              </button>
            </div>
            <textarea
              id="card-raw-text"
              rows={6}
              autoFocus
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              placeholder={
                "e.g. Amine El Idrissi — Principal Architect at Atelier Nord\nSustainable urban timber architecture | Rabat, Morocco\namine@ateliernord.ma | +212 6 12 34 56 78\nMet at Casablanca Design Week."
              }
              className="w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-3 text-sm text-[#141413] placeholder:text-stone-400 focus:border-[#141413] focus:outline-none"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                const droppedFile = event.dataTransfer.files[0];
                if (droppedFile) {
                  void handleImageSelection(droppedFile);
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                isDragging
                  ? "border-[#141413] bg-[#D9FF4B]/20"
                  : "border-stone-400 bg-white hover:border-[#141413]"
              }`}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const selectedFile = event.target.files?.[0];
                  if (selectedFile) {
                    void handleImageSelection(selectedFile);
                  }
                }}
              />
              {imageDataUrl ? (
                <div className="w-full space-y-2">
                  <div className="relative mx-auto aspect-[1.75/1] w-full max-w-xs overflow-hidden rounded-xl border-2 border-[#141413] bg-stone-50">
                    <Image
                      src={imageDataUrl}
                      alt="Uploaded business card preview"
                      fill
                      unoptimized
                      className="object-contain"
                    />
                  </div>
                  <p className="text-xs font-semibold text-stone-600">
                    {imageFileName} — click or drop another photo to swap
                  </p>
                </div>
              ) : (
                <>
                  <Upload className="mb-2 h-7 w-7 text-stone-500" aria-hidden="true" />
                  <p className="text-sm font-bold text-[#141413]">
                    Drop a card photo here or click to browse
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    JPEG, PNG, or WebP
                  </p>
                </>
              )}
            </label>

            <div className="space-y-1.5">
              <label
                htmlFor="card-image-notes"
                className="block text-xs font-bold text-stone-700"
              >
                Optional context (where you met, follow-up idea)
              </label>
              <input
                id="card-image-notes"
                type="text"
                value={imageNotes}
                onChange={(event) => setImageNotes(event.target.value)}
                placeholder="e.g. Met at Web Summit Lisbon — interested in seed round"
                className="w-full rounded-xl border-2 border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-stone-400 focus:border-[#141413] focus:outline-none"
              />
            </div>
          </div>
        )}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border-2 border-rose-700 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 border-t-2 border-[#141413]/10 pt-4">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={isSubmitting}
            className="cursor-pointer rounded-xl border-2 border-stone-300 bg-white px-4 py-2 text-sm font-bold text-stone-700 transition-colors hover:border-[#141413] hover:text-[#141413] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#141413] bg-[#D9FF4B] px-5 py-2 text-sm font-bold text-[#141413] shadow-[3px_3px_0_0_#141413] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#141413] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Styling &amp; filing...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                Save to deck
              </>
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
}
