import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { CandidateProfileActions } from "@/components/dashboard/CandidateProfileActions";
import { CandidateProfileSidebar } from "@/components/dashboard/CandidateProfileSidebar";
import { RecordProfileView } from "@/components/dashboard/RecordProfileView";
import { SimilarProfilesBlock } from "@/components/dashboard/SimilarProfilesBlock";
import { MatchReelBlock } from "@/components/dashboard/MatchReelBlock";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function CandidateProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter" || !session?.user) notFound();

  const { id } = await params;
  const profile = await prisma.candidateProfile.findFirst({
    where: { id, status: "active" },
    include: {
      skills: { include: { skill: true } },
      experiences: true,
      education: true,
      certifications: true,
      projects: true,
    },
  });
  if (!profile) notFound();

  let initialRevealed: { email: string; phone: string | null } | null = null;
  const userId = (session.user as { id?: string }).id;
  if (userId) {
    const recruiterProfile = await prisma.recruiterProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (recruiterProfile) {
      const [revealed, user] = await Promise.all([
        prisma.recruiterRevealedContact.findUnique({
          where: {
            recruiterId_candidateId: { recruiterId: recruiterProfile.id, candidateId: profile.id },
          },
        }),
        prisma.user.findUnique({
          where: { id: profile.userId },
          select: { email: true },
        }),
      ]);
      if (revealed) {
        initialRevealed = { email: user?.email ?? "", phone: profile.phone };
      }
    }
  }

  return (
    <div className="animate-fade-in">
      <RecordProfileView candidateId={profile.id} />
      <Link
        href="/dashboard/search"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline transition-colors"
      >
        <span aria-hidden>←</span> Retour à la recherche
      </Link>
      <div className="flex flex-col gap-6 lg:flex-row">
        <CandidateProfileSidebar candidateId={profile.id} className="lg:w-[280px]" />
        <div className="min-w-0 flex-1">
      <Card className="overflow-hidden border-[var(--border)] shadow-[var(--shadow-sm)] rounded-2xl">
        <CardContent className="p-6 lg:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          {profile.firstName} {profile.lastName}
        </h1>
        {profile.currentTitle && (
          <p className="mt-1 text-[var(--muted-foreground)] font-medium">{profile.currentTitle}</p>
        )}
        {profile.location && (
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{profile.location}</p>
        )}
        {(profile.yearsOfExperience != null || profile.seniority) && (
          <p className="text-sm text-[var(--muted-foreground)]">
            {profile.yearsOfExperience != null && (
              <span>{profile.yearsOfExperience} an{profile.yearsOfExperience > 1 ? "s" : ""} d’expérience</span>
            )}
            {profile.yearsOfExperience != null && profile.seniority && " · "}
            {profile.seniority && (
              <span>
                {{
                  internship: "Stage",
                  entry: "Débutant",
                  associate: "Associé",
                  mid_senior: "Confirmé / Senior",
                  director: "Directeur",
                  executive: "Direction",
                }[profile.seniority] ?? profile.seniority}
              </span>
            )}
          </p>
        )}
        {profile.cvFileUrl && (
          <p className="mt-4">
            <Button variant="secondary" size="sm" asChild className="rounded-full">
              <a href={profile.cvFileUrl} target="_blank" rel="noopener noreferrer">
                Télécharger le CV
              </a>
            </Button>
          </p>
        )}

        <CandidateProfileActions
          candidateId={profile.id}
          candidateUserId={profile.userId}
          candidateFirstName={profile.firstName}
          candidateLastName={profile.lastName}
          candidateTitle={profile.currentTitle}
          initialRevealed={initialRevealed}
        />

        <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-[var(--muted)]/30" />}>
          <MatchReelBlock candidateId={profile.id} />
        </Suspense>

        <SimilarProfilesBlock candidateId={profile.id} />

        {profile.professionalSummary && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Résumé</h2>
            <p className="mt-3 whitespace-pre-wrap text-[var(--muted-foreground)] leading-relaxed">
              {profile.professionalSummary}
            </p>
          </section>
        )}

        {profile.skills?.length > 0 && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Compétences</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((cs: { skill: { id: string; name: string } }) => (
                <span key={cs.skill.id} className="rounded-full bg-[var(--secondary)] px-3 py-1.5 text-sm font-medium text-[var(--secondary-foreground)]">
                  {cs.skill.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {profile.experiences?.length > 0 && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Expérience</h2>
            <ul className="mt-3 space-y-4">
              {profile.experiences.map((exp: { id: string; position: string; companyName: string; startDate: Date; endDate: Date | null; isCurrent: boolean; description: string | null }) => (
                <li key={exp.id} className="border-l-2 border-[var(--primary)]/30 pl-4 py-0.5">
                  <p className="font-medium text-[var(--foreground)]">
                    {exp.position} @ {exp.companyName}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {new Date(exp.startDate).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}
                    {" — "}
                    {exp.isCurrent || !exp.endDate
                      ? "Aujourd’hui"
                      : new Date(exp.endDate).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}
                  </p>
                  {exp.description && (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">{exp.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile.education?.length > 0 && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Formation</h2>
            <ul className="mt-3 space-y-2">
              {profile.education.map((edu: { id: string; institutionName: string; degree: string | null }) => (
                <li key={edu.id}>
                  <p className="font-medium text-[var(--foreground)]">{edu.institutionName}</p>
                  {edu.degree && <p className="text-sm text-[var(--muted-foreground)]">{edu.degree}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile.certifications?.length > 0 && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Certifications</h2>
            <ul className="mt-2 space-y-2">
              {profile.certifications.map((cert: { id: string; name: string; issuingOrganization: string | null; credentialUrl: string | null }) => (
                <li key={cert.id}>
                  <p className="font-medium ">{cert.name}</p>
                  {cert.issuingOrganization && <p className="text-sm text-[var(--muted)]">{cert.issuingOrganization}</p>}
                  {cert.credentialUrl && (
                    <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                      Vérifier
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile.projects?.length > 0 && (
          <section className="mt-8 pt-8 border-t border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--foreground)] tracking-tight">Projets</h2>
            <ul className="mt-2 space-y-4">
              {profile.projects.map((proj: { id: string; name: string; description: string | null; projectUrl: string | null; githubUrl: string | null; technologiesUsed: string[] }) => (
                <li key={proj.id} className="border-l-2 border-primary/30 pl-4">
                  <p className="font-medium ">{proj.name}</p>
                  {proj.description && <p className="text-sm text-[var(--muted-foreground)]">{proj.description}</p>}
                  <div className="mt-1 flex flex-wrap gap-2">
                    {proj.projectUrl && (
                      <a href={proj.projectUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Projet</a>
                    )}
                    {proj.githubUrl && (
                      <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary underline-offset-4 hover:underline">GitHub</a>
                    )}
                  </div>
                  {proj.technologiesUsed?.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {proj.technologiesUsed.map((t: string) => (
                        <span key={t} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{t}</span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-8 pt-6 text-sm text-[var(--muted-foreground)] border-t border-[var(--border)]">
          Révéler le contact pour afficher l&apos;email et le téléphone du candidat (utilise un crédit mensuel).
        </p>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}
