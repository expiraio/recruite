import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/public/candidate-share/[token]
 * Return read-only candidate profile summary for a valid share token (no auth).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });

    const link = await prisma.candidateShareLink.findUnique({
      where: { token },
      include: {
        candidate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
            location: true,
            yearsOfExperience: true,
            seniority: true,
            professionalSummary: true,
            bio: true,
            linkedinUrl: true,
            githubUrl: true,
            portfolioUrl: true,
            profilePhotoUrl: true,
            skills: { include: { skill: { select: { name: true, category: true } } } },
            experiences: {
              orderBy: { startDate: "desc" },
              take: 15,
              select: {
                id: true,
                companyName: true,
                position: true,
                startDate: true,
                endDate: true,
                description: true,
                location: true,
              },
            },
            education: {
              orderBy: { startDate: "desc" },
              take: 10,
              select: {
                id: true,
                institutionName: true,
                degree: true,
                fieldOfStudy: true,
                startDate: true,
                endDate: true,
              },
            },
          },
        },
        application: {
          select: {
            id: true,
            pipelineStage: true,
            jobOffer: { select: { title: true }, include: { company: { select: { companyName: true } } } },
          },
        },
      },
    });

    if (!link) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });
    if (link.expiresAt < new Date()) return NextResponse.json({ error: "Link expired" }, { status: 410 });

    const c = link.candidate;
    const seniorityLabels: Record<string, string> = {
      internship: "Stage",
      entry: "Débutant",
      associate: "Associé",
      mid_senior: "Confirmé / Senior",
      director: "Directeur",
      executive: "Direction",
    };

    return NextResponse.json({
      candidate: {
        id: c.id,
        firstName: c.firstName,
        lastName: c.lastName,
        currentTitle: c.currentTitle,
        location: c.location,
        yearsOfExperience: c.yearsOfExperience,
        seniority: c.seniority ? (seniorityLabels[c.seniority] ?? c.seniority) : null,
        professionalSummary: c.professionalSummary,
        bio: c.bio,
        linkedinUrl: c.linkedinUrl,
        githubUrl: c.githubUrl,
        portfolioUrl: c.portfolioUrl,
        profilePhotoUrl: c.profilePhotoUrl,
        skills: c.skills.map((s) => ({ name: s.skill.name, category: s.skill.category })),
        experiences: c.experiences.map((e) => ({
          id: e.id,
          companyName: e.companyName,
          position: e.position,
          startDate: e.startDate,
          endDate: e.endDate,
          description: e.description,
          location: e.location,
        })),
        education: c.education.map((ed) => ({
          id: ed.id,
          institutionName: ed.institutionName,
          degree: ed.degree,
          fieldOfStudy: ed.fieldOfStudy,
          startDate: ed.startDate,
          endDate: ed.endDate,
        })),
      },
      applicationContext: link.application
        ? {
            jobTitle: link.application.jobOffer.title,
            companyName: link.application.jobOffer.company?.companyName ?? null,
            pipelineStage: link.application.pipelineStage,
          }
        : null,
      expiresAt: link.expiresAt,
    });
  } catch (e) {
    return NextResponse.json({ error: "Erreur lors du chargement du profil partagé. Réessayez." }, { status: 500 });
  }
}
