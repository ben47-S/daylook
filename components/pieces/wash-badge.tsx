"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// Bouton de lavage sur la carte de la garde-robe : toujours présent, en
// symétrie du bouton d'associations. Gris par défaut (même couleur que lui),
// orange au dernier port avant lavage, rouge au seuil atteint. Même route
// que le bouton « lavé » de la fiche, sans navigation. L'animation de
// chargement reste confinée à la carte en cours de lavage.

export type WashLevel = "neutral" | "orange" | "red";

type Props = {
  pieceId: string;
  level: WashLevel;
  /** Libellé de l'état, utilisé pour l'accessibilité et l'infobulle. */
  label: string;
};

export function WashCardButton({ pieceId, level, label }: Props) {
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
      // On garde l'animation jusqu'à ce que la grille affiche le compteur
      // remis à zéro, pour éviter un retour en arrière visible.
      startTransition(() => router.refresh());
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  const tone =
    error || level === "red"
      ? "text-red-600"
      : level === "orange"
        ? "text-amber-600"
        : "text-zinc-700";

  return (
    <>
      <button
        type="button"
        onClick={() => void wash()}
        disabled={loading}
        aria-label={`${label} — laver`}
        title={
          error
            ? "Impossible d'enregistrer le lavage."
            : `${label} — cliquer pour laver`
        }
        className={`absolute left-2 top-2 z-10 rounded-full bg-white/90 p-1.5 shadow-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400 disabled:opacity-60 ${tone}`}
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

      {/* Chargement local à la carte, jamais plein écran. */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Lavage en cours"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-white/85 backdrop-blur-sm"
        >
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 animate-spin rounded-full border-4 border-amber-200 border-t-amber-600" />
            <WashingMachineIcon className="h-8 w-8 text-amber-600" />
          </div>
          <p className="text-xs font-medium text-zinc-700">Lavage…</p>
        </div>
      )}
    </>
  );
}

/** Icône machine à laver, partagée entre le bouton et l'animation. */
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
