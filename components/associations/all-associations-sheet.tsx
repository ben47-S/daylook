"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";

// Vue globale des associations (§4) depuis la garde-robe : liste toutes les
// combinaisons haut + pantalon et permet d'en révoquer une. Même motif de
// bottomsheet que l'historique / les associations d'une pièce.

type PieceMini = {
  id: string;
  title: string;
  color: string;
  photoPath: string | null;
};

type AssociationRow = {
  topId: string;
  bottomId: string;
  top: PieceMini;
  bottom: PieceMini;
};

export function AllAssociationsSheet() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AssociationRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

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

  async function load() {
    setLoading(rows === null);
    setError(null);
    try {
      const response = await fetch("/api/associations");
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { associations: AssociationRow[] };
      setRows(data.associations);
    } catch {
      if (rows === null) {
        setError("Impossible de charger les associations.");
      }
    }
    setLoading(false);
  }

  async function openSheet() {
    setOpen(true);
    await load();
  }

  async function revoke(row: AssociationRow) {
    const key = pairKey(row.topId, row.bottomId);
    setPendingKey(key);
    setError(null);
    try {
      const response = await fetch("/api/associations", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topId: row.topId, bottomId: row.bottomId }),
      });
      if (!response.ok) throw new Error();
      setRows((previous) =>
        previous
          ? previous.filter(
              (item) =>
                pairKey(item.topId, item.bottomId) !==
                pairKey(row.topId, row.bottomId),
            )
          : previous,
      );
      router.refresh();
    } catch {
      setError("Impossible de révoquer cette association.");
    }
    setPendingKey(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void openSheet()}
        aria-label="Voir toutes les associations"
        title="Associations"
        className="rounded-lg border border-zinc-300 p-2 text-zinc-700 transition hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <path d="M9 17H7A5 5 0 0 1 7 7h2" />
          <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
          <path d="M8 12h8" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Toutes les associations"
            onClick={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50"
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[94dvh] flex-col rounded-t-2xl bg-white"
            >
              <div className="shrink-0 px-4 pb-3 pt-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold">Associations</h2>
                    <p className="text-sm text-zinc-500">
                      Toutes les combinaisons haut + pantalon.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Fermer"
                    className="shrink-0 rounded-full bg-zinc-100 p-2 text-zinc-600 transition hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      aria-hidden="true"
                      className="h-4 w-4"
                    >
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto px-4 pb-8">
                {loading && (
                  <p className="text-sm text-zinc-500">Chargement…</p>
                )}

                {!loading && error && rows === null && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                {!loading && rows !== null && rows.length === 0 && (
                  <p className="text-sm text-zinc-500">
                    Aucune association pour l&apos;instant.
                  </p>
                )}

                {!loading && rows !== null && rows.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {rows.map((row) => {
                      const key = pairKey(row.topId, row.bottomId);
                      const isPending = pendingKey === key;
                      return (
                        <li
                          key={key}
                          className={`flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 ${
                            isPending ? "opacity-60" : ""
                          }`}
                        >
                          <PieceThumb piece={row.top} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {row.top.title}
                              <span className="font-normal text-zinc-400">
                                {" "}
                                · {row.top.color}
                              </span>
                            </p>
                            <p className="truncate text-sm text-zinc-500">
                              {row.bottom.title}
                              <span className="text-zinc-400">
                                {" "}
                                · {row.bottom.color}
                              </span>
                            </p>
                          </div>
                          <PieceThumb piece={row.bottom} />
                          <button
                            type="button"
                            onClick={() => void revoke(row)}
                            disabled={pendingKey !== null}
                            aria-label={`Révoquer l'association ${row.top.title} et ${row.bottom.title}`}
                            title="Révoquer"
                            className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                          >
                            {isPending ? "…" : "Retirer"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!loading && error && rows !== null && (
                  <p className="mt-2 text-sm text-red-600">{error}</p>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function pairKey(topId: string, bottomId: string): string {
  return `${topId}:${bottomId}`;
}

function PieceThumb({ piece }: { piece: PieceMini }) {
  if (!piece.photoPath) {
    return (
      <div
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-100"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="h-4 w-4 text-zinc-300"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 15 4.5-4.5 3 3L15 9l6 6" />
          <circle cx="8.5" cy="9.5" r="1.25" />
        </svg>
      </div>
    );
  }

  return (
    <Image
      src={`/api/photos/${piece.id}`}
      alt={piece.title}
      unoptimized
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 rounded-md border border-zinc-200 object-cover"
    />
  );
}
