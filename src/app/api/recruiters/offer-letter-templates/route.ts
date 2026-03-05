import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { OFFER_LETTER_TEMPLATES } from "@/lib/offer-letter-templates";

/**
 * GET /api/recruiters/offer-letter-templates
 * List default offer letter templates (CDI, CDD, Stage, Alternance) for the UI.
 */
export async function GET() {
  try {
    await requireRecruiter();
    return NextResponse.json({ templates: OFFER_LETTER_TEMPLATES });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des modèles. Réessayez." }, { status: 500 });
  }
}
