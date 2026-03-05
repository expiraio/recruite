import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const updateSchema = z.object({
  companyName: z.string().min(1).max(200).optional(),
  contactName: z.string().max(200).optional().nullable(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(50).optional().nullable(),
  address: z
    .object({
      street: z.string().max(300).optional(),
      postalCode: z.string().max(20).optional(),
      city: z.string().max(100).optional(),
      country: z.string().max(100).optional(),
    })
    .optional()
    .nullable(),
  taxId: z.string().max(50).optional().nullable(),
  website: z.string().url().optional().or(z.literal("")),
  notes: z.string().max(2000).optional().nullable(),
  preferredCurrency: z.string().max(10).optional().nullable(),
  paymentTerms: z.string().max(200).optional().nullable(),
  defaultVatRate: z.number().min(0).max(100).optional().nullable(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const client = await prisma.devisClient.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!client) return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    return NextResponse.json(client);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const existing = await prisma.devisClient.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!existing) return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data: Record<string, unknown> = {};
    if (parsed.data.companyName != null) data.companyName = parsed.data.companyName;
    if (parsed.data.contactName !== undefined) data.contactName = parsed.data.contactName || null;
    if (parsed.data.email !== undefined) data.email = parsed.data.email || null;
    if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;
    if (parsed.data.address !== undefined) data.address = parsed.data.address === null ? Prisma.JsonNull : parsed.data.address;
    if (parsed.data.taxId !== undefined) data.taxId = parsed.data.taxId || null;
    if (parsed.data.website !== undefined) data.website = parsed.data.website || null;
    if (parsed.data.notes !== undefined) data.notes = parsed.data.notes || null;
    if (parsed.data.preferredCurrency !== undefined) data.preferredCurrency = parsed.data.preferredCurrency || "EUR";
    if (parsed.data.paymentTerms !== undefined) data.paymentTerms = parsed.data.paymentTerms || null;
    if (parsed.data.defaultVatRate !== undefined) data.defaultVatRate = parsed.data.defaultVatRate;
    const client = await prisma.devisClient.update({
      where: { id },
      data,
    });
    return NextResponse.json(client);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const existing = await prisma.devisClient.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!existing) return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    await prisma.devisClient.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression." }, { status: 500 });
  }
}
