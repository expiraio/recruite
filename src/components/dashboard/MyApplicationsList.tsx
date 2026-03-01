"use client";

import { useEffect, useState, useMemo } from "react";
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
