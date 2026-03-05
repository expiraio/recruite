import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/devis/invoices/[id]
 * Detail of one invoice (with linked devis).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const invoice = await prisma.devisInvoice.findFirst({
      where: { id, recruiterId: profile.id },
      include: {
        devis: {
          select: {
            id: true,
            reference: true,
            clientName: true,
            clientCompany: true,
            clientEmail: true,
            subject: true,
            paymentTerms: true,
            clientReference: true,
          },
        },
      },
    });
    if (!invoice) return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });
    return NextResponse.json(invoice);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}
