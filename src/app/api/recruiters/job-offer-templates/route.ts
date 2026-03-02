import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { JOB_OFFER_TEMPLATES } from "@/lib/job-offer-templates";

/**
 * GET /api/recruiters/job-offer-templates
 * List predefined job offer templates for "Partir d'un modèle" when creating an offer.
 */
export async function GET() {
  try {
    await requireRecruiter();
    return NextResponse.json(JOB_OFFER_TEMPLATES);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
