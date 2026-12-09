import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth/session";
import { alterationCreateSchema } from "@/lib/alterations/schemas";

// GET  /api/alterations — liste les retouches de l'utilisateur (à faire puis faites)
// POST /api/alterations — crée une retouche (texte + pièce optionnelle)

const alterationSelect = {
  id: true,
  text: true,
  done: true,
  createdAt: true,
  doneAt: true,
  pieceId: true,
  piece: {
    select: { id: true, title: true, color: true, photoPath: true },
  },
} as const;

async function requireUserId(): Promise<
  { userId: string } | { response: Response }
> {
  const userId = await getSessionUserId();
  if (!userId) {
    return {
      response: NextResponse.json(
        { message: "Authentification requise." },
        { status: 401 },
      ),
    };
  }
  return { userId };
}

export async function GET(): Promise<Response> {
  const auth = await requireUserId();
  if ("response" in auth) return auth.response;

  const alterations = await prisma.alteration.findMany({
    where: { userId: auth.userId },
    select: alterationSelect,
    orderBy: [{ done: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ alterations });
}

export async function POST(request: Request): Promise<Response> {
  const auth = await requireUserId();
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Requête invalide." }, { status: 400 });
  }

  const validated = alterationCreateSchema.safeParse(body);
  if (!validated.success) {
    const first =
      validated.error.flatten().fieldErrors.text?.[0] ??
      validated.error.flatten().fieldErrors.pieceId?.[0] ??
      "Requête invalide.";
    return NextResponse.json({ message: first }, { status: 400 });
  }

  const { text, pieceId } = validated.data;

  if (pieceId) {
    const piece = await prisma.piece.findFirst({
      where: { id: pieceId, userId: auth.userId },
      select: { id: true },
    });
    if (!piece) {
      return NextResponse.json(
        { message: "Pièce introuvable." },
        { status: 404 },
      );
    }
  }

  const alteration = await prisma.alteration.create({
    data: {
      userId: auth.userId,
      pieceId: pieceId ?? null,
      text,
    },
    select: alterationSelect,
  });

  return NextResponse.json({ ok: true, alteration }, { status: 201 });
}
