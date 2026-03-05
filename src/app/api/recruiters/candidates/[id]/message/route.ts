import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { generateMessage, personalizeMessage } from "@/lib/content-generation";

const bodySchema = z.object({
  intent: z.enum(["outreach", "followUp"]),
  template: z.string().max(2000).optional(),
  role: z.string().max(300).optional(),
  companyName: z.string().max(200).optional(),
  recruiterContext: z.string().max(500).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRecruiter();
    const { id: candidateId } = await params;
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const { intent, template, role, companyName, recruiterContext } = parsed.data;

    const candidate = await prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
      select: { firstName: true, lastName: true, currentTitle: true },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    if (template?.trim()) {
      const personalized = await personalizeMessage(template, {
        candidateFirstName: candidate.firstName,
        candidateLastName: candidate.lastName,
        role,
        companyName,
      });
      return NextResponse.json(
        personalized != null ? { message: personalized } : { error: "Personalization failed or Ollama disabled" }
      );
    }

    const message = await generateMessage({
      intent,
      candidateFirstName: candidate.firstName,
      candidateTitle: candidate.currentTitle ?? undefined,
      recruiterContext,
      role,
      companyName,
    });
    return NextResponse.json(
      message != null ? { message } : { error: "Generation failed or Ollama disabled" }
    );
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Message generation error:", e);
    return NextResponse.json({ error: "Erreur lors de l'envoi du message. Réessayez." }, { status: 500 });
  }
}
