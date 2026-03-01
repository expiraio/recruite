"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Printer, FileText, UserCircle, Sparkles, Copy, Check } from "lucide-react";
import { toast } from "sonner";

type Experience = {
  id: string;
  companyName: string;
  position: string;
  location?: string | null;
  startDate: string;
  endDate?: string | null;
  isCurrent: boolean;
  description?: string | null;
  achievements?: string[];
  technologiesUsed?: string[];
};

type Education = {
  id: string;
  institutionName: string;
  degree?: string | null;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent: boolean;
  description?: string | null;
};

type SkillItem = { skill: { name: string }; yearsOfExperience?: number | string | null };
type Certification = { id: string; name: string; issuingOrganization?: string | null; issueDate?: string | null };
type Project = { id: string; name: string; description?: string | null; technologiesUsed?: string[] };

type Profile = {
  firstName: string | null;
  lastName: string | null;
  profilePhotoUrl?: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  currentTitle: string | null;
  yearsOfExperience: number | null;
  professionalSummary: string | null;
  bio?: string | null;
  experiences?: Experience[];
  education?: Education[];
  skills?: SkillItem[];
  certifications?: Certification[];
  projects?: Project[];
};

function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

export default function CvPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiSummaryOpen, setAiSummaryOpen] = useState(false);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiSummaryText, setAiSummaryText] = useState<string | null>(null);
  const [aiSummaryCopied, setAiSummaryCopied] = useState(false);

  useEffect(() => {
    fetch("/api/candidates/profile")
      .then((r) => {
        if (!r.ok) throw new Error("Profil non chargé");
        return r.json();
      })
      .then(setProfile)
      .catch(() => setError("Impossible de charger le profil."))
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    window.print();
  };

  async function handleImproveSummaryWithAi() {
    setAiSummaryLoading(true);
    setAiSummaryText(null);
    setAiSummaryOpen(true);
    try {
      const res = await fetch("/api/candidates/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "summary" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible. Vérifiez que l'assistant IA est configuré.");
        setAiSummaryOpen(false);
        return;
      }
      if (data.summary) {
        setAiSummaryText(data.summary);
      } else {
        toast.error("Aucun résumé généré.");
      }
    } finally {
      setAiSummaryLoading(false);
    }
  }

  function copyAiSummary() {
    if (!aiSummaryText) return;
    navigator.clipboard.writeText(aiSummaryText).then(() => {
      setAiSummaryCopied(true);
      toast.success("Résumé copié.");
      setTimeout(() => setAiSummaryCopied(false), 2000);
    });
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
        <div className="mb-6 shrink-0">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            Mon CV généré
          </h1>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Généré depuis votre profil CVthèque.
          </p>
        </div>
        <Card className="flex min-h-[320px] flex-1 items-center justify-center rounded-2xl border-[var(--card-border)]">
          <CardContent className="flex flex-col items-center gap-4 py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
            <p className="text-sm text-[var(--muted-foreground)]">Chargement de votre CV…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
        <nav className="mb-4 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" aria-label="Fil d'Ariane">
          <Link href="/dashboard" className="hover:text-[var(--foreground)]">Tableau de bord</Link>
          <span aria-hidden>/</span>
          <span className="text-[var(--foreground)]">Mon CV</span>
        </nav>
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)]">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]">
              <FileText className="h-8 w-8 text-[var(--muted-foreground)]" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Profil incomplet</h2>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              {error ?? "Complétez votre profil pour générer votre CV."}
            </p>
            <Button asChild className="mt-6 gap-2 rounded-full" size="lg">
              <Link href="/dashboard/profile">
                <UserCircle className="h-4 w-4" />
                Compléter mon profil
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Candidat";
  const contactLines: string[] = [];
  if (profile.phone) contactLines.push(profile.phone);
  if (profile.location) contactLines.push(profile.location);
  if (profile.linkedinUrl) contactLines.push(profile.linkedinUrl);
  if (profile.githubUrl) contactLines.push(profile.githubUrl);
  if (profile.portfolioUrl) contactLines.push(profile.portfolioUrl);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
      <nav className="mb-4 flex items-center gap-2 text-sm text-[var(--muted-foreground)] print:hidden" aria-label="Fil d'Ariane">
        <Link href="/dashboard" className="hover:text-[var(--foreground)]">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/profile" className="hover:text-[var(--foreground)]">Mon profil</Link>
        <span aria-hidden>/</span>
        <span className="text-[var(--foreground)]">Mon CV</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            <FileText className="h-7 w-7 text-[var(--primary)]" />
            Mon CV généré
          </h1>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Généré depuis votre profil. Imprimez ou enregistrez en PDF pour le partager.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handlePrint} className="gap-2 rounded-full" size="lg">
            <Printer className="h-4 w-4" />
            Imprimer / Enregistrer en PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleImproveSummaryWithAi}
            disabled={aiSummaryLoading}
            className="gap-2 rounded-full"
            size="sm"
          >
            {aiSummaryLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
            ) : (
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
            )}
            Améliorer mon résumé (IA)
          </Button>
          <Button variant="outline" asChild className="rounded-full" size="sm">
            <Link href="/dashboard/profile">
              <UserCircle className="h-4 w-4" />
              Compléter mon profil
            </Link>
          </Button>
        </div>
      </div>

      <Card className="card-lift overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)] print:border-0 print:shadow-none" id="cv-print-area">
        <CardContent className="p-0">
          <div className="bg-[var(--card)] p-6 text-[var(--foreground)] sm:p-8 print:bg-white print:p-6">
            {/* En-tête */}
            <header className="border-b border-[var(--border)] pb-5">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">{fullName}</h2>
              {profile.currentTitle && (
                <p className="mt-1 text-lg text-[var(--muted-foreground)]">{profile.currentTitle}</p>
              )}
              {profile.yearsOfExperience != null && (
                <p className="text-sm text-[var(--muted-foreground)]">
                  {profile.yearsOfExperience} an{profile.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
                </p>
              )}
              {contactLines.length > 0 && (
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  {contactLines.join(" · ")}
                </p>
              )}
            </header>

            {/* Résumé */}
            {(profile.professionalSummary || profile.bio) && (
              <section className="mt-5">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Résumé
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                  {profile.professionalSummary?.trim() || profile.bio?.trim() || ""}
                </p>
              </section>
            )}

            {/* Expériences */}
            {profile.experiences && profile.experiences.length > 0 && (
              <section className="mt-6">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Expériences
                </h3>
                <ul className="mt-3 space-y-4">
                  {profile.experiences.map((exp) => (
                    <li key={exp.id} className="rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-4 print:border-0 print:bg-transparent print:p-0">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-semibold text-[var(--foreground)]">{exp.position}</span>
                        <span className="text-sm text-[var(--muted-foreground)]">
                          {formatDate(exp.startDate)}
                          {exp.isCurrent ? " – En poste" : exp.endDate ? ` – ${formatDate(exp.endDate)}` : ""}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">{exp.companyName}</p>
                      {exp.location && (
                        <p className="text-xs text-[var(--muted-foreground)]">{exp.location}</p>
                      )}
                      {(exp.description || (exp.achievements && exp.achievements.length > 0)) && (
                        <div className="mt-2 text-sm text-[var(--foreground)]">
                          {exp.description && <p className="whitespace-pre-wrap">{exp.description}</p>}
                          {exp.achievements && exp.achievements.length > 0 && (
                            <ul className="mt-1 list-inside list-disc space-y-0.5">
                              {exp.achievements.map((a, i) => (
                                <li key={i}>{a}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                      {exp.technologiesUsed && exp.technologiesUsed.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 print:gap-1">
                          {exp.technologiesUsed.map((tech) => (
                            <span key={tech} className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-xs font-medium text-[var(--secondary-foreground)] print:rounded-none print:bg-transparent print:px-0">
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Formations */}
            {profile.education && profile.education.length > 0 && (
              <section className="mt-6">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Formation
                </h3>
                <ul className="mt-3 space-y-3">
                  {profile.education.map((edu) => (
                    <li key={edu.id} className="rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-semibold text-[var(--foreground)]">{edu.institutionName}</span>
                        <span className="text-sm text-[var(--muted-foreground)]">
                          {edu.startDate && formatDate(edu.startDate)}
                          {edu.endDate && ` – ${formatDate(edu.endDate)}`}
                        </span>
                      </div>
                      {(edu.degree || edu.fieldOfStudy) && (
                        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                          {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Compétences */}
            {profile.skills && profile.skills.length > 0 && (
              <section className="mt-6">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Compétences
                </h3>
                <div className="mt-2 flex flex-wrap gap-2 print:contents">
                  {profile.skills.map((s) => {
                    const name = s.skill?.name ?? "";
                    if (!name) return null;
                    return (
                      <span key={s.skill?.name ?? ""} className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--secondary-foreground)] print:rounded-none print:bg-transparent print:px-0 print:py-0">
                        {name}
                      </span>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Certifications */}
            {profile.certifications && profile.certifications.length > 0 && (
              <section className="mt-6">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Certifications
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-[var(--foreground)]">
                  {profile.certifications.map((c) => (
                    <li key={c.id} className="list-inside list-disc">
                      {c.name}
                      {c.issuingOrganization && ` (${c.issuingOrganization})`}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Projets */}
            {profile.projects && profile.projects.length > 0 && (
              <section className="mt-6">
                <h3 className="border-l-2 border-[var(--primary)] pl-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Projets
                </h3>
                <ul className="mt-3 space-y-2">
                  {profile.projects.map((p) => (
                    <li key={p.id} className="rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0">
                      <span className="font-medium text-[var(--foreground)]">{p.name}</span>
                      {p.description && (
                        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{p.description}</p>
                      )}
                      {p.technologiesUsed && p.technologiesUsed.length > 0 && (
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          {p.technologiesUsed.join(" · ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="mt-8 text-center text-xs text-[var(--muted-foreground)] print:mt-6">
              CV généré depuis mon profil CVthèque
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={aiSummaryOpen} onOpenChange={setAiSummaryOpen} title="Résumé suggéré par l'IA">
        <div className="space-y-4">
          {aiSummaryLoading ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              <p className="text-sm text-[var(--muted-foreground)]">Génération en cours…</p>
            </div>
          ) : aiSummaryText ? (
            <>
              <p className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-4 text-sm text-[var(--foreground)]">
                {aiSummaryText}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={copyAiSummary} className="gap-2 rounded-full" size="sm">
                  {aiSummaryCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {aiSummaryCopied ? "Copié" : "Copier"}
                </Button>
                <Button variant="outline" asChild className="rounded-full" size="sm">
                  <Link href="/dashboard/profile" onClick={() => setAiSummaryOpen(false)}>
                    <UserCircle className="h-4 w-4" />
                    Aller à Mon profil pour l&apos;ajouter
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">Aucun résumé généré. Complétez votre profil pour obtenir une suggestion.</p>
          )}
        </div>
      </Dialog>
    </div>
  );
}
