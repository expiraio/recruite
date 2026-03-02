"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Building2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type AppItem = {
  id: string;
  status: string;
  pipelineStage: string | null;
  createdAt: string;
  npsResponses?: { id: string }[];
  jobOffer: {
    id: string;
    title: string;
    location: string | null;
    status: string;
    company: { id?: string; companyName: string; logoUrl?: string | null } | null;
  };
};

const PIPELINE_STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionné",
  interview: "Entretien prévu",
  offer: "Offre reçue",
  hired: "Embauché",
  rejected: "Refusé",
};

/** Prochaine étape / message pour le candidat selon l'étape actuelle (portail candidat). */
const NEXT_STEP_BY_STAGE: Record<string, string> = {
  viewed: "Votre dossier est en cours d'examen. L'équipe recrutement vous recontactera si votre profil correspond au poste.",
  shortlisted: "Vous avez été présélectionné. Vous serez prochainement contacté pour organiser un échange.",
  interview: "Préparez votre entretien. Consultez l'offre et votre profil pour anticiper les questions.",
  offer: "Examinez l'offre reçue et répondez à l'équipe recrutement dans les délais indiqués.",
  hired: "Félicitations ! Bienvenue dans l'équipe.",
  rejected: "Nous vous remercions pour votre intérêt. Nous vous encourageons à consulter nos autres offres.",
};

