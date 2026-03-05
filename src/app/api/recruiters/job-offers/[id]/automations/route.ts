import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  triggerType: z.enum(["stage_entered", "stage_stale"]).default("stage_entered"),
  sourceStage: z.string().min(1).max(80),
  action: z.string().max(80).default("send_email"),
  config: z.object({
    templateKey: z.enum(["stage_change", "application_received", "rejection"]).optional(),
    subject: z.string().max(500).optional(),
    body: z.string().max(2000).optional(),
    daysThreshold: z.number().int().min(1).max(365).optional(),
    webhookUrl: z.string().max(2000).optional(),
  }).passthrough(),
  displayOrder: z.number().int().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/automations
 * List pipeline automations for the offer.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const list = await prisma.pipelineAutomation.findMany({
      where: { jobOfferId },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/automations
 * Create a pipeline automation.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }

    const { triggerType, sourceStage, action, config, displayOrder } = parsed.data;

    if (action === "notify_slack") {
      const webhookUrl = (config as { webhookUrl?: string })?.webhookUrl?.trim();
      if (!webhookUrl || !webhookUrl.startsWith("https://")) {
        return NextResponse.json(
          { error: "notify_slack requiert config.webhookUrl (URL HTTPS)" },
          { status: 400 }
        );
      }
    }
    if (action === "send_sms") {
      if (triggerType !== "stage_entered") {
        return NextResponse.json(
          { error: "send_sms est disponible uniquement pour le déclencheur « Changement d'étape »" },
          { status: 400 }
        );
      }
      // config.body is optional; we use a default message in pipeline-automations when missing
    }
    if (action === "send_whatsapp") {
      if (triggerType !== "stage_entered") {
        return NextResponse.json(
          { error: "send_whatsapp est disponible uniquement pour le déclencheur « Changement d'étape »" },
          { status: 400 }
        );
      }
      // config.body is optional
    }

    const automation = await prisma.pipelineAutomation.create({
      data: {
        jobOfferId,
        triggerType,
        sourceStage,
        action,
        config: config as object,
        displayOrder: displayOrder ?? 0,
      },
    });

    return NextResponse.json(automation);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
