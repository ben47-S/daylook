"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Badge de lavage sur la carte de la garde-robe : même route que le bouton
// « lavé » de la fiche (POST /api/pieces/:id/wash), mais sans quitter la
// grille. Le rafraîchissement serveur fait disparaître le badge une fois le
// compteur remis à zéro.

type Props = {
  pieceId: string;
  /** Seuil proche (orange) ou atteint (rouge). */
  level: "orange" | "red";
  /** Libellé de l'état, utilisé pour l'accessibilité et l'infobulle. */
  label: string;
};

export function WashBadge({ pieceId, level, label }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function wash() {
    setPending(true);
    setError(false);
    const response = await fetch(`/api/pieces/${pieceId}/wash`, {
      method: "POST",
    });
    setPending(false);
    if (!response.ok) {
      setError(true);
      return;
    }
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void wash()}
        disabled={pending}
        aria-label={`${label} — marquer comme lavé`}
        title={
          error
            ? "Impossible d'enregistrer le lavage."
            : `${label} — cliquer pour laver`
        }
        className={`absolute left-2 top-2 z-10 rounded-full bg-white/90 p-1.5 shadow-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400 disabled:opacity-60 ${
          level === "red" || error ? "text-red-600" : "text-amber-600"
        }`}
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
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M4 8h16" />
          <circle cx="12" cy="14" r="3.5" />
          <path d="M7 5.5h.01M10 5.5h.01" />
        </svg>
      </button>

      {error && (
        <span
          role="alert"
          className="absolute left-2 top-10 z-10 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white shadow"
        >
          Échec
        </span>
      )}
    </>
  );
}
