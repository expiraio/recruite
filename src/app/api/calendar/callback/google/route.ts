import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCalendarState } from "@/lib/calendar-state";

const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const redirectUri = `${baseUrl}/api/calendar/callback/google`;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?calendar=error&message=${encodeURIComponent(error)}`
    );
  }
  if (!code || !state || !clientId || !clientSecret) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?calendar=error&message=missing_params`
    );
  }

  const parsed = verifyCalendarState(state);
  if (!parsed) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?calendar=error&message=invalid_state`
    );
  }

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const tokenRes = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?calendar=error&message=token_failed`
    );
  }

  const data = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  const accessToken = data.access_token;
  if (!accessToken) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?calendar=error&message=no_token`
    );
  }

  const expiresAt = data.expires_in
    ? new Date(Date.now() + data.expires_in * 1000)
    : null;

  await prisma.calendarAccount.upsert({
    where: {
      userId_provider: { userId: parsed.userId, provider: "google" },
    },
    create: {
      userId: parsed.userId,
      provider: "google",
      accessToken,
      refreshToken: data.refresh_token ?? null,
      expiresAt,
      primaryCalendarId: "primary",
    },
    update: {
      accessToken,
      refreshToken: data.refresh_token ?? null,
      expiresAt,
      primaryCalendarId: "primary",
    },
  });

  return NextResponse.redirect(
    `${baseUrl}/dashboard?calendar=connected&provider=google`
  );
}
