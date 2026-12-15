"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ResizableBottomSheet } from "@/components/ui/resizable-bottom-sheet";

// Vue globale des retouches depuis la garde-robe : liste les modifications
// à faire sur les vêtements, avec un sélecteur À faire / Historique.
// Une retouche marquée faite part dans l'historique et ne revient pas.

type PieceMini = {
  id: string;
  title: string;
  color: string;
  photoPath: string | null;
};

type AlterationRow = {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
  doneAt: string | null;
  pieceId: string | null;
  piece: PieceMini | null;
};

type Tab = "todo" | "history";

export function AlterationsSheet() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("todo");
  const [rows, setRows] = useState<AlterationRow[] | null>(null);
  const [pieces, setPieces] = useState<PieceMini[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Formulaire d'ajout.
  const [text, setText] = useState("");
  const [pieceId, setPieceId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
      const [alterationsRes, piecesRes] = await Promise.all([
        fetch("/api/alterations"),
        fetch("/api/pieces"),
      ]);
      if (!alterationsRes.ok || !piecesRes.ok) throw new Error();
      const alterationsData = (await alterationsRes.json()) as {
        alterations: AlterationRow[];
      };
      const piecesData = (await piecesRes.json()) as { pieces: PieceMini[] };
      setRows(alterationsData.alterations);
      setPieces(piecesData.pieces);
    } catch {
      if (rows === null) {
        setError("Impossible de charger les retouches.");
      }
    }
    setLoading(false);
  }

  async function openSheet() {
    setOpen(true);
    setTab("todo");
    setFormError(null);
    await load();
  }

  async function addAlteration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setFormError("Le texte est requis.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const response = await fetch("/api/alterations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          pieceId: pieceId || null,
        }),
      });
      const data = (await response.json()) as {
        alteration?: AlterationRow;
        message?: string;
      };
      if (!response.ok || !data.alteration) {
        throw new Error(data.message ?? "Erreur");
      }
      const created = data.alteration;
      setRows((previous) => (previous ? [created, ...previous] : [created]));
      setText("");
      setPieceId("");
      setTab("todo");
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error && err.message !== "Erreur"
          ? err.message
          : "Impossible d'ajouter la retouche.",
      );
    }
    setSubmitting(false);
  }

  async function markDone(row: AlterationRow) {
    setPendingId(row.id);
    setError(null);
    try {
      const response = await fetch(`/api/alterations/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: true }),
      });
      const data = (await response.json()) as {
        alteration?: AlterationRow;
        message?: string;
      };
      if (!response.ok || !data.alteration) {
        throw new Error(data.message ?? "Erreur");
      }
      const updated = data.alteration;
      setRows((previous) =>
        previous
          ? previous.map((item) => (item.id === updated.id ? updated : item))
          : previous,
      );
      router.refresh();
    } catch {
      setError("Impossible de marquer la retouche comme faite.");
    }
    setPendingId(null);
  }

  const todo = (rows ?? []).filter((row) => !row.done);
  const history = (rows ?? []).filter((row) => row.done);
  const visible = tab === "todo" ? todo : history;

  return (
    <>
      <button
        type="button"
        onClick={() => void openSheet()}
        aria-label="Voir les retouches"
        title="Retouches"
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
          <circle cx="6" cy="6" r="2.5" />
          <circle cx="6" cy="18" r="2.5" />
          <path d="M8.1 7.9 12 12" />
          <path d="m14.5 14.5 5 5" />
          <path d="M20 4 8.1 16.1" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Retouches"
            onClick={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50"
          >
            <ResizableBottomSheet
              className="overflow-hidden"
            >
              <div
                onClick={(event) => event.stopPropagation()}
                className="min-h-0 flex-1 overflow-y-auto p-4 pb-8"
              >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold">Retouches</h2>
                  <p className="text-sm text-zinc-500">
                    Note les modifications à faire sur tes vêtements.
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

              <div className="mb-4 flex gap-1 rounded-lg bg-zinc-100 p-1">
                <TabButton
                  active={tab === "todo"}
                  onClick={() => setTab("todo")}
                  label={`À faire${rows ? ` (${todo.length})` : ""}`}
                />
                <TabButton
                  active={tab === "history"}
                  onClick={() => setTab("history")}
                  label={`Historique${rows ? ` (${history.length})` : ""}`}
                />
              </div>

              <form onSubmit={(event) => void addAlteration(event)} className="mb-4 flex flex-col gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-zinc-600">
                    Nouvelle retouche
                  </span>
                  <input
                    type="text"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Ex. raccourcir l'ourlet"
                    maxLength={200}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500"
                  />
                </label>
                <div className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Vêtement concerné (optionnel)</span>
                    <select
                      value={pieceId}
                      onChange={(event) => setPieceId(event.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500"
                    >
                      <option value="">Vêtement (optionnel)</option>
                      {(pieces ?? []).map((piece) => (
                        <option key={piece.id} value={piece.id}>
                          {piece.title} · {piece.color}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="shrink-0 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60"
                  >
                    {submitting ? "…" : "Ajouter"}
                  </button>
                </div>
                {formError && <p className="text-sm text-red-600">{formError}</p>}
              </form>

              {loading && <p className="text-sm text-zinc-500">Chargement…</p>}

              {!loading && error && rows === null && (
                <p className="text-sm text-red-600">{error}</p>
              )}

              {!loading && rows !== null && visible.length === 0 && (
                <p className="text-sm text-zinc-500">
                  {tab === "todo"
                    ? "Aucune retouche à faire."
                    : "Aucune retouche dans l'historique."}
                </p>
              )}

              {!loading && rows !== null && visible.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {visible.map((row) => {
                    const isPending = pendingId === row.id;
                    return (
                      <li
                        key={row.id}
                        className={`flex items-start gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 ${
                          isPending ? "opacity-60" : ""
                        }`}
                      >
                        {row.piece ? (
                          <PieceThumb piece={row.piece} />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-zinc-200 bg-zinc-50 text-zinc-300"
                          >
                            <span className="text-xs">—</span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm ${
                              row.done
                                ? "text-zinc-400 line-through"
                                : "text-zinc-800"
                            }`}
                          >
                            {row.text}
                          </p>
                          {row.piece ? (
                            <p className="truncate text-xs text-zinc-500">
                              {row.piece.title}
                              <span className="text-zinc-400"> · {row.piece.color}</span>
                            </p>
                          ) : (
                            <p className="text-xs text-zinc-400">Général</p>
                          )}
                          {row.done && row.doneAt && (
                            <p className="mt-0.5 text-xs text-zinc-400">
                              Fait le {formatDate(row.doneAt)}
                            </p>
                          )}
                        </div>
                        {!row.done && (
                          <button
                            type="button"
                            onClick={() => void markDone(row)}
                            disabled={pendingId !== null}
                            className="shrink-0 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
                          >
                            {isPending ? "…" : "Fait"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {!loading && error && rows !== null && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}
            </div>
            </ResizableBottomSheet>
          </div>,
          document.body,
        )}
    </>
  );
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-white text-zinc-900 shadow-sm"
          : "text-zinc-500 hover:text-zinc-700"
      }`}
    >
      {label}
    </button>
  );
}

function PieceThumb({ piece }: { piece: PieceMini }) {
  if (!piece.photoPath) {
    return (
      <div
        aria-hidden="true"
        className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-100"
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
      className="mt-0.5 h-10 w-10 shrink-0 rounded-md border border-zinc-200 object-cover"
    />
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
