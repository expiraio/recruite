import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCalendarState } from "@/lib/calendar-state";

const MS_TOKEN = "https://login.microsoftonline.com/common/oauth2/v2.0/token";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const clientId = process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CALENDAR_CLIENT_SECRET;
  const redirectUri = `${baseUrl}/api/calendar/callback/outlook`;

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

  const tokenRes = await fetch(MS_TOKEN, {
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
      userId_provider: { userId: parsed.userId, provider: "outlook" },
    },
    create: {
      userId: parsed.userId,
      provider: "outlook",
      accessToken,
      refreshToken: data.refresh_token ?? null,
      expiresAt,
    },
    update: {
      accessToken,
      refreshToken: data.refresh_token ?? null,
      expiresAt,
    },
  });

  return NextResponse.redirect(
    `${baseUrl}/dashboard?calendar=connected&provider=outlook`
  );
}
