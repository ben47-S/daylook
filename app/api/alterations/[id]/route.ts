import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth/session";
import { alterationUpdateSchema } from "@/lib/alterations/schemas";

// PATCH /api/alterations/:id — marque une retouche comme faite (irréversible).

type Params = { params: Promise<{ id: string }> };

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

export async function PATCH(request: Request, { params }: Params) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { message: "Authentification requise." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Requête invalide." }, { status: 400 });
  }

  const validated = alterationUpdateSchema.safeParse(body);
  if (!validated.success) {
    return NextResponse.json({ message: "Requête invalide." }, { status: 400 });
  }

  const { id } = await params;
  const existing = await prisma.alteration.findFirst({
    where: { id, userId },
    select: { id: true, done: true },
  });
  if (!existing) {
    return NextResponse.json(
      { message: "Retouche introuvable." },
      { status: 404 },
    );
  }

  if (existing.done) {
    const alteration = await prisma.alteration.findUnique({
      where: { id: existing.id },
      select: alterationSelect,
    });
    return NextResponse.json({ ok: true, alteration });
  }

  const alteration = await prisma.alteration.update({
    where: { id: existing.id },
    data: { done: true, doneAt: new Date() },
    select: alterationSelect,
  });

  return NextResponse.json({ ok: true, alteration });
}
