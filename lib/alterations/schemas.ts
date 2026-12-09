import * as z from "zod";

// Création d'une retouche : texte obligatoire, pièce optionnelle.
export const alterationCreateSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: "Le texte est requis." })
    .max(200, { error: "Le texte est trop long (200 caractères max)." }),
  pieceId: z.string().min(1).nullable().optional(),
});

export type AlterationCreateBody = z.infer<typeof alterationCreateSchema>;

// Mise à jour : on ne peut que marquer la retouche comme faite.
export const alterationUpdateSchema = z.object({
  done: z.literal(true, { error: "Une retouche ne peut être que marquée comme faite." }),
});

export type AlterationUpdateBody = z.infer<typeof alterationUpdateSchema>;
