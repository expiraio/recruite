import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

function escapeHtml(s: unknown): string {
  if (s == null) return "";
  const t = String(s);
  return t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        candidateProfile: {
          include: {
            skills: { include: { skill: true } },
            experiences: true,
            education: true,
            certifications: true,
            projects: true,
          },
        },
        recruiterProfile: { include: { company: true } },
      },
    });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    const exportData = {
      exportedAt: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
      candidateProfile: user.candidateProfile
        ? {
            ...user.candidateProfile,
            passwordHash: undefined,
          }
        : null,
      recruiterProfile: user.recruiterProfile
        ? {
            ...user.recruiterProfile,
            passwordHash: undefined,
          }
        : null,
    };

    const format = request.nextUrl.searchParams.get("format");
    if (format === "pdf") {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Export données - CVthèque</title>
<style>body{font-family:sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;} h1{font-size:1.25rem;} pre{background:#f4f4f4;padding:1rem;overflow:auto;} @media print{body{margin:0;}}</style></head><body>
<h1>Export de vos données personnelles</h1>
<p>Généré le ${escapeHtml(exportData.exportedAt)}. Utilisez « Imprimer » puis « Enregistrer au format PDF » pour obtenir un PDF.</p>
<pre>${escapeHtml(JSON.stringify(exportData, null, 2))}</pre>
</body></html>`;
      return new NextResponse(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return NextResponse.json(exportData);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
