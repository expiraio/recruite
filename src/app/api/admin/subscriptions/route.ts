import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import type { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";

const PLANS: SubscriptionPlan[] = ["starter", "pro", "enterprise"];
const STATUSES: SubscriptionStatus[] = ["trial", "active", "past_due", "canceled", "paused"];

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const planParam = searchParams.get("plan")?.trim();
    const statusParam = searchParams.get("status")?.trim();

    const where: { subscriptionPlan?: SubscriptionPlan; subscriptionStatus?: SubscriptionStatus } = {};
    if (planParam && PLANS.includes(planParam as SubscriptionPlan)) where.subscriptionPlan = planParam as SubscriptionPlan;
    if (statusParam && STATUSES.includes(statusParam as SubscriptionStatus)) where.subscriptionStatus = statusParam as SubscriptionStatus;

    const recruiters = await prisma.recruiterProfile.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionEndDate: true,
        cancelAtPeriodEnd: true,
        stripeSubscriptionId: true,
        monthlyContactLimit: true,
        contactsUsedThisMonth: true,
        user: { select: { email: true } },
      },
      orderBy: { subscriptionEndDate: "desc" },
      take: 200,
    });

    const stats = await prisma.recruiterProfile.groupBy({
      by: ["subscriptionPlan"],
      _count: { id: true },
      where: { subscriptionPlan: { not: null } },
    });

    return NextResponse.json({
      recruiters,
      stats: stats.map((s) => ({ plan: s.subscriptionPlan, count: s._count.id })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
