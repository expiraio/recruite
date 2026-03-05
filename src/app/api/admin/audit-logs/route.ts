import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";

const PAGE_SIZE = 50;
const ACTION_LABELS: Record<string, string> = {
  login_success: "Connexion réussie",
  login_failure: "Échec connexion",
  login_locked: "Compte verrouillé",
  logout: "Déconnexion",
  password_reset_request: "Demande réinitialisation MDP",
  password_reset_confirm: "Réinitialisation MDP",
  account_delete_request: "Demande suppression compte",
  account_reactivation_request: "Demande réactivation",
  account_reactivation_confirm: "Réactivation compte",
  register_candidate: "Inscription candidat",
  register_recruiter: "Inscription recruteur",
};

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const page = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10));
    const action = req.nextUrl.searchParams.get("action")?.trim() || undefined;
    const skip = (page - 1) * PAGE_SIZE;

    const where = action ? { action } : {};
    const [logs, total] = await Promise.all([
      prisma.securityAuditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: PAGE_SIZE,
      }),
      prisma.securityAuditLog.count({ where }),
    ]);

    const userIds = [...new Set(logs.map((l) => l.userId).filter(Boolean))] as string[];
    const users =
      userIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, email: true },
          })
        : [];
    const userMap = Object.fromEntries(users.map((u) => [u.id, u.email]));

    const rows = logs.map((l) => ({
      id: l.id,
      userId: l.userId,
      userEmail: l.userId ? userMap[l.userId] ?? null : null,
      action: l.action,
      actionLabel: ACTION_LABELS[l.action] ?? l.action,
      details: l.details,
      ip: l.ip,
      userAgent: l.userAgent,
      createdAt: l.createdAt.toISOString(),
    }));

    return NextResponse.json({
      logs: rows,
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des logs. Réessayez." }, { status: 500 });
  }
}
