import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { ContactSubject, ContactLeadStatus } from "@prisma/client";

const SUBJECTS: ContactSubject[] = ["enterprise", "partenaire", "support", "other", "candidate_devis"];
const STATUSES: ContactLeadStatus[] = ["new", "read", "replied"];

export async function GET(request: Request) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = request.url ? new URL(request.url) : null;
  const subjectParam = url?.searchParams.get("subject") ?? undefined;
  const statusParam = url?.searchParams.get("status") ?? undefined;
  const limit = Math.min(100, parseInt(url?.searchParams.get("limit") ?? "50", 10) || 50);
  const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
  const skip = (page - 1) * limit;

  const where: { subject?: ContactSubject; status?: ContactLeadStatus } = {};
  if (subjectParam && SUBJECTS.includes(subjectParam as ContactSubject)) where.subject = subjectParam as ContactSubject;
  if (statusParam && STATUSES.includes(statusParam as ContactLeadStatus)) where.status = statusParam as ContactLeadStatus;

  const [leads, total] = await Promise.all([
    prisma.contactLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.contactLead.count({ where }),
  ]);

  return NextResponse.json({
    leads,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}
