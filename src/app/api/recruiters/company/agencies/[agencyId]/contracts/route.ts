import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  jobOfferId: z.string().cuid().nullable().optional(),
  feeType: z.enum(["percentage", "fixed"]),
  percentageValue: z.number().int().min(0).max(100).nullable().optional(),
  amountCents: z.number().int().min(0).nullable().optional(),
});

/**
 * GET /api/recruiters/company/agencies/[agencyId]/contracts
 * List contracts for this agency (company-scoped). Includes default (jobOfferId null) and per-offer.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ agencyId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { agencyId } = await params;
    if (!profile.companyId) return NextResponse.json({ contracts: [] });

    const agency = await prisma.agency.findFirst({
      where: { id: agencyId, companyId: profile.companyId },
    });
    if (!agency) return NextResponse.json({ error: "Agence introuvable." }, { status: 404 });

    const contracts = await prisma.agencyContract.findMany({
      where: { agencyId, companyId: profile.companyId },
      include: { jobOffer: { select: { id: true, title: true } } },
      orderBy: [{ jobOfferId: "asc" }],
    });
    return NextResponse.json({ contracts });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des contrats. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/company/agencies/[agencyId]/contracts
 * Create a contract: default for agency (jobOfferId null) or for a specific offer.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ agencyId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { agencyId } = await params;
    if (!profile.companyId) return NextResponse.json({ error: "Aucune entreprise associée." }, { status: 400 });

    const agency = await prisma.agency.findFirst({
      where: { id: agencyId, companyId: profile.companyId },
    });
    if (!agency) return NextResponse.json({ error: "Agence introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }

    const { jobOfferId, feeType, percentageValue, amountCents } = parsed.data;
    if (feeType === "percentage" && (percentageValue == null || percentageValue < 0 || percentageValue > 100)) {
      return NextResponse.json({ error: "Pour un pourcentage, indiquez une valeur entre 0 et 100." }, { status: 400 });
    }
    if (feeType === "fixed" && (amountCents == null || amountCents < 0)) {
      return NextResponse.json({ error: "Pour un montant fixe, indiquez le montant en centimes." }, { status: 400 });
    }

    if (jobOfferId) {
      const offer = await prisma.jobOffer.findFirst({
        where: { id: jobOfferId, companyId: profile.companyId },
      });
      if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });
    }

    const existing = await prisma.agencyContract.findUnique({
      where: {
        agencyId_jobOfferId: { agencyId, jobOfferId: jobOfferId ?? null },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: jobOfferId ? "Un contrat existe déjà pour cette offre et cette agence." : "Un contrat par défaut existe déjà pour cette agence." },
        { status: 409 }
      );
    }

    const contract = await prisma.agencyContract.create({
      data: {
        companyId: profile.companyId,
        agencyId,
        jobOfferId: jobOfferId ?? null,
        feeType,
        percentageValue: feeType === "percentage" ? (percentageValue ?? 0) : null,
        amountCents: feeType === "fixed" ? (amountCents ?? 0) : null,
      },
      include: { jobOffer: { select: { id: true, title: true } } },
    });
    return NextResponse.json(contract);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du contrat. Réessayez." }, { status: 500 });
  }
}
