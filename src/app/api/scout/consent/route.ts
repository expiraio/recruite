import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  token: z.string().min(1),
  accept: z.boolean(),
});

/**
 * POST /api/scout/consent
 * Candidate accepts or declines being referred (called from consent link).
 * Can be used unauthenticated (token is secret) or with candidate auth.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const { token, accept } = parsed.data;
    const referral = await prisma.talentReferral.findUnique({
      where: { consentToken: token },
      include: { candidate: true, jobOffer: true, bounty: true },
    });
    if (!referral) return NextResponse.json({ error: "Lien invalide ou expiré." }, { status: 404 });
    if (referral.status !== "pending_consent") return NextResponse.json({ error: "Ce parrainage a déjà reçu une réponse." }, { status: 400 });
    if (referral.consentTokenExpiresAt && referral.consentTokenExpiresAt < new Date()) return NextResponse.json({ error: "Le lien de consentement a expiré." }, { status: 400 });

    if (accept) {
      await prisma.talentReferral.update({
        where: { id: referral.id },
        data: { status: "consented", consentAt: new Date(), consentToken: null, consentTokenExpiresAt: null },
      });
      return NextResponse.json({ ok: true, message: "You have accepted to be referred. The scout will submit your profile." });
    } else {
      await prisma.talentReferral.update({
        where: { id: referral.id },
        data: { status: "cancelled", consentToken: null, consentTokenExpiresAt: null },
      });
      return NextResponse.json({ ok: true, message: "You have declined this referral." });
    }
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
