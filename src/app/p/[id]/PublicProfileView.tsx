"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TIMEZONE_OPTIONS, getTimezoneOffsetLabel } from "@/lib/timezones";

type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  currentTitle: string | null;
  location: string | null;
  timezone?: string | null;
  yearsOfExperience: number | null;
  dailyRateMin?: number | null;
  dailyRateMax?: number | null;
  openToMissions?: boolean;
  openToMissionsNote?: string | null;
  preferredCurrency?: string | null;
  professionalSummary: string | null;
  profilePhotoUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  cvFileUrl: string | null;
  cvFileName: string | null;
  skills?: { skill: { id: string; name: string } }[];
  experiences?: { id: string; position: string; companyName: string; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }[];
  education?: { id: string; institutionName: string; degree: string | null }[];
  certifications?: { id: string; name: string; issuingOrganization: string | null }[];
  projects?: { id: string; name: string; description: string | null; projectUrl: string | null; githubUrl: string | null }[];
  languages?: { id: string; language: { id: string; name: string }; proficiencyLevel: string | null }[];
};

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
      <CardContent className="p-6">
        <h2 className="section-title text-[var(--foreground)]">{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

export function PublicProfileView({ profile }: { profile: Profile }) {
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const headline = profile.currentTitle ?? (profile.yearsOfExperience != null
    ? `${profile.yearsOfExperience} an${profile.yearsOfExperience > 1 ? "s" : ""} d'expérience`
    : null);

  return (
    <div className="space-y-4">
      {/* Cover + profile card (LinkedIn-style) */}
      <Card className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] p-0">
        {/* Cover banner */}
        <div
          className="h-32 w-full bg-[var(--primary)]"
          style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)",
          }}
        />
        <CardContent className="relative px-6 pb-6 pt-0">
          <div className="-mt-14 flex flex-wrap items-end gap-4">
            <div className="flex h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-[var(--card)] bg-[var(--muted)] shadow-[var(--shadow)]">
              {profile.profilePhotoUrl ? (
                <img src={profile.profilePhotoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-[var(--muted-foreground)]">
                  {fullName.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                {fullName || "Profil"}
              </h1>
              {headline && (
                <p className="mt-0.5 text-[var(--muted-foreground)]">{headline}</p>
              )}
              {profile.location && (
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{profile.location}</p>
              )}
              {profile.timezone && (
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                  Fuseau : {TIMEZONE_OPTIONS.find((o) => o.value === profile.timezone)?.label ?? getTimezoneOffsetLabel(profile.timezone)}
                </p>
              )}
              {(profile.dailyRateMin != null || profile.dailyRateMax != null) && (
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                  TJM : {[profile.dailyRateMin != null ? `${profile.dailyRateMin} €/j` : "", profile.dailyRateMax != null ? `${profile.dailyRateMax} €/j` : ""].filter(Boolean).join(" – ")}
                </p>
              )}
              {profile.openToMissions && (
                <p className="mt-1 text-sm">
                  <span className="inline-flex items-center rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 font-medium text-[var(--primary)]">
                    Ouvert aux missions{profile.openToMissionsNote ? ` — ${profile.openToMissionsNote}` : ""}
                  </span>
                </p>
              )}
              {profile.preferredCurrency && (
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Devise : {profile.preferredCurrency}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.linkedinUrl && (
                  <Button variant="outline" size="sm" asChild className="border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--secondary)]">
                    <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">LinkedIn</a>
                  </Button>
                )}
                {profile.githubUrl && (
                  <Button variant="outline" size="sm" asChild className="border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--secondary)]">
                    <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
                  </Button>
                )}
                {profile.portfolioUrl && (
                  <Button variant="outline" size="sm" asChild className="border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--secondary)]">
                    <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer">Portfolio</a>
                  </Button>
                )}
                {profile.cvFileUrl && (
                  <Button size="sm" asChild className="bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]">
                    <a href={profile.cvFileUrl} target="_blank" rel="noopener noreferrer">
                      Télécharger le CV
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {profile.professionalSummary && (
        <SectionCard title="À propos">
          <p className="whitespace-pre-wrap text-[var(--muted-foreground)] leading-relaxed">
            {profile.professionalSummary}
          </p>
        </SectionCard>
      )}

      {profile.skills?.length ? (
        <SectionCard title="Compétences">
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((cs) => (
              <span key={cs.skill.id} className="rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                {cs.skill.name}
              </span>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {profile.languages?.length ? (
        <SectionCard title="Langues">
          <div className="flex flex-wrap gap-2">
            {profile.languages.map((cl) => (
              <span key={cl.id} className="rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                {cl.language.name}
                {cl.proficiencyLevel && (
                  <span className="ml-1.5 font-normal text-[var(--muted-foreground)]">
                    ({cl.proficiencyLevel === "beginner" ? "Débutant" : cl.proficiencyLevel === "intermediate" ? "Intermédiaire" : cl.proficiencyLevel === "advanced" ? "Avancé" : cl.proficiencyLevel === "expert" ? "Expert" : cl.proficiencyLevel})
                  </span>
                )}
              </span>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {profile.experiences?.length ? (
        <SectionCard title="Expérience">
          <ul className="space-y-4">
            {profile.experiences.map((exp) => (
              <li key={exp.id} className="border-l-2 border-[var(--primary)]/30 pl-4">
                <p className="font-medium text-[var(--foreground)]">{exp.position} — {exp.companyName}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {new Date(exp.startDate).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}
                  {" — "}
                  {exp.isCurrent || !exp.endDate ? "Aujourd'hui" : new Date(exp.endDate).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}
                </p>
                {exp.description && <p className="mt-1 text-sm text-[var(--muted-foreground)]">{exp.description}</p>}
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      {profile.education?.length ? (
        <SectionCard title="Formation">
          <ul className="space-y-2">
            {profile.education.map((edu) => (
              <li key={edu.id}>
                <p className="font-medium text-[var(--foreground)]">{edu.institutionName}</p>
                {edu.degree && <p className="text-sm text-[var(--muted-foreground)]">{edu.degree}</p>}
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      {profile.certifications?.length ? (
        <SectionCard title="Certifications">
          <ul className="space-y-2">
            {profile.certifications.map((cert) => (
              <li key={cert.id}>
                <p className="font-medium text-[var(--foreground)]">{cert.name}</p>
                {cert.issuingOrganization && <p className="text-sm text-[var(--muted-foreground)]">{cert.issuingOrganization}</p>}
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      {profile.projects?.length ? (
        <SectionCard title="Projets">
          <ul className="space-y-4">
            {profile.projects.map((proj) => (
              <li key={proj.id} className="border-l-2 border-[var(--primary)]/30 pl-4">
                <p className="font-medium text-[var(--foreground)]">{proj.name}</p>
                {proj.description && <p className="text-sm text-[var(--muted-foreground)]">{proj.description}</p>}
                <div className="mt-1 flex flex-wrap gap-2">
                  {proj.projectUrl && <a href={proj.projectUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--primary)] hover:underline">Projet</a>}
                  {proj.githubUrl && <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--primary)] hover:underline">GitHub</a>}
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}
    </div>
  );
}
