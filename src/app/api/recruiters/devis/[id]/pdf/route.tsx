import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { generateDevisPdfBuffer } from "@/lib/devis-pdf";

/**
 * GET /api/recruiters/devis/[id]/pdf
 * Returns the devis as a PDF file.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const devis = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!devis) {
      return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
    }

    const buffer = await generateDevisPdfBuffer(
      {
        ...devis,
        globalDiscountPercent: devis.globalDiscountPercent != null ? Number(devis.globalDiscountPercent) : null,
      },
      profile
    );
    const filename = `devis-${devis.reference}.pdf`.replace(/\s/g, "-");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.length),
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Devis PDF error:", e);
    return NextResponse.json(
      { error: "Erreur lors de la génération du PDF." },
      { status: 500 }
    );
  }
}
