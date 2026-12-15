import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth/dal";
import { dateKeyInZone, weekKeysFor } from "@/lib/planning/dates";
import { weeklyWearCounts } from "@/lib/planning/wears";
import { AlterationsSheet } from "@/components/alterations/alterations-sheet";
import { AllAssociationsSheet } from "@/components/associations/all-associations-sheet";
import { WardrobeGrid } from "@/components/pieces/wardrobe-grid";
import { PageLoader } from "@/components/ui/page-loader";

// Onglet 2 — grille des hauts et des pantalons (photo, titre, couleur,
// compteur depuis le lavage + ports cette semaine) + bouton « + ». Le bouton
// de lavage reste toujours présent en haut à gauche (gris comme celui des
// associations), il passe orange au dernier port puis rouge au seuil. Son
// animation de chargement est limitée à la carte en cours de lavage. Le
// contenu connecté stream derrière un <Suspense> (règle cacheComponents),
// comme sur l'accueil.

export default function GardeRobePage() {
  return (
    <main className="flex flex-1 flex-col px-3 py-4 sm:px-4">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Garde-robe</h1>
        <div className="flex items-center gap-2">
          <AlterationsSheet />
          <AllAssociationsSheet />
          <Link
            href="/garde-robe/nouvelle"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
          >
            + Ajouter
          </Link>
        </div>
      </header>

      <Suspense fallback={<PageLoader />}>
        <GrillePieces />
      </Suspense>
    </main>
  );
}

async function GrillePieces() {
  await connection();

  const user = await requireUser();
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { timezone: true },
  });
  const todayKey = dateKeyInZone(
    new Date(),
    account?.timezone ?? "Africa/Abidjan",
  );

  const [pieces, weeklyCounts] = await Promise.all([
    prisma.piece.findMany({
      where: { userId: user.id, archived: false },
      orderBy: { createdAt: "desc" },
    }),
    weeklyWearCounts(user.id, weekKeysFor(todayKey)),
  ]);

  if (pieces.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 p-8 text-center">
        <p className="text-sm font-medium text-zinc-600">
          Aucune pièce pour l&apos;instant
        </p>
        <p className="text-sm text-zinc-500">
          Ajoute ton premier haut ou pantalon avec le bouton « + ».
        </p>
      </div>
    );
  }

  const tops = pieces.filter((piece) => piece.type === "TOP");
  const bottoms = pieces.filter((piece) => piece.type === "BOTTOM");

  return (
    <WardrobeGrid
      tops={tops}
      bottoms={bottoms}
      weeklyCounts={Object.fromEntries(weeklyCounts)}
    />
  );
}
