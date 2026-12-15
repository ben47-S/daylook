"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

// Bouton "œil" sur la carte garde-robe : ouvre la photo de la pièce en modal.
// Placé en overlay sur l'image (en bas à gauche), hors du lien de navigation.

type PiecePreview = {
  id: string;
  title: string;
  color: string;
  photoPath: string | null;
};

export function PiecePhotoPreview({ piece }: { piece: PiecePreview }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!piece.photoPath) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Voir la photo : ${piece.title}`}
        title="Voir la photo"
        className="absolute bottom-2 left-2 z-10 rounded-full bg-white/90 p-1.5 text-zinc-700 shadow-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4"
        >
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
          <circle cx="12" cy="12" r="2.75" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={piece.title}
            onClick={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/85 p-4"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/30 focus:outline-none focus:ring-2 focus:ring-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
                className="h-5 w-5"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>

            <div
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-full w-full max-w-2xl flex-col items-center gap-3"
            >
              <Image
                src={`/api/photos/${piece.id}?cutout=1`}
                alt={piece.title}
                unoptimized
                width={1024}
                height={1365}
                className="max-h-[75vh] max-w-full rounded-xl object-contain"
              />
              <div className="text-center text-white">
                <p className="text-sm font-medium">{piece.title}</p>
                <p className="text-xs text-zinc-300">{piece.color}</p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
