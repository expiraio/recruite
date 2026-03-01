import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCalendarAccount, cancelCalendarEvent } from "@/lib/calendar-service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const uid = (session.user as { id?: string }).id;
  const [interview, recruiterProfile, candidateProfile] = await Promise.all([
    prisma.interview.findUnique({
      where: { id },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        recruiter: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    uid ? prisma.recruiterProfile.findFirst({ where: { userId: uid }, select: { id: true } }) : null,
    uid ? prisma.candidateProfile.findFirst({ where: { userId: uid }, select: { id: true } }) : null,
  ]);
  if (!interview) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const isRecruiter = recruiterProfile?.id === interview.recruiterProfileId;
  const isCandidate = candidateProfile?.id === interview.candidateProfileId;
  if (!isRecruiter && !isCandidate) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({
    id: interview.id,
    candidateProfileId: interview.candidateProfileId,
    recruiterProfileId: interview.recruiterProfileId,
    scheduledAt: interview.scheduledAt.toISOString(),
    endAt: interview.endAt.toISOString(),
    durationMinutes: interview.durationMinutes,
    title: interview.title,
    status: interview.status,
    candidate: interview.candidate,
    recruiter: interview.recruiter,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const uid = (session.user as { id?: string }).id;
  const { id } = await params;
  const [interview, recruiterProfile] = await Promise.all([
    prisma.interview.findUnique({ where: { id } }),
    uid ? prisma.recruiterProfile.findFirst({ where: { userId: uid }, select: { id: true } }) : null,
  ]);
  if (!interview) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const isRecruiter = recruiterProfile?.id === interview.recruiterProfileId;
  if (!isRecruiter) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const status = body.status as string | undefined;
  if (status === "cancelled" && interview.externalEventId) {
    const calendarAccount = await getCalendarAccount(uid!);
    if (calendarAccount) {
      await cancelCalendarEvent(uid!, calendarAccount.provider, interview.externalEventId);
    }
  }
  const validStatus = status === "cancelled" || status === "completed" || status === "no_show";
  const updated = validStatus
    ? await prisma.interview.update({
        where: { id },
        data: { status: status as "cancelled" | "completed" | "no_show" },
      })
    : interview;
  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    scheduledAt: updated.scheduledAt.toISOString(),
    endAt: updated.endAt.toISOString(),
  });
}
