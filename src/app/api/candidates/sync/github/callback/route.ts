import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyGitHubState } from "@/lib/github-state";

const GITHUB_TOKEN = "https://github.com/login/oauth/access_token";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUri = `${baseUrl}/api/candidates/sync/github/callback`;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?github=error&message=${encodeURIComponent(error)}`
    );
  }
  if (!code || !state || !clientId || !clientSecret) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?github=error&message=missing_params`
    );
  }

  const parsed = verifyGitHubState(state);
  if (!parsed) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?github=error&message=invalid_state`
    );
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch(GITHUB_TOKEN, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: body.toString(),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?github=error&message=token_failed`
    );
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    scope?: string;
    token_type?: string;
  };
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?github=error&message=no_token`
    );
  }

  let githubId = "";
  let login = "";
  try {
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    });
    if (userRes.ok) {
      const user = (await userRes.json()) as { id?: number; login?: string };
      githubId = String(user.id ?? "");
      login = user.login ?? "";
    }
  } catch {
    // continue
  }

  await prisma.gitHubAccount.upsert({
    where: { userId: parsed.userId },
    create: {
      userId: parsed.userId,
      accessToken,
      githubId: githubId || "unknown",
      login: login || "unknown",
    },
    update: {
      accessToken,
      githubId: githubId || "unknown",
      login: login || "unknown",
    },
  });

  return NextResponse.redirect(`${baseUrl}/dashboard?github=connected`);
}
