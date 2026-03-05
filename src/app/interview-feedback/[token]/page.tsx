"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Clock,
  CheckCircle2,
  User,
  Briefcase,
  FileText,
  Calendar,
} from "lucide-react";

const RATING_LABELS: Record<string, string> = {
  strong_yes: "Oui, fort",
  yes: "Oui",
  no: "Non",
  strong_no: "Non, fort",
};

type Data = {
  status: "pending" | "submitted";
  submittedAt: string | null;
  candidate: {
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    seniority: string | null;
    professionalSummary: string | null;
    bio: string | null;
    profilePhotoUrl: string | null;
  };
  applicationContext: {
    jobTitle: string;
    companyName: string | null;
    pipelineStage: string | null;
  };
  interview: { title: string; scheduledAt: string };
  criteria: { id: string; name: string; description: string | null; displayOrder: number }[];
  guides: {
    id: string;
    name: string;
    displayOrder: number;
    questions: {
      id: string;
      questionText: string;
      criterionId: string | null;
      starHint: string | null;
      displayOrder: number;
    }[];
  }[];
  submissions: { criterionId: string; criterionName: string; rating: string; comment: string | null }[];
};

export default function InterviewFeedbackPage() {
  const params = useParams();
  const token = typeof params?.token === "string" ? params.token : "";
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"not_found" | "expired" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, { rating: string; comment: string }>>({});

  useEffect(() => {
    if (!token) {
      setError("not_found");
      setLoading(false);
      return;
    }
    fetch(`/api/public/interview-feedback/${token}`)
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
      .then((json) => {
        if (json) {
          setData(json);
          if (json.criteria && json.status === "pending") {
            const initial: Record<string, { rating: string; comment: string }> = {};
            json.criteria.forEach((c: { id: string }) => {
              initial[c.id] = { rating: "", comment: "" };
            });
            setFormValues(initial);
          }
        }
      })
      .catch(() => setError("not_found"))
      .finally(() => setLoading(false));
  }, [token]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || submitting || !data || data.status !== "pending") return;
    const evaluations = data.criteria
      .filter((c) => formValues[c.id]?.rating)
      .map((c) => ({
        criterionId: c.id,
        rating: formValues[c.id].rating,
        comment: formValues[c.id].comment?.trim() || undefined,
      }));
    if (evaluations.length === 0) return;
    setSubmitting(true);
    fetch(`/api/public/interview-feedback/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evaluations }),
    })
      .then((res) => {
        if (res.status === 410) {
          setError("expired");
          return;
        }
        if (!res.ok) return res.json().then((j) => Promise.reject(new Error(j.error ?? "Failed")));
        return res.json();
      })
      .then((json) => {
        if (json?.ok) {
          setData((prev) =>
            prev ? { ...prev, status: "submitted", submittedAt: json.submittedAt } : null
          );
        }
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="status" aria-label="Chargement">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" aria-hidden />
          </div>
          <p className="mt-4 text-[var(--muted-foreground)]">Chargement…</p>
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-error-bg)] text-[var(--status-error)]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Lien introuvable</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien est invalide ou a été révoqué.</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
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
        <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-amber-bg)] text-[var(--status-amber)]">
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Lien expiré</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien de feedback a expiré.</p>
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
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
          <Link
            href="/"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]"
            aria-label="CVthèque"
          >
            CV
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-[var(--foreground)]">Feedback entretien</h1>
            <p className="truncate text-sm text-[var(--muted-foreground)]">
              {data.applicationContext.jobTitle}
              {data.applicationContext.companyName ? ` — ${data.applicationContext.companyName}` : ""}
            </p>
          </div>
        </div>
      </header>

      <div id="main-content" className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
          {c.profilePhotoUrl ? (
            <img src={c.profilePhotoUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-xl font-semibold text-[var(--primary)]">
              {(c.firstName?.[0] ?? "").toUpperCase()}{(c.lastName?.[0] ?? "").toUpperCase() || "?"}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-[var(--foreground)]">
              {c.firstName} {c.lastName}
            </h2>
            {c.currentTitle && <p className="text-[var(--muted-foreground)]">{c.currentTitle}</p>}
            {c.location && <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--muted-foreground)]"><User className="h-3.5 w-3.5" /> {c.location}</p>}
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
              <Briefcase className="h-4 w-4" />
              {data.applicationContext.jobTitle}
              {data.applicationContext.companyName && ` · ${data.applicationContext.companyName}`}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
              <Calendar className="h-4 w-4" />
              {data.interview.title} — {new Date(data.interview.scheduledAt).toLocaleDateString("fr-FR", { dateStyle: "long" })} {new Date(data.interview.scheduledAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>

        {(c.professionalSummary || c.bio) && (
          <section className="mb-6">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              <FileText className="h-4 w-4" /> Résumé
            </h3>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
              <p className="whitespace-pre-wrap text-sm text-[var(--foreground)]">{c.professionalSummary || c.bio}</p>
            </div>
          </section>
        )}

        {data.guides.length > 0 && (
          <section className="mb-8">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Guide d&apos;entretien
            </h3>
            <div className="space-y-4">
              {data.guides.map((guide) => (
                <div key={guide.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
                  <p className="font-semibold text-[var(--foreground)]">{guide.name}</p>
                  <ul className="mt-3 space-y-2">
                    {guide.questions.map((q) => (
                      <li key={q.id} className="text-sm">
                        <p className="text-[var(--foreground)]">{q.questionText}</p>
                        {q.starHint && <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">STAR : {q.starHint}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.status === "submitted" ? (
          <div className="flex items-start gap-4 rounded-2xl border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-success)]/20 text-[var(--status-success)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-[var(--foreground)]">Merci, votre feedback a bien été enregistré.</p>
              {data.submittedAt && (
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Envoyé le {new Date(data.submittedAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}.
                </p>
              )}
              {data.submissions.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-[var(--muted-foreground)]">
                  {data.submissions.map((s) => (
                    <li key={s.criterionId}>
                      <span className="font-medium text-[var(--foreground)]">{s.criterionName}</span> : {RATING_LABELS[s.rating] ?? s.rating}
                      {s.comment && ` — ${s.comment}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          data.criteria.length > 0 && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Évaluation
              </h3>
              <div className="space-y-4">
                {data.criteria.map((cr) => (
                  <div key={cr.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
                    <label className="block font-medium text-[var(--foreground)]">
                      {cr.name}
                      {cr.description && <span className="block text-sm font-normal text-[var(--muted-foreground)]">{cr.description}</span>}
                    </label>
                    <div className="mt-2">
                      <select
                        required
                        value={formValues[cr.id]?.rating ?? ""}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            [cr.id]: { ...prev[cr.id], rating: e.target.value, comment: prev[cr.id]?.comment ?? "" },
                          }))
                        }
                        className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      >
                        <option value="">— Choisir —</option>
                        {(["strong_yes", "yes", "no", "strong_no"] as const).map((r) => (
                          <option key={r} value={r}>{RATING_LABELS[r]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="mt-2">
                      <textarea
                        placeholder="Commentaire (optionnel)"
                        value={formValues[cr.id]?.comment ?? ""}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            [cr.id]: { ...prev[cr.id], rating: prev[cr.id]?.rating ?? "", comment: e.target.value },
                          }))
                        }
                        rows={2}
                        className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
              >
                {submitting ? "Envoi…" : "Envoyer mon feedback"}
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}
