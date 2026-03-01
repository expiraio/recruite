import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { getCalendarAccount, createCalendarEvent } from "@/lib/calendar-service";

export async function GET() {
  try {
    const { session, profile: recruiterProfile } = await requireRecruiter();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const interviews = await prisma.interview.findMany({
      where: { recruiterProfileId: recruiterProfile.id },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
      },
      orderBy: { scheduledAt: "asc" },
    });
    return NextResponse.json(
      interviews.map((i) => ({
        id: i.id,
        candidateProfileId: i.candidateProfileId,
        candidate: i.candidate,
        scheduledAt: i.scheduledAt.toISOString(),
        endAt: i.endAt.toISOString(),
        durationMinutes: i.durationMinutes,
        title: i.title,
        status: i.status,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, profile: recruiterProfile } = await requireRecruiter();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const candidateProfileId = body.candidateProfileId as string | undefined;
    const scheduledAtParam = body.scheduledAt as string | undefined;
    const durationMinutes = typeof body.durationMinutes === "number" ? body.durationMinutes : 30;
    const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Entretien";
    if (!candidateProfileId || !scheduledAtParam) {
      return NextResponse.json(
        { error: "missing_params", message: "candidateProfileId et scheduledAt requis." },
        { status: 400 }
      );
    }
    const scheduledAt = new Date(scheduledAtParam);
    if (isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "invalid_date", message: "scheduledAt invalide." }, { status: 400 });
    }
    const endAt = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);
    const candidate = await prisma.candidateProfile.findUnique({
      where: { id: candidateProfileId },
      include: { user: { select: { email: true } } },
    });
    if (!candidate) {
      return NextResponse.json({ error: "candidate_not_found" }, { status: 404 });
    }
    const interview = await prisma.interview.create({
      data: {
        candidateProfileId,
        recruiterProfileId: recruiterProfile.id,
        scheduledAt,
        endAt,
        durationMinutes,
        title,
        status: "scheduled",
        createdByUserId: userId,
      },
    });
    const calendarAccount = await getCalendarAccount(userId);
    const attendeeEmail = candidate.user.email ?? undefined;
    if (calendarAccount && attendeeEmail) {
      const eventId = await createCalendarEvent(
        userId,
        calendarAccount.provider,
        title,
        scheduledAt,
        endAt,
        attendeeEmail
      );
      if (eventId) {
        await prisma.interview.update({
          where: { id: interview.id },
          data: { externalEventId: eventId },
        });
      }
    }
    return NextResponse.json({
      id: interview.id,
      candidateProfileId: interview.candidateProfileId,
      scheduledAt: interview.scheduledAt.toISOString(),
      endAt: interview.endAt.toISOString(),
      durationMinutes: interview.durationMinutes,
      title: interview.title,
      status: interview.status,
      calendarInviteSent: !!calendarAccount && !!attendeeEmail,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
