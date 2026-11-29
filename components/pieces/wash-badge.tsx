"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

// Badge de lavage sur la carte de la garde-robe : même route que le bouton
// « lavé » de la fiche (POST /api/pieces/:id/wash), mais sans quitter la
// grille. Un grand indicateur centré couvre l'écran le temps de la requête
// ET du rafraîchissement serveur, puis disparaît avec le badge.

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
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const loading = pending || refreshing;

  async function wash() {
    setPending(true);
    setError(false);
    try {
      const response = await fetch(`/api/pieces/${pieceId}/wash`, {
        method: "POST",
      });
      if (!response.ok) {
        setError(true);
        return;
      }
      // On garde l'overlay jusqu'à ce que la grille affiche le compteur
      // remis à zéro, pour éviter un retour en arrière visible.
      startTransition(() => router.refresh());
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void wash()}
        disabled={loading}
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
        <WashingMachineIcon className="h-4 w-4" />
      </button>

      {error && (
        <span
          role="alert"
          className="absolute left-2 top-10 z-10 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white shadow"
        >
          Échec
        </span>
      )}

      {loading &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            aria-label="Lavage en cours"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50"
          >
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-white px-8 py-7 shadow-xl">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600" />
                <WashingMachineIcon className="h-10 w-10 text-amber-600" />
              </div>
              <p className="text-sm font-medium text-zinc-700">
                Lavage en cours…
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Icône machine à laver, partagée entre le badge et l'indicateur géant. */
function WashingMachineIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M4 8h16" />
      <circle cx="12" cy="14" r="3.5" />
      <path d="M7 5.5h.01M10 5.5h.01" />
    </svg>
  );
}
