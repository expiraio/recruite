"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, Clock, Linkedin, Github, ExternalLink } from "lucide-react";

type Data = {
  candidate: {
    id: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    seniority: string | null;
    professionalSummary: string | null;
    bio: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    profilePhotoUrl: string | null;
    skills: Array<{ name: string; category: string }>;
    experiences: Array<{
      id: string;
      companyName: string;
      position: string;
      startDate: string;
      endDate: string | null;
      description: string | null;
      location: string | null;
    }>;
    education: Array<{
      id: string;
      institutionName: string;
      degree: string | null;
      fieldOfStudy: string | null;
      startDate: string | null;
      endDate: string | null;
    }>;
  };
  applicationContext: {
    jobTitle: string;
    companyName: string | null;
    pipelineStage: string | null;
  } | null;
  expiresAt: string;
};

const STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionné",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauché",
  rejected: "Refusé",
};

function formatDate(s: string | null): string {
  if (!s) return "—";
  const d = new Date(s);
  return d.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

export default function CandidateSharePage() {
  const params = useParams();
  const token = typeof params?.token === "string" ? params.token : "";
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"not_found" | "expired" | null>(null);

  useEffect(() => {
    if (!token) {
      setError("not_found");
      setLoading(false);
      return;
    }
    fetch(`/api/public/candidate-share/${token}`)
      .then((res) => {
        if (res.status === 404) {
          setError("not_found");
          return null;
        }
        if (res.status === 410) {
          setError("expired");
          return null;
        }
        if (!res.ok) throw new Error("Failed");
        return res.json();
      })
      .then((json) => json && setData(json))
      .catch(() => setError("not_found"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="status" aria-label="Chargement du profil">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" aria-hidden />
          </div>
          <p className="mt-4 text-[var(--muted-foreground)]">Chargement du profil…</p>
        </div>
      </div>
    );
  }

  if (error === "not_found") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="alert">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-error-bg)] text-[var(--destructive)]">
            <AlertCircle className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Lien introuvable</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien est invalide ou a été révoqué.</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (error === "expired") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="alert">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-amber-bg)] text-[var(--status-amber)]">
            <Clock className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Lien expiré</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien de partage a expiré.</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const c = data.candidate;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <div id="main-content" className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        {data.applicationContext && (
          <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5 py-4 shadow-[var(--shadow-sm)]">
            <p className="font-medium text-[var(--foreground)]">
              Candidature pour {data.applicationContext.jobTitle}
              {data.applicationContext.companyName ? ` — ${data.applicationContext.companyName}` : ""}
            </p>
            {data.applicationContext.pipelineStage && (
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Étape : {STAGE_LABELS[data.applicationContext.pipelineStage] ?? data.applicationContext.pipelineStage}
              </p>
            )}
          </div>
        )}

        <header className="mb-8 flex flex-wrap items-start gap-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]">
          {c.profilePhotoUrl ? (
            <img src={c.profilePhotoUrl} alt="" className="h-24 w-24 rounded-2xl object-cover shadow-sm" />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-2xl font-semibold text-[var(--primary)]">
              {(c.firstName?.[0] ?? "").toUpperCase()}{(c.lastName?.[0] ?? "").toUpperCase() || "?"}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
              {c.firstName} {c.lastName}
            </h1>
            {c.currentTitle && <p className="mt-1 font-medium text-[var(--muted-foreground)]">{c.currentTitle}</p>}
            {c.location && <p className="text-sm text-[var(--muted-foreground)]">{c.location}</p>}
            {(c.yearsOfExperience != null || c.seniority) && (
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                {c.yearsOfExperience != null && `${c.yearsOfExperience} an(s) d'exp.`}
                {c.yearsOfExperience != null && c.seniority && " · "}
                {c.seniority}
              </p>
            )}
          </div>
        </header>

        {(c.professionalSummary || c.bio) && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Résumé</h2>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)] sm:text-base">
                {c.professionalSummary || c.bio}
              </p>
            </div>
          </section>
        )}

        {c.skills.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Compétences</h2>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex flex-wrap gap-2">
                {c.skills.map((s) => (
                  <span
                    key={s.name}
                    className="rounded-full bg-[var(--secondary)] px-3 py-1.5 text-sm font-medium text-[var(--secondary-foreground)]"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {c.experiences.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Expérience</h2>
            <ul className="space-y-3">
              {c.experiences.map((e) => (
                <li key={e.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
                  <p className="font-semibold text-[var(--foreground)]">{e.position} — {e.companyName}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    {formatDate(e.startDate)} – {e.endDate ? formatDate(e.endDate) : "Aujourd'hui"}
                    {e.location ? ` · ${e.location}` : ""}
                  </p>
                  {e.description && <p className="mt-2 text-sm leading-relaxed text-[var(--foreground)]">{e.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {c.education.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Formation</h2>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
              <ul className="space-y-3">
                {c.education.map((ed) => (
                  <li key={ed.id} className="text-sm">
                    <span className="font-medium text-[var(--foreground)]">{ed.institutionName}</span>
                    {(ed.degree || ed.fieldOfStudy) && (
                      <span className="text-[var(--muted-foreground)]"> — {[ed.degree, ed.fieldOfStudy].filter(Boolean).join(", ")}</span>
                    )}
                    <span className="block text-xs text-[var(--muted-foreground)] sm:inline sm:ml-1">
                      {formatDate(ed.startDate)} – {formatDate(ed.endDate)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {(c.linkedinUrl || c.githubUrl || c.portfolioUrl) && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Liens</h2>
            <div className="flex flex-wrap gap-3">
              {c.linkedinUrl && (
                <a
                  href={c.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
                >
                  <Linkedin className="h-4 w-4 text-[#0a66c2]" />
                  LinkedIn
                </a>
              )}
              {c.githubUrl && (
                <a
                  href={c.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
                >
                  <Github className="h-4 w-4" />
                  GitHub
                </a>
              )}
              {c.portfolioUrl && (
                <a
                  href={c.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Portfolio
                </a>
              )}
            </div>
          </section>
        )}

        <p className="text-center text-xs text-[var(--muted-foreground)]">
          Ce lien expire le {new Date(data.expiresAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.
        </p>
      </div>
    </div>
  );
}
