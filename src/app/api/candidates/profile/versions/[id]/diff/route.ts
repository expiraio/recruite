import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { buildProfileSnapshot } from "@/lib/profile-version";

const FIELD_LABELS: Record<string, string> = {
  firstName: "Prénom",
  lastName: "Nom",
  phone: "Téléphone",
  location: "Localisation",
  linkedinUrl: "LinkedIn",
  githubUrl: "GitHub",
  portfolioUrl: "Portfolio",
  currentTitle: "Poste actuel",
  yearsOfExperience: "Années d'expérience",
  availability: "Disponibilité",
  workMode: "Mode de travail",
  expectedSalaryMin: "Salaire min",
  expectedSalaryMax: "Salaire max",
  bio: "Bio",
  professionalSummary: "Résumé pro",
  status: "Statut",
};

function formatVal(v: unknown): string {
  if (v == null) return "—";
  if (typeof v === "boolean") return v ? "Oui" : "Non";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const version = await prisma.candidateProfileVersion.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!version) return NextResponse.json({ error: "Version introuvable." }, { status: 404 });
    const current = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
    });
    if (!current) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    const snapshot = version.snapshot as Record<string, unknown>;
    const currentSnapshot = buildProfileSnapshot(current) as Record<string, unknown>;
    const changes: { field: string; fieldLabel: string; from: unknown; to: unknown }[] = [];
    const keys = Object.keys(snapshot);
    for (const field of keys) {
      const from = snapshot[field];
      const to = currentSnapshot[field];
      if (JSON.stringify(from) !== JSON.stringify(to)) {
        changes.push({
          field,
          fieldLabel: FIELD_LABELS[field] ?? field,
          from,
          to,
        });
      }
    }
    return NextResponse.json({
      versionId: version.id,
      versionCreatedAt: version.createdAt.toISOString(),
      changes: changes.map((c) => ({
        ...c,
        fromLabel: formatVal(c.from),
        toLabel: formatVal(c.to),
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
