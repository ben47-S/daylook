import { Suspense } from "react";
import { connection } from "next/server";
import { PieceForm } from "@/components/pieces/piece-form";
import { requireUser } from "@/lib/auth/dal";
import { PageLoader } from "@/components/ui/page-loader";

// Ajout d'une pièce : formulaire seul. La session est vérifiée (et une
// session fantôme invalidée) derrière un <Suspense> + connection()
// (règle cacheComponents, même motif que garde-robe/planning) ;
// l'API revérifie le cookie de son côté.

export default function NouvellePiecePage() {
  return (
    <main className="flex flex-1 flex-col px-3 py-4 sm:px-4">
      <h1 className="mb-4 text-xl font-semibold">Ajouter une pièce</h1>
      <Suspense fallback={<PageLoader />}>
        <FormulairePiece />
      </Suspense>
    </main>
  );
}

async function FormulairePiece() {
  await connection();

  await requireUser();

  return <PieceForm />;
}