function NpsSurveyBlock({
  applicationId,
  onSubmit,
}: {
  applicationId: string;
  onSubmit: (applicationId: string, score: number, comment: string) => Promise<boolean>;
}) {
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (score === null) return;
    setSubmitting(true);
    const ok = await onSubmit(applicationId, score, comment);
    setSubmitting(false);
    if (ok) {
      setScore(null);
      setComment("");
    }
  };

  return (
    <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 px-3 py-2">
      <p className="text-xs font-medium text-[var(--foreground)]">
        Comment s&apos;est passée votre expérience ? (NPS 0-10)
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setScore(n)}
            disabled={submitting}
            className={`h-7 w-7 rounded text-xs font-medium transition-colors ${
              score === n
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]/80"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <textarea
        placeholder="Commentaire (optionnel)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        disabled={submitting}
        maxLength={2000}
        className="mt-1.5 w-full resize-none rounded border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs placeholder:text-[var(--muted-foreground)] disabled:opacity-50"
        rows={2}
      />
      <Button
        type="button"
        size="sm"
        className="mt-1.5 h-7 text-xs"
        disabled={score === null || submitting}
        onClick={handleSubmit}
      >
        {submitting ? "Envoi…" : "Envoyer"}
      </Button>
    </div>
  );
}

export function MyApplicationsList({
  className = "",
  defaultFilter = "all",
}: {
  className?: string;
  defaultFilter?: "all" | "applied" | "saved";
}) {
  const [list, setList] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "applied" | "saved">(defaultFilter);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/candidates/job-offers/applications")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!cancelled) setList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) {
          setList([]);
          toast.error("Impossible de charger les candidatures");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return list;
    return list.filter((a) => a.status === filter);
  }, [list, filter]);

  const appliedCount = list.filter((a) => a.status === "applied").length;
  const savedCount = list.filter((a) => a.status === "saved").length;

  const markNpsSubmitted = useCallback((applicationId: string) => {
    setList((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? { ...a, npsResponses: a.npsResponses?.length ? a.npsResponses : [{ id: "done" }] }
          : a
      )
    );
  }, []);

  const submitNps = useCallback(
    async (applicationId: string, score: number, comment: string) => {
      const res = await fetch(`/api/candidates/applications/${applicationId}/nps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, comment: comment.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur lors de l'envoi");
        return false;
      }
      toast.success("Merci pour votre avis !");
      markNpsSubmitted(applicationId);
      return true;
    },
    [markNpsSubmitted]
  );

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="h-10 w-48 animate-pulse rounded bg-muted" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <Card className={`overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)] ${className}`}>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
            <Briefcase className="h-7 w-7 text-[var(--muted-foreground)]" />
          </div>
          <p className="mt-4 font-medium text-[var(--foreground)]">Aucune candidature pour le moment</p>
          <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
            Enregistrez des offres ou postulez pour les retrouver ici.
          </p>
          <Button asChild className="mt-4 rounded-full" size="sm">
            <Link href="/dashboard/jobs">Voir les offres</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {list.length} candidature{list.length > 1 ? "s" : ""} au total
          {appliedCount > 0 && ` · ${appliedCount} postulée${appliedCount > 1 ? "s" : ""}`}
          {savedCount > 0 && ` · ${savedCount} enregistrée${savedCount > 1 ? "s" : ""}`}
        </p>
        <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-muted/50 text-sm">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "all" ? "bg-[var(--secondary)] text-[var(--primary)] shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            Toutes
          </button>
          <button
            type="button"
            onClick={() => setFilter("applied")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            Postulées
          </button>
          <button
            type="button"
            onClick={() => setFilter("saved")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "saved" ? "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)] shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            Enregistrées
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
              <Briefcase className="h-6 w-6 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-3 font-medium text-[var(--foreground)]">
              {filter === "saved"
                ? "Aucune offre enregistrée"
                : filter === "applied"
                  ? "Aucune candidature envoyée"
                  : "Aucune candidature dans cette catégorie"}
            </p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {filter === "saved"
                ? "Enregistrez des offres pour les retrouver ici et postuler plus tard."
                : "Les offres que vous postulez ou enregistrez apparaîtront ici."}
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
              <Link href="/dashboard/jobs">Parcourir les offres</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {filtered.map((app) => (
            <li key={app.id}>
              <Card className="card-linkedin transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 gap-3">
                      {app.jobOffer.company && (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]/50">
                          {app.jobOffer.company.logoUrl ? (
                            app.jobOffer.company.logoUrl.startsWith("/") ? (
                              <Image
                                src={app.jobOffer.company.logoUrl}
                                alt=""
                                width={40}
                                height={40}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element -- external logo URL
                              <img
                                src={app.jobOffer.company.logoUrl}
                                alt=""
                                className="h-full w-full object-contain"
                                width={40}
                                height={40}
                              />
                            )
                          ) : (
                            <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/jobs/${app.jobOffer.id}`}
                          className="font-semibold text-foreground hover:text-[var(--primary)] block"
                        >
                          {app.jobOffer.title}
                        </Link>
                        {app.jobOffer.company && (
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {app.jobOffer.company.id ? (
                              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <Link
                                  href={`/dashboard/companies/${app.jobOffer.company.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-medium text-[var(--primary)] hover:underline"
                                >
                                  {app.jobOffer.company.companyName}
                                </Link>
                                <Link
                                  href={`/dashboard/jobs?companyId=${encodeURIComponent(app.jobOffer.company.id)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-xs text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline"
                                >
                                  Voir les offres
                                </Link>
                              </span>
                            ) : (
                              app.jobOffer.company.companyName
                            )}
                          </p>
                        )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {app.status === "applied" ? "Candidature envoyée" : "Enregistrée"} le{" "}
                        {new Date(app.createdAt).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                        {app.pipelineStage && app.status === "applied" && (
                          <> · <span className="font-medium text-foreground">{PIPELINE_STAGE_LABELS[app.pipelineStage] ?? app.pipelineStage}</span></>
                        )}
                      </p>
                      {app.status === "applied" && (() => {
                        const stage = app.pipelineStage ?? "viewed";
                        const nextStep = NEXT_STEP_BY_STAGE[stage] ?? NEXT_STEP_BY_STAGE.viewed;
                        return nextStep ? (
                          <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                            <p className="text-xs font-medium text-[var(--foreground)]">Prochaine étape</p>
                            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{nextStep}</p>
                          </div>
                        ) : null;
                      })()}
                      {(app.status === "applied" &&
                        (app.pipelineStage === "rejected" || app.pipelineStage === "hired") &&
                        (!app.npsResponses || app.npsResponses.length === 0)) ? (
                        <NpsSurveyBlock applicationId={app.id} onSubmit={submitNps} />
                      ) : app.status === "applied" &&
                        (app.pipelineStage === "rejected" || app.pipelineStage === "hired") &&
                        app.npsResponses?.length ? (
                        <p className="mt-2 text-xs text-[var(--muted-foreground)]">Merci pour votre avis.</p>
                      ) : null}
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/jobs/${app.jobOffer.id}`}
                      className="flex shrink-0 items-center gap-2 group/link"
                    >
                      {app.pipelineStage && app.status === "applied" && (
                        <span className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                          {PIPELINE_STAGE_LABELS[app.pipelineStage] ?? app.pipelineStage}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          app.status === "applied"
                            ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                            : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                        }`}
                      >
                        {app.status === "applied" ? "Postulé" : "Enregistré"}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover/link:text-[var(--primary)]" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
