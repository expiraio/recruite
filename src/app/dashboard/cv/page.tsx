"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BackLink } from "@/components/dashboard/BackLink";
import { Printer, FileText, UserCircle, Sparkles, Copy, Check, Phone, MapPin, Linkedin, Github, Globe, LayoutTemplate } from "lucide-react";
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
  const [errorIsProfileMissing, setErrorIsProfileMissing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [aiSummaryOpen, setAiSummaryOpen] = useState(false);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiSummaryText, setAiSummaryText] = useState<string | null>(null);
  const [aiSummaryCopied, setAiSummaryCopied] = useState(false);

  useEffect(() => {
    fetch("/api/candidates/profile")
      .then((r) => {
        if (r.status === 404) {
          setErrorIsProfileMissing(true);
          setError(null);
          return null;
        }
        if (!r.ok) throw new Error("Profil non chargé");
        return r.json();
      })
      .then((data) => {
        if (data !== null) {
          setProfile(data);
          setError(null);
          setErrorIsProfileMissing(false);
        }
      })
      .catch(() => {
        setError("Impossible de charger le profil.");
        setErrorIsProfileMissing(false);
      })
      .finally(() => setLoading(false));
  }, []);

  function retryLoad() {
    setRetrying(true);
    setError(null);
    setErrorIsProfileMissing(false);
    setLoading(true);
    fetch("/api/candidates/profile")
      .then((r) => {
        if (r.status === 404) {
          setErrorIsProfileMissing(true);
          setError(null);
          return null;
        }
        if (!r.ok) throw new Error("Profil non chargé");
        return r.json();
      })
      .then((data) => {
        if (data !== null) {
          setProfile(data);
          setError(null);
          setErrorIsProfileMissing(false);
        }
      })
      .catch(() => {
        setError("Impossible de charger le profil.");
        setErrorIsProfileMissing(false);
      })
      .finally(() => {
        setLoading(false);
        setRetrying(false);
      });
  }

  const handlePrint = useCallback(() => {
    if (!profile) return;
    const prevTitle = document.title;
    const first = (profile.firstName ?? "").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "prenom";
    const last = (profile.lastName ?? "").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "nom";
    document.title = `CV_${first}_${last}.pdf`;
    window.print();
    const restore = () => { document.title = prevTitle; window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore);
    setTimeout(restore, 2000);
  }, [profile]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        if (profile) { e.preventDefault(); handlePrint(); }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [profile, handlePrint]);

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
        toast.error(data.error ?? "Génération indisponible. Configurez Ollama (OLLAMA_BASE_URL) pour activer l'assistant IA.");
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

  async function applyAiSummaryToProfile() {
    if (!aiSummaryText?.trim() || !profile) return;
    try {
      const res = await fetch("/api/candidates/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalSummary: aiSummaryText.trim() }),
      });
      if (!res.ok) throw new Error("Erreur");
      const updated = await res.json();
      setProfile(updated);
      setAiSummaryOpen(false);
      setAiSummaryText(null);
      toast.success("Résumé appliqué à votre profil. Il apparaîtra sur Mon CV.");
    } catch {
      toast.error("Impossible d'enregistrer le résumé. Réessayez.");
    }
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--feed-bg)] via-[var(--muted)]/20 to-[var(--feed-bg)]">
        <div className="mb-6 shrink-0 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-[var(--muted)]" />
            <div className="space-y-1">
              <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--muted)]" />
              <div className="h-4 w-64 animate-pulse rounded bg-[var(--muted)]" />
            </div>
          </div>
        </div>
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardContent className="p-0">
            <div className="p-6 sm:p-8">
              <div className="border-b border-[var(--border)] pb-6">
                <div className="h-7 w-56 animate-pulse rounded bg-[var(--muted)]" />
                <div className="mt-2 h-5 w-40 animate-pulse rounded bg-[var(--muted)]" />
                <div className="mt-3 flex flex-wrap gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-4 w-24 animate-pulse rounded bg-[var(--muted)]" />
                  ))}
                </div>
              </div>
              <div className="mt-6 space-y-4">
                <div className="h-4 w-28 animate-pulse rounded bg-[var(--muted)]" />
                <div className="h-16 w-full animate-pulse rounded-lg bg-[var(--muted)]/50" />
              </div>
              <div className="mt-8 space-y-4">
                <div className="h-4 w-32 animate-pulse rounded bg-[var(--muted)]" />
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-24 animate-pulse rounded-xl bg-[var(--muted)]/50" />
                  ))}
                </div>
              </div>
              <div className="mt-8 h-4 w-24 animate-pulse rounded bg-[var(--muted)]" />
              <div className="mt-2 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-7 w-20 animate-pulse rounded-full bg-[var(--muted)]/50" />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-sm text-[var(--muted-foreground)] px-4" role="status" aria-live="polite">
          Chargement de votre CV…
        </p>
      </div>
    );
  }

  if (error || errorIsProfileMissing || !profile) {
    const isMissing = errorIsProfileMissing || (!error && !profile);
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--feed-bg)] via-[var(--muted)]/20 to-[var(--feed-bg)] px-4 sm:px-6">
        <nav className="mb-4 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" aria-label="Fil d'Ariane">
          <Link href="/dashboard" className="hover:text-[var(--foreground)]">Tableau de bord</Link>
          <span aria-hidden>/</span>
          <span className="text-[var(--foreground)]">Mon CV</span>
        </nav>
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] bg-[var(--card)] shadow-lg">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <FileText className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              {isMissing ? "Complétez votre profil" : "Erreur de chargement"}
            </h2>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]" role="alert" aria-live="polite">
              {isMissing ? "Complétez votre profil pour afficher votre CV généré." : (error ?? "Une erreur est survenue.")}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild className="gap-2 rounded-full" size="lg">
                <Link href="/dashboard/profile">
                  <UserCircle className="h-4 w-4" />
                  Compléter mon profil
                </Link>
              </Button>
              {!isMissing && error && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="rounded-full"
                  onClick={retryLoad}
                  disabled={retrying}
                  aria-label="Réessayer de charger le profil"
                >
                  {retrying ? "Chargement…" : "Réessayer"}
                </Button>
              )}
            </div>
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
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--feed-bg)] via-[var(--muted)]/20 to-[var(--feed-bg)]">
      <div className="px-4 pt-2 print:hidden sm:px-6">
        <BackLink href="/dashboard" label="Tableau de bord" className="mb-4" />
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            <FileText className="h-7 w-7 text-[var(--primary)]" />
            Mon CV généré
          </h1>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Généré depuis votre profil. Imprimez (Ctrl+P) ou enregistrez en PDF pour le partager. Créez des CV personnalisés avec <Link href="/dashboard/cvs" className="font-medium text-[var(--primary)] hover:underline">Mes CV</Link>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handlePrint} className="gap-2 rounded-full shadow-sm" size="lg" aria-label="Imprimer ou enregistrer en PDF">
            <Printer className="h-4 w-4" />
            Imprimer / Enregistrer en PDF
          </Button>
          {!profile.profilePhotoUrl && (
            <Button variant="outline" asChild className="gap-2 rounded-full" size="default">
              <Link href="/dashboard/profile">
                <UserCircle className="h-4 w-4" />
                Ajouter ma photo
              </Link>
            </Button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border)]/60 bg-[var(--card)]/80 p-1 shadow-sm">
            <Button
              type="button"
              variant="ghost"
              onClick={handleImproveSummaryWithAi}
              disabled={aiSummaryLoading}
              className="gap-2 rounded-full transition-transform active:scale-[0.98]"
              size="sm"
            >
              {aiSummaryLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              )}
              Améliorer mon résumé (IA)
            </Button>
            <Button variant="ghost" asChild className="gap-2 rounded-full" size="sm">
              <Link href="/dashboard/profile">
                <UserCircle className="h-4 w-4" />
                Compléter mon profil
              </Link>
            </Button>
            <Button variant="ghost" asChild className="gap-2 rounded-full" size="sm">
              <Link href="/dashboard/cvs">
                <LayoutTemplate className="h-4 w-4" />
                Mes CV
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <p className="mb-4 px-4 text-xs text-[var(--muted-foreground)] print:hidden sm:px-6">
        Raccourci impression : Ctrl+P (Cmd+P sur Mac).
      </p>

      <Card className="card-lift overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] print:border print:border-[var(--border)] print:shadow-none" id="cv-print-area">
        <CardContent className="p-0">
          <div className="bg-[var(--card)] p-6 text-[var(--foreground)] sm:p-8 print:bg-white print:p-6">
            {/* Accent bar */}
            <div className="h-1 w-full bg-[var(--primary)] print:h-0.5" aria-hidden />

            {/* En-tête */}
            <header className="border-b border-[var(--border)] pb-5 pt-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">{fullName}</h2>
                  {profile.currentTitle && (
                    <p className="mt-1 text-lg text-[var(--muted-foreground)]">{profile.currentTitle}</p>
                  )}
                  {profile.yearsOfExperience != null && (
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {profile.yearsOfExperience} an{profile.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
                    </p>
                  )}
                  {/* Contact: icônes à l'écran, ligne simple à l'impression */}
                  {contactLines.length > 0 && (
                    <>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
                        {profile.phone && (
                          <a href={`tel:${profile.phone}`} className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Phone className="h-4 w-4 shrink-0" aria-hidden />
                            <span>{profile.phone}</span>
                          </a>
                        )}
                        {profile.location && (
                          <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                            <span>{profile.location}</span>
                          </span>
                        )}
                        {profile.linkedinUrl && (
                          <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Linkedin className="h-4 w-4 shrink-0" aria-hidden />
                            <span className="truncate max-w-[180px]">LinkedIn</span>
                          </a>
                        )}
                        {profile.githubUrl && (
                          <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Github className="h-4 w-4 shrink-0" aria-hidden />
                            <span>GitHub</span>
                          </a>
                        )}
                        {profile.portfolioUrl && (
                          <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Globe className="h-4 w-4 shrink-0" aria-hidden />
                            <span className="truncate max-w-[160px]">Portfolio</span>
                          </a>
                        )}
                      </div>
                      <p className="mt-2 hidden text-sm text-[var(--muted-foreground)] print:block">
                        {contactLines.join(" · ")}
                      </p>
                    </>
                  )}
                </div>
                {/* Photo : affichée si présente, sinon placeholder (lien vers profil) masqué à l'impression */}
                {profile.profilePhotoUrl ? (
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)] print:h-20 print:w-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={profile.profilePhotoUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <Link
                    href="/dashboard/profile"
                    className="flex h-24 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/50 text-[var(--muted-foreground)] transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--muted)] hover:text-[var(--primary)] print:hidden"
                    title="Ajouter une photo à mon profil"
                  >
                    <UserCircle className="h-10 w-10" aria-hidden />
                    <span className="text-[10px] font-medium">Ajouter une photo</span>
                  </Link>
                )}
              </div>
            </header>

            {/* Résumé */}
            {(profile.professionalSummary || profile.bio) && (
              <section className="mt-6">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Résumé
                </h3>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                  {profile.professionalSummary?.trim() || profile.bio?.trim() || ""}
                </p>
              </section>
            )}

            {/* Expériences */}
            {profile.experiences && profile.experiences.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Expériences
                </h3>
                <ul className="mt-3 space-y-4">
                  {profile.experiences.map((exp) => (
                    <li key={exp.id} className="rounded-xl border border-[var(--border)]/60 bg-[var(--background)]/50 p-4 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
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
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Formation
                </h3>
                <ul className="mt-3 space-y-3">
                  {profile.education.map((edu) => (
                    <li key={edu.id} className="rounded-xl border border-[var(--border)]/60 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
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
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Compétences
                </h3>
                <div className="mt-3 flex flex-wrap gap-2 print:contents">
                  {profile.skills.map((s) => {
                    const name = s.skill?.name ?? "";
                    if (!name) return null;
                    return (
                      <span key={s.skill?.name ?? ""} className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium text-[var(--secondary-foreground)] print:rounded-none print:bg-transparent print:px-0 print:py-0">
                        {name}
                      </span>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Certifications */}
            {profile.certifications && profile.certifications.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Certifications
                </h3>
                <ul className="mt-3 space-y-1.5 text-sm text-[var(--foreground)]">
                  {profile.certifications.map((c) => (
                    <li key={c.id} className="list-inside list-disc pl-1">
                      {c.name}
                      {c.issuingOrganization && <span className="text-[var(--muted-foreground)]"> ({c.issuingOrganization})</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Projets */}
            {profile.projects && profile.projects.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                  Projets
                </h3>
                <ul className="mt-3 space-y-2">
                  {profile.projects.map((p) => (
                    <li key={p.id} className="rounded-xl border border-[var(--border)]/60 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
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

            <p className="mt-8 border-t border-[var(--border)] pt-5 text-center text-xs text-[var(--muted-foreground)] print:mt-6 print:pt-4">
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
                    Aller à Mon profil pour l&apos;ajouter au CV
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">
              Aucun résumé généré. Complétez votre profil pour une suggestion personnalisée. Si l’assistant IA est activé (Ollama), vérifiez OLLAMA_BASE_URL dans la configuration.
            </p>
          )}
        </div>
      </Dialog>
    </div>
  );
}
