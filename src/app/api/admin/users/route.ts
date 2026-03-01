import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";

/**
 * GET: list users (admin). Query: search (email substring), includeDeleted (default false).
 */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const where: Record<string, unknown> = includeDeleted ? {} : { deletedAt: null };
    if (search.length > 0) {
      where.email = { contains: search, mode: "insensitive" };
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        deletedAt: true,
        candidateProfile: { select: { id: true, firstName: true, lastName: true } },
        recruiterProfile: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json(users);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
