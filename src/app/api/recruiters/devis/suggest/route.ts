import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRecruiter } from "@/lib/auth-utils";
import { generateDevisSubject, suggestDevisLineItems } from "@/lib/content-generation";

const bodySchema = z.object({
  type: z.enum(["subject", "lineItems"]),
  clientName: z.string().max(300).optional(),
  clientCompany: z.string().max(300).optional(),
  subject: z.string().max(500).optional(),
});

/**
 * POST /api/recruiters/devis/suggest
 * AI suggestions for devis: subject or line items (Ollama).
 */
export async function POST(request: Request) {
  try {
    await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const { type, clientName, clientCompany, subject } = parsed.data;

    if (type === "subject") {
      const suggested = await generateDevisSubject(clientName ?? "", clientCompany);
      if (suggested == null) {
        return NextResponse.json({ error: "Génération impossible (Ollama non configuré ou erreur). Configurez OLLAMA_BASE_URL." }, { status: 503 });
      }
      return NextResponse.json({ subject: suggested });
    }

    if (type === "lineItems") {
      const lines = await suggestDevisLineItems({ subject, clientName, clientCompany });
      if (lines == null) {
        return NextResponse.json({ error: "Génération impossible (Ollama non configuré ou erreur). Configurez OLLAMA_BASE_URL." }, { status: 503 });
      }
      return NextResponse.json({ lines });
    }

    return NextResponse.json({ error: "Type inconnu." }, { status: 400 });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Devis suggest error:", e);
    return NextResponse.json({ error: "Erreur lors de la suggestion. Réessayez." }, { status: 500 });
  }
}
