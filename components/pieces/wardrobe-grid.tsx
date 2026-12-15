"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AssociationsSheet } from "@/components/associations/associations-sheet";
import {
  WashCardButton,
  type WashLevel,
} from "@/components/pieces/wash-badge";
import { PiecePhotoPreview } from "@/components/pieces/piece-photo-preview";

type WardrobePiece = {
  id: string;
  type: "TOP" | "BOTTOM";
  title: string;
  color: string;
  photoPath: string | null;
  wearsSinceWash: number;
  washThreshold: number | null;
};

type Filter = "all" | "tops" | "bottoms";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "Tout" },
  { value: "tops", label: "Hauts" },
  { value: "bottoms", label: "Pantalons" },
];

export function WardrobeGrid({
  tops,
  bottoms,
  weeklyCounts,
}: {
  tops: WardrobePiece[];
  bottoms: WardrobePiece[];
  weeklyCounts: Record<string, number>;
}) {
  const [filter, setFilter] = useState<Filter>("all");

  const showTops = filter === "all" || filter === "tops";
  const showBottoms = filter === "all" || filter === "bottoms";
  const visibleTops = showTops ? tops : [];
  const visibleBottoms = showBottoms ? bottoms : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1 self-start rounded-lg bg-zinc-100 p-1">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                active
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-6">
        {visibleTops.length > 0 && (
          <Section
            titre="Hauts"
            pieces={visibleTops}
            weeklyCounts={weeklyCounts}
          />
        )}
        {visibleTops.length > 0 && visibleBottoms.length > 0 && (
          <hr className="border-t-2 border-zinc-400" />
        )}
        {visibleBottoms.length > 0 && (
          <Section
            titre="Pantalons"
            pieces={visibleBottoms}
            weeklyCounts={weeklyCounts}
          />
        )}
        {visibleTops.length === 0 && visibleBottoms.length === 0 && (
          <p className="text-sm text-zinc-500">Aucune pièce dans cette catégorie.</p>
        )}
      </div>
    </div>
  );
}

function Section({
  titre,
  pieces,
  weeklyCounts,
}: {
  titre: string;
  pieces: WardrobePiece[];
  weeklyCounts: Record<string, number>;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {titre}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {pieces.map((piece) => {
          const wash = washState(piece);

          return (
            <li
              key={piece.id}
              className="relative overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-zinc-400"
            >
              <div className="relative">
                <Link href={`/garde-robe/${piece.id}`} className="block">
                  <div className="relative aspect-square overflow-hidden bg-zinc-100">
                    {piece.photoPath ? (
                      <>
                        <Image
                          src={`/api/photos/${piece.id}`}
                          alt=""
                          aria-hidden="true"
                          unoptimized
                          width={400}
                          height={400}
                          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
                        />
                        <Image
                          src={`/api/photos/${piece.id}`}
                          alt={piece.title}
                          unoptimized
                          width={400}
                          height={400}
                          className="relative h-full w-full object-contain"
                        />
                      </>
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.5}
                          className="h-10 w-10 text-zinc-300"
                          aria-hidden="true"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m3 15 4.5-4.5 3 3L15 9l6 6" />
                          <circle cx="8.5" cy="9.5" r="1.25" />
                        </svg>
                      </div>
                    )}
                  </div>
                </Link>

                <WashCardButton
                  pieceId={piece.id}
                  level={wash.level}
                  label={wash.label}
                />

                <div className="absolute right-2 top-2 z-10">
                  <AssociationsSheet piece={piece} variant="icon" />
                </div>

                <PiecePhotoPreview piece={piece} />
              </div>

              <Link href={`/garde-robe/${piece.id}`} className="block">
                <div className="flex flex-col gap-0.5 p-2.5">
                  <p className="truncate text-sm font-medium">{piece.title}</p>
                  <p className="truncate text-xs text-zinc-500">{piece.color}</p>
                  <Compteurs
                    wears={piece.wearsSinceWash}
                    threshold={piece.washThreshold}
                    weekly={weeklyCounts[piece.id] ?? 0}
                  />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function washState(piece: {
  title: string;
  wearsSinceWash: number;
  washThreshold: number | null;
}): { level: WashLevel; label: string } {
  const count =
    piece.washThreshold === null
      ? `${piece.wearsSinceWash} ports`
      : `${piece.wearsSinceWash}/${piece.washThreshold} ports`;

  if (
    piece.washThreshold !== null &&
    piece.wearsSinceWash >= piece.washThreshold
  ) {
    return {
      level: "red",
      label: `${piece.title} : à laver (seuil atteint, ${count})`,
    };
  }
  if (
    piece.washThreshold !== null &&
    piece.wearsSinceWash === piece.washThreshold - 1
  ) {
    return {
      level: "orange",
      label: `${piece.title} : dernier port avant lavage (${count})`,
    };
  }
  return { level: "neutral", label: `${piece.title} : laver (${count})` };
}

function Compteurs({
  wears,
  threshold,
  weekly,
}: {
  wears: number;
  threshold: number | null;
  weekly: number;
}) {
  const label = `${wears} port${wears > 1 ? "s" : ""}`;
  const weeklyLabel = `${weekly} port${weekly > 1 ? "s" : ""} cette semaine`;
  const overThreshold = threshold !== null && wears >= threshold;

  return (
    <div className="flex flex-col">
      <p
        className={`text-xs ${overThreshold ? "font-medium text-red-600" : "text-zinc-400"}`}
      >
        {threshold !== null ? `${label} / ${threshold}` : label}
      </p>
      <p className="text-xs text-zinc-400">{weeklyLabel}</p>
    </div>
  );
}
