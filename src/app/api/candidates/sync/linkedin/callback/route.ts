import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyLinkedInState } from "@/lib/linkedin-state";

const LINKEDIN_TOKEN = "https://www.linkedin.com/oauth/v2/accessToken";
const LINKEDIN_USERINFO = "https://api.linkedin.com/v2/userinfo";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  const redirectUri = `${baseUrl}/api/candidates/sync/linkedin/callback`;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?linkedin=error&message=${encodeURIComponent(error)}`
    );
  }
  if (!code || !state || !clientId || !clientSecret) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?linkedin=error&message=missing_params`
    );
  }

  const parsed = verifyLinkedInState(state);
  if (!parsed) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?linkedin=error&message=invalid_state`
    );
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const tokenRes = await fetch(LINKEDIN_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?linkedin=error&message=token_failed`
    );
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?linkedin=error&message=no_token`
    );
  }

  const expiresAt = tokenData.expires_in
    ? new Date(Date.now() + tokenData.expires_in * 1000)
    : null;

  let linkedInId = "";
  try {
    const userRes = await fetch(LINKEDIN_USERINFO, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (userRes.ok) {
      const userInfo = (await userRes.json()) as { sub?: string };
      linkedInId = userInfo.sub ?? "";
    }
  } catch {
    // continue without sub
  }

  await prisma.linkedInAccount.upsert({
    where: { userId: parsed.userId },
    create: {
      userId: parsed.userId,
      accessToken,
      refreshToken: tokenData.refresh_token ?? null,
      expiresAt,
      linkedInId: linkedInId || "unknown",
    },
    update: {
      accessToken,
      refreshToken: tokenData.refresh_token ?? null,
      expiresAt,
      linkedInId: linkedInId || "unknown",
    },
  });

  return NextResponse.redirect(
    `${baseUrl}/dashboard?linkedin=connected`
  );
}
