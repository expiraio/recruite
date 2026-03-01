import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const bodySchema = z.object({ username: z.string().min(1).max(100).optional() });

type GitHubUser = {
  login: string;
  name: string | null;
  bio: string | null;
  blog: string | null;
  company: string | null;
  html_url: string;
};

export async function POST(request: Request) {
  try {
    const { session, profile } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    const ghAccount = userId ? await prisma.gitHubAccount.findUnique({ where: { userId } }) : null;
    let username: string | null = parsed.success ? (parsed.data.username ?? null) : null;
    if (!username?.trim() && ghAccount) username = ghAccount.login;
    if (!username?.trim() && profile.githubUrl) {
      const m = profile.githubUrl.trim().match(/github\.com\/([^/?#]+)/i);
      username = m ? m[1] : null;
    }
    if (!username?.trim()) {
      return NextResponse.json(
        { error: "username_required", message: "Indiquez un nom d'utilisateur ou connectez votre compte GitHub (lien dans le tableau de bord)." },
        { status: 400 }
      );
    }
    const trimmed = username.trim().replace(/^@/, "");
    const token = ghAccount?.accessToken ?? null;
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(trimmed)}`, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
    if (!res.ok) {
      if (res.status === 404) return NextResponse.json({ error: "Compte GitHub introuvable" }, { status: 404 });
      return NextResponse.json({ error: "Impossible de récupérer le profil GitHub" }, { status: 502 });
    }
    const gh = (await res.json()) as GitHubUser;
    const updates: Record<string, string | null> = {};
    if (gh.html_url) updates.githubUrl = gh.html_url;
    if (gh.bio?.trim()) updates.professionalSummary = gh.bio.trim();
    if (gh.blog?.trim()) {
      let url = gh.blog.trim();
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      updates.portfolioUrl = url;
    }
    if (gh.company?.trim()) updates.currentTitle = gh.company.trim();
    if (gh.name?.trim()) {
      const parts = gh.name.trim().split(/\s+/);
      if (parts.length >= 2) {
        updates.firstName = parts[0] ?? "";
        updates.lastName = parts.slice(1).join(" ");
      } else {
        updates.lastName = gh.name.trim();
      }
    }
    const existing = await prisma.candidateProfile.findUnique({ where: { id: profile.id } });
    const merged: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) continue;
      const current = existing ? (existing as Record<string, unknown>)[key] : undefined;
      if (current === undefined || current === null || String(current).trim() === "") {
        merged[key] = value;
      }
    }
    if (Object.keys(merged).length === 0) {
      return NextResponse.json({ message: "Aucune donnée à importer", profile: existing });
    }
    const updated = await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: merged,
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { profileCompleteness: completeness },
      });
      const withScore = await prisma.candidateProfile.findUnique({ where: { id: profile.id } });
      return NextResponse.json({ message: "Profil mis à jour", profile: withScore ?? updated });
    }
    return NextResponse.json({ message: "Profil mis à jour", profile: updated });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("GitHub sync error:", e);
    return NextResponse.json({ error: "Erreur lors de l'import GitHub" }, { status: 500 });
  }
}
