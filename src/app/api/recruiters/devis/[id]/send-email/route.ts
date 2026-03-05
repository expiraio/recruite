import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  to: z.string().email(),
  subject: z.string().max(300).optional(),
  body: z.string().max(5000).optional(),
});

/**
 * POST /api/recruiters/devis/[id]/send-email
 * Sends the devis by email (PDF link or attachment). Requires SMTP/Resend to be configured.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const devis = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!devis) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Adresse email requise.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { to, subject, body: bodyText } = parsed.data;
    const defaultSubject = `Devis ${devis.reference}${devis.subject ? ` - ${devis.subject}` : ""}`;
    const defaultBody = `Bonjour,\n\nVeuillez trouver en pièce jointe notre devis ${devis.reference}.\n\nTotal TTC : ${(devis.totalCents / 100).toFixed(2)} ${devis.currency}\n\nCordialement`;

    // Generate PDF buffer for attachment
    const { generateDevisPdfBuffer } = await import("@/lib/devis-pdf");
    const devisForPdf = {
      ...devis,
      globalDiscountPercent: devis.globalDiscountPercent != null ? Number(devis.globalDiscountPercent) : null,
    };
    const pdfBuffer = await generateDevisPdfBuffer(devisForPdf, profile);
    const pdfFilename = `devis-${devis.reference}.pdf`.replace(/\s/g, "-");

    // If Resend is configured, use it with PDF attachment. Otherwise return 501 with instructions.
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "onboarding@resend.dev",
          to: [to],
          subject: subject || defaultSubject,
          text: bodyText || defaultBody,
          attachments: [
            { filename: pdfFilename, content: pdfBuffer.toString("base64") },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return NextResponse.json(
          { error: data.message || "Erreur lors de l'envoi de l'email." },
          { status: 400 }
        );
      }
      return NextResponse.json({ success: true, messageId: data.id });
    }

    return NextResponse.json(
      {
        error: "Envoi d'email non configuré.",
        detail: "Définissez RESEND_API_KEY et optionnellement RESEND_FROM dans les variables d'environnement pour activer l'envoi.",
      },
      { status: 501 }
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors de l'envoi." },
      { status: 500 }
    );
  }
}
