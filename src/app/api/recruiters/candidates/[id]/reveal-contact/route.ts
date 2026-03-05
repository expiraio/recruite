import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;
    const candidate = await prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
      include: { user: { select: { email: true } } },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    const existing = await prisma.recruiterRevealedContact.findUnique({
      where: {
        recruiterId_candidateId: { recruiterId: profile.id, candidateId },
      },
    });
    if (existing) {
      return NextResponse.json({
        email: candidate.user.email,
        phone: candidate.phone,
      });
    }

    const status = (profile as { subscriptionStatus?: string | null }).subscriptionStatus;
    const endDate = (profile as { subscriptionEndDate?: Date | null }).subscriptionEndDate;
    const now = new Date();
    if (status === "past_due") {
      return NextResponse.json(
        { error: "Payment failed. Please update your payment method in Plans to continue." },
        { status: 403 }
      );
    }
    if (status === "canceled" && endDate && endDate < now) {
      return NextResponse.json(
        { error: "Subscription ended. Please renew your plan to reveal contacts." },
        { status: 403 }
      );
    }
    const limit = profile.monthlyContactLimit;
    if (limit != null && profile.contactsUsedThisMonth >= limit) {
      return NextResponse.json(
        { error: "Monthly contact limit reached. Upgrade your plan." },
        { status: 403 }
      );
    }

    await prisma.$transaction([
      prisma.recruiterRevealedContact.create({
        data: { recruiterId: profile.id, candidateId },
      }),
      prisma.recruiterProfile.update({
        where: { id: profile.id },
        data: { contactsUsedThisMonth: { increment: 1 } },
      }),
    ]);

    return NextResponse.json({
      email: candidate.user.email,
      phone: candidate.phone,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la révélation du contact. Réessayez." }, { status: 500 });
  }
}
