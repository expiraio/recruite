import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const vatRateSchema = z.object({
  label: z.string().max(100),
  ratePercent: z.number().min(0).max(100),
  code: z.string().max(20).optional(),
});

const patchSchema = z.object({
  referencePrefix: z.string().max(20).optional().nullable(),
  defaultCurrency: z.string().length(3).optional().nullable(),
  defaultVatRatePercent: z.number().min(0).max(100).optional().nullable(),
  defaultPaymentTerms: z.string().max(200).optional().nullable(),
  vatRates: z.array(vatRateSchema).optional(),
  paymentTermsList: z.array(z.string().max(200)).optional(),
});

/**
 * GET /api/recruiters/devis-settings
 * Returns devis settings for the current recruiter (creates default if missing).
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    let settings = await prisma.devisSettings.findUnique({
      where: { recruiterId: profile.id },
    });
    if (!settings) {
      settings = await prisma.devisSettings.create({
        data: {
          recruiterId: profile.id,
          referencePrefix: "DEVIS",
          defaultCurrency: "EUR",
          defaultVatRatePercent: 20,
          vatRates: [
            { label: "TVA 20%", ratePercent: 20, code: "20" },
            { label: "TVA 10%", ratePercent: 10, code: "10" },
            { label: "TVA 5.5%", ratePercent: 5.5, code: "5.5" },
            { label: "TVA 0%", ratePercent: 0, code: "0" },
          ] as object,
          paymentTermsList: ["À réception", "30 jours net", "45 jours fin de mois", "60 jours net"] as object,
        },
      });
    }
    return NextResponse.json(settings);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la récupération des paramètres." }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/devis-settings
 */
export async function PATCH(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    let settings = await prisma.devisSettings.findUnique({
      where: { recruiterId: profile.id },
    });
    if (!settings) {
      settings = await prisma.devisSettings.create({
        data: {
          recruiterId: profile.id,
          referencePrefix: parsed.data.referencePrefix ?? "DEVIS",
          defaultCurrency: parsed.data.defaultCurrency ?? "EUR",
          defaultVatRatePercent: parsed.data.defaultVatRatePercent ?? 20,
          defaultPaymentTerms: parsed.data.defaultPaymentTerms ?? null,
          vatRates: (parsed.data.vatRates as object) ?? [
            { label: "TVA 20%", ratePercent: 20, code: "20" },
            { label: "TVA 10%", ratePercent: 10, code: "10" },
            { label: "TVA 5.5%", ratePercent: 5.5, code: "5.5" },
            { label: "TVA 0%", ratePercent: 0, code: "0" },
          ],
          paymentTermsList: (parsed.data.paymentTermsList as object) ?? ["À réception", "30 jours net", "45 jours fin de mois", "60 jours net"],
        },
      });
    }
    const data: { referencePrefix?: string | null; defaultCurrency?: string | null; defaultVatRatePercent?: number | null; defaultPaymentTerms?: string | null; vatRates?: object; paymentTermsList?: object } = {};
    if (parsed.data.referencePrefix !== undefined) data.referencePrefix = parsed.data.referencePrefix?.trim() || null;
    if (parsed.data.defaultCurrency !== undefined) data.defaultCurrency = parsed.data.defaultCurrency?.trim() || null;
    if (parsed.data.defaultVatRatePercent !== undefined) data.defaultVatRatePercent = parsed.data.defaultVatRatePercent;
    if (parsed.data.defaultPaymentTerms !== undefined) data.defaultPaymentTerms = parsed.data.defaultPaymentTerms;
    if (parsed.data.vatRates !== undefined) data.vatRates = parsed.data.vatRates as object;
    if (parsed.data.paymentTermsList !== undefined) data.paymentTermsList = parsed.data.paymentTermsList as object;
    const updated = await prisma.devisSettings.update({
      where: { id: settings.id },
      data,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour des paramètres." }, { status: 500 });
  }
}
