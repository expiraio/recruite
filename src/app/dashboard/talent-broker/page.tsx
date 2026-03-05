"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  FileText,
  Trophy,
  Briefcase,
  Plus,
  Copy,
  Check,
  ChevronUp,
  ChevronDown,
  Search,
  ExternalLink,
  HelpCircle,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackLink } from "@/components/dashboard/BackLink";

type ScoutData = {
  scout: {
    level: string;
    successfulPlacements: number;
    totalEarnedCents: number;
    networkEarnedCents: number;
    earnedThisMonthCents?: number;
  };
  referrals: Array<{
    id: string;
    status: string;
    createdAt: string;
    microSubmittedCents?: number;
    microInterviewCents?: number;
    microFinalCents?: number;
    commissionFullCents?: number;
    paidAt?: string | null;
    hiredAt?: string | null;
    candidate: { firstName: string; lastName: string; currentTitle?: string | null };
    jobOffer?: { id: string; title: string } | null;
    bounty?: { id: string; title: string; rewardCents: number } | null;
  }>;
  openBounties: Array<{
    id: string;
    title: string;
    rewardCents: number;
    deadline: string | null;
    jobOffer?: { id: string; title: string; location?: string | null } | null;
  }>;
};

type JobOffer = {
  id: string;
  title: string;
  location?: string | null;
  city?: string | null;
  employmentType?: string | null;
  company?: { id: string; companyName: string } | null;
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

const LEVEL_LABELS: Record<string, string> = {
  debutant: "Débutant",
  confirme: "Confirmé",
  expert: "Expert",
  pro: "Pro",
};

const LEVEL_NEXT: Record<string, { next: string; threshold: number }> = {
  debutant: { next: "Confirmé", threshold: 3 },
  confirme: { next: "Expert", threshold: 10 },
  expert: { next: "Pro", threshold: 25 },
  pro: { next: "", threshold: 999 },
};

const STATUS_LABELS: Record<string, string> = {
  pending_consent: "En attente consentement",
  consented: "Consentement reçu",
  submitted: "Profil soumis",
  interviewed: "Entretien RH",
  final_interview: "Entretien final",
  offered: "Offre envoyée",
  hired: "Embauché",
  paid_partial: "Paiement partiel",
  paid_full: "Payé",
  cancelled: "Annulé",
};

const STATUS_STYLE: Record<string, string> = {
  pending_consent: "bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/20",
  consented: "bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/20",
  submitted: "bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/20",
  interviewed: "bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/20",
  final_interview: "bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/20",
  offered: "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 border border-indigo-500/20",
  hired: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/20",
  paid_partial: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/20",
  paid_full: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/20",
  cancelled: "bg-[var(--gray-200)] text-[var(--gray-600)] dark:bg-[var(--gray-700)] dark:text-[var(--gray-300)]",
};

function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABELS[status] ?? status;
  const style = STATUS_STYLE[status] ?? "bg-[var(--gray-100)] text-[var(--gray-700)] dark:bg-[var(--gray-700)] dark:text-[var(--gray-300)] border border-[var(--border)]";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium tracking-tight ${style}`}>
      {label}
    </span>
  );
}

export default function TalentBrokerDashboardPage() {
  const [data, setData] = useState<ScoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReferForm, setShowReferForm] = useState(false);
  const [referType, setReferType] = useState<"job" | "bounty">("job");
  const [candidateId, setCandidateId] = useState("");
  const [jobOfferId, setJobOfferId] = useState("");
  const [bountyId, setBountyId] = useState("");
  const [jobOffers, setJobOffers] = useState<JobOffer[]>([]);
  const [jobOfferSearch, setJobOfferSearch] = useState("");
  const [jobOfferOpen, setJobOfferOpen] = useState(false);
  const [jobOffersLoading, setJobOffersLoading] = useState(false);
  const jobOfferComboRef = useRef<HTMLDivElement>(null);
  const [bountySearch, setBountySearch] = useState("");
  const [bountyOpen, setBountyOpen] = useState(false);
  const bountyComboRef = useRef<HTMLDivElement>(null);
  const [referSubmitting, setReferSubmitting] = useState(false);
  const [referError, setReferError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadDashboard = () => {
    fetch("/api/scout/dashboard")
      .then((res) => {
        if (!res.ok) throw new Error("Non autorisé");
        return res.json();
      })
      .then(setData)
      .catch(() => setError("Impossible de charger le dashboard. Connectez-vous."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (referType === "job" && showReferForm) {
      setJobOffersLoading(true);
      fetch("/api/job-offers?limit=100")
        .then((r) => r.ok ? r.json() : { offers: [] })
        .then((d: { offers?: JobOffer[] }) => setJobOffers(d.offers ?? []))
        .catch(() => setJobOffers([]))
        .finally(() => setJobOffersLoading(false));
    }
  }, [referType, showReferForm]);

  // Search offers when user types 2+ chars (debounced)
  useEffect(() => {
    if (referType !== "job" || !showReferForm) return;
    const q = jobOfferSearch.trim();
    if (q.length < 2) return;
    const t = window.setTimeout(() => {
      setJobOffersLoading(true);
      const params = new URLSearchParams({ limit: "50", title: q });
      fetch(`/api/job-offers?${params}`)
        .then((r) => r.ok ? r.json() : { offers: [] })
        .then((d: { offers?: JobOffer[] }) => setJobOffers(d.offers ?? []))
        .catch(() => setJobOffers([]))
        .finally(() => setJobOffersLoading(false));
    }, 300);
    return () => window.clearTimeout(t);
  }, [jobOfferSearch, referType, showReferForm]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (jobOfferComboRef.current && !jobOfferComboRef.current.contains(e.target as Node)) setJobOfferOpen(false);
      if (bountyComboRef.current && !bountyComboRef.current.contains(e.target as Node)) setBountyOpen(false);
    }
    if (jobOfferOpen || bountyOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [jobOfferOpen, bountyOpen]);

  const filteredJobOffers = useMemo(() => {
    const q = jobOfferSearch.trim().toLowerCase();
    if (!q) return jobOffers;
    return jobOffers.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        (o.company?.companyName?.toLowerCase().includes(q) ?? false)
    );
  }, [jobOffers, jobOfferSearch]);

  const filteredBounties = useMemo(() => {
    const list = data?.openBounties ?? [];
    const q = bountySearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.jobOffer?.title?.toLowerCase().includes(q) ?? false) ||
        String(b.rewardCents / 100).includes(q)
    );
  }, [data?.openBounties, bountySearch]);

  const handleCreateReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    setReferError(null);
    setCreatedLink(null);
    const cid = candidateId.trim();
    if (!cid) {
      setReferError("Indiquez l'ID du profil candidat (depuis l'URL du profil).");
      return;
    }
    if (referType === "job" && !jobOfferId) {
      setReferError("Choisissez une offre.");
      return;
    }
    if (referType === "bounty" && !bountyId) {
      setReferError("Choisissez un bounty.");
      return;
    }
    setReferSubmitting(true);
    try {
      const res = await fetch("/api/scout/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: cid,
          ...(referType === "job" ? { jobOfferId } : { bountyId }),
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReferError(result.error ?? "Erreur lors de la création");
        return;
      }
      setCreatedLink(result.consentLink ?? null);
      setCandidateId("");
      setJobOfferId("");
      setJobOfferSearch("");
      setBountyId("");
      setBountySearch("");
      loadDashboard();
    } catch {
      setReferError("Une erreur est survenue");
    } finally {
      setReferSubmitting(false);
    }
  };

  const copyLink = () => {
    if (!createdLink) return;
    navigator.clipboard.writeText(createdLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="space-y-8 p-6 md:p-8">
        <BackLink href="/dashboard" label="Retour au tableau de bord" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded-lg bg-[var(--muted)] animate-pulse" />
            <div className="h-4 w-[28rem] max-w-full rounded-lg bg-[var(--muted)]/70 animate-pulse" />
          </div>
          <div className="h-10 w-52 rounded-xl bg-[var(--muted)] animate-pulse" />
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--accent)]/50 to-[var(--card)] p-6">
          <div className="h-5 w-28 rounded-lg bg-[var(--muted)] animate-pulse" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-full max-w-xl rounded-lg bg-[var(--muted)]/60 animate-pulse" />
            <div className="h-4 w-full max-w-lg rounded-lg bg-[var(--muted)]/60 animate-pulse" />
            <div className="h-4 w-3/4 max-w-md rounded-lg bg-[var(--muted)]/60 animate-pulse" />
          </div>
          <div className="mt-3 h-3 w-96 max-w-full rounded-lg bg-[var(--muted)]/40 animate-pulse" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)]">
              <div className="h-5 w-32 rounded-lg bg-[var(--muted)] animate-pulse" />
              <div className="mt-3 h-8 w-16 rounded-lg bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-3 space-y-2">
                {[1, 2].map((j) => (
                  <div key={j} className="h-12 rounded-xl border border-[var(--border)]/50 bg-[var(--muted)]/20" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <span className="sr-only" role="status" aria-live="polite">Chargement du Talent Broker…</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 md:p-8">
        <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
          {error ?? "Une erreur est survenue."}
        </div>
        <Link href="/login?callbackUrl=/dashboard/talent-broker" className="mt-4 inline-flex items-center gap-2 text-[var(--primary)] font-medium hover:underline">
          Se connecter
        </Link>
      </div>
    );
  }

  const { scout, referrals, openBounties } = data;
  const totalEarned = (scout.totalEarnedCents + scout.networkEarnedCents) / 100;
  const levelNext = LEVEL_NEXT[scout.level];
  const placementsToNext =
    levelNext && scout.successfulPlacements < levelNext.threshold
      ? levelNext.threshold - scout.successfulPlacements
      : 0;

  return (
    <div className="space-y-8 p-6 md:p-8" role="main" aria-label="Talent Broker — recommandations et bounties">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title-modern">Talent Broker</h1>
          <p className="page-subtitle-modern mt-1.5 max-w-xl">
            Recommandez des candidats sur une offre ou un bounty, envoyez le lien au candidat pour qu&apos;il accepte, puis suivez vos gains.
          </p>
        </div>
        <Button
          onClick={() => { setShowReferForm((v) => !v); setReferError(null); setCreatedLink(null); }}
          variant={showReferForm ? "outline" : "default"}
          className="gap-2 rounded-xl font-medium shadow-sm"
        >
          {showReferForm ? <ChevronUp className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showReferForm ? "Fermer" : "Recommander un candidat"}
        </Button>
      </div>

      {!showReferForm && (
        <div className="rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--accent)]/40 via-[var(--card)] to-[var(--card)] p-6 shadow-[var(--shadow-sm)]">
          <h3 className="font-semibold tracking-tight text-[var(--foreground)]">En 3 étapes</h3>
          <ol className="mt-3 list-inside list-decimal space-y-2 text-sm text-[var(--muted-foreground)]">
            <li><strong className="font-medium text-[var(--foreground)]">Choisir</strong> une offre d&apos;emploi ou un bounty, puis saisir l&apos;ID du profil candidat (visible dans l&apos;URL après avoir ouvert un profil depuis la Recherche candidats).</li>
            <li><strong className="font-medium text-[var(--foreground)]">Envoyer</strong> le lien de consentement au candidat par email, LinkedIn ou message. Il dispose de 48 h pour accepter.</li>
            <li><strong className="font-medium text-[var(--foreground)]">Suivre</strong> l&apos;avancement dans « Mes références » : micro-récompenses à chaque étape (soumis, entretien, offre), commission après embauche (J+90).</li>
          </ol>
          <p className="mt-4 text-xs text-[var(--muted-foreground)]">
            Vous ne pouvez pas vous recommander vous-même. Un seul scout par candidat et par offre/bounty.
          </p>
        </div>
      )}

      {showReferForm && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold tracking-tight">Recommander un candidat</CardTitle>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Choisissez une offre ou un bounty, indiquez le candidat à recommander, puis envoyez-lui le lien de consentement (valide 48 h). Un seul scout par candidat et par opportunité.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-xl border border-[var(--primary)]/20 bg-[var(--accent)]/50 p-4">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10">
                  <HelpCircle className="h-5 w-5 text-[var(--primary)]" aria-hidden />
                </div>
                <div className="min-w-0 text-sm text-[var(--muted-foreground)]">
                  <p className="font-medium text-[var(--foreground)]">En pratique</p>
                  <ol className="mt-1.5 list-inside list-decimal space-y-0.5">
                    <li>Sélectionnez l&apos;offre ou le bounty et saisissez l&apos;ID du profil candidat.</li>
                    <li>Cliquez sur « Créer la référence » : un lien unique est généré.</li>
                    <li>Envoyez ce lien au candidat (email, LinkedIn, message). Il doit l&apos;ouvrir et accepter sous 48 h.</li>
                    <li>Une fois accepté, le recruteur voit la recommandation et peut contacter le candidat. Vous suivez les étapes et les gains dans « Mes références ».</li>
                  </ol>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateReferral} className="space-y-5">
              <div>
                <Label className="text-[var(--foreground)] font-medium">Pour quelle opportunité ?</Label>
                <div className="mt-2 flex gap-6">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <input type="radio" checked={referType === "job"} onChange={() => setReferType("job")} className="h-4 w-4 rounded-full border-[var(--border)] text-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20" />
                    <span>Une offre d&apos;emploi</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <input type="radio" checked={referType === "bounty"} onChange={() => setReferType("bounty")} className="h-4 w-4 rounded-full border-[var(--border)] text-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20" />
                    <span>Un bounty (récompense)</span>
                  </label>
                </div>
              </div>
              {referType === "job" && (
                <div className="space-y-2" ref={jobOfferComboRef}>
                  <Label htmlFor="jobOfferSearch" className="text-[var(--foreground)] font-medium">Offre</Label>
                  <div className="relative max-w-xl">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      id="jobOfferSearch"
                      type="text"
                      value={jobOfferId ? (jobOffers.find((o) => o.id === jobOfferId)?.title ?? "") : jobOfferSearch}
                      onChange={(e) => {
                        setJobOfferId("");
                        setJobOfferSearch(e.target.value);
                        setJobOfferOpen(true);
                      }}
                      onFocus={() => {
                        setJobOfferOpen(true);
                        if (jobOfferId) { setJobOfferId(""); setJobOfferSearch(""); }
                      }}
                      placeholder="Rechercher par intitulé ou entreprise…"
                      className="rounded-xl border-[var(--border)] pl-9 pr-9 focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setJobOfferOpen((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                      aria-expanded={jobOfferOpen}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    {jobOfferOpen && (
                      <ul className="absolute left-0 top-full z-50 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--popover)] py-1.5 shadow-[var(--shadow-md)]">
                      {jobOffersLoading ? (
                        <li className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-[var(--muted-foreground)]">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Recherche…
                        </li>
                      ) : jobOffers.length === 0 ? (
                        <li className="px-4 py-6 text-center text-sm text-[var(--muted-foreground)]">
                          Aucune offre trouvée. Essayez un autre mot-clé ou{" "}
                          <Link href="/dashboard/jobs" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline" onClick={() => setJobOfferOpen(false)}>
                            parcourir toutes les offres
                          </Link>
                          .
                        </li>
                      ) : filteredJobOffers.length === 0 ? (
                        <li className="px-4 py-6 text-center text-sm text-[var(--muted-foreground)]">
                          Aucun résultat pour « {jobOfferSearch} ». Modifiez la recherche ou{" "}
                          <Link href="/dashboard/jobs" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline" onClick={() => setJobOfferOpen(false)}>
                            voir toutes les offres
                          </Link>
                          .
                        </li>
                      ) : (
                        filteredJobOffers.map((o) => (
                          <li key={o.id}>
                            <button
                              type="button"
                              className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left rounded-lg transition-colors hover:bg-[var(--muted)]"
                              onClick={() => {
                                setJobOfferId(o.id);
                                setJobOfferSearch("");
                                setJobOfferOpen(false);
                              }}
                            >
                              <span className="font-medium text-[var(--foreground)]">{o.title}</span>
                              <span className="text-xs text-[var(--muted-foreground)]">
                                {o.company?.companyName ?? "—"}
                                {(o.location || o.city) && ` · ${o.city ?? o.location}`}
                                {o.employmentType && ` · ${EMPLOYMENT_LABELS[o.employmentType] ?? o.employmentType}`}
                              </span>
                            </button>
                          </li>
                        ))
                      )}
                      </ul>
                    )}
                  </div>
                  {jobOfferId && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Offre sélectionnée : <strong className="text-[var(--foreground)]">{jobOffers.find((o) => o.id === jobOfferId)?.title}</strong>
                      {jobOffers.find((o) => o.id === jobOfferId)?.company && (
                        <span> · {jobOffers.find((o) => o.id === jobOfferId)?.company?.companyName}</span>
                      )}
                      {" — "}
                      <button type="button" onClick={() => { setJobOfferId(""); setJobOfferSearch(""); setJobOfferOpen(true); }} className="text-[var(--primary)] hover:underline">
                        Changer
                      </button>
                    </p>
                  )}
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Tapez 2 caractères ou plus pour rechercher. <Link href="/dashboard/jobs" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-[var(--primary)] hover:underline">Voir toutes les offres <ExternalLink className="h-3 w-3" /></Link>
                  </p>
                </div>
              )}
              {referType === "bounty" && (
                <div className="space-y-2" ref={bountyComboRef}>
                  <Label htmlFor="bountySearch" className="text-[var(--foreground)] font-medium">Bounty</Label>
                  <div className="relative max-w-xl">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      id="bountySearch"
                      type="text"
                      value={bountyId ? (data?.openBounties?.find((b) => b.id === bountyId)?.title ?? "") : bountySearch}
                      onChange={(e) => {
                        setBountyId("");
                        setBountySearch(e.target.value);
                        setBountyOpen(true);
                      }}
                      onFocus={() => {
                        setBountyOpen(true);
                        if (bountyId) { setBountyId(""); setBountySearch(""); }
                      }}
                      placeholder="Rechercher par intitulé, offre ou montant…"
                      className="rounded-xl border-[var(--border)] pl-9 pr-9 focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setBountyOpen((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                      aria-expanded={bountyOpen}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    {bountyOpen && (
                      <ul className="absolute left-0 top-full z-50 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--popover)] py-1.5 shadow-[var(--shadow-md)]">
                        {(data?.openBounties?.length ?? 0) === 0 ? (
                          <li className="px-4 py-6 text-center text-sm text-[var(--muted-foreground)]">
                            Aucun bounty ouvert.
                          </li>
                        ) : filteredBounties.length === 0 ? (
                          <li className="px-4 py-6 text-center text-sm text-[var(--muted-foreground)]">
                            Aucun résultat pour « {bountySearch} ». Modifiez la recherche.
                          </li>
                        ) : (
                          filteredBounties.map((b) => (
                            <li key={b.id}>
                              <button
                                type="button"
                                className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left rounded-lg transition-colors hover:bg-[var(--muted)]"
                                onClick={() => {
                                  setBountyId(b.id);
                                  setBountySearch("");
                                  setBountyOpen(false);
                                }}
                              >
                                <span className="font-medium text-[var(--foreground)]">{b.title}</span>
                                <span className="text-xs text-[var(--muted-foreground)]">
                                  {(b.rewardCents / 100).toFixed(0)} €
                                  {b.jobOffer?.title && ` · ${b.jobOffer.title}`}
                                  {b.jobOffer?.location && ` · ${b.jobOffer.location}`}
                                </span>
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                  {bountyId && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Bounty sélectionné : <strong className="text-[var(--foreground)]">{data?.openBounties?.find((b) => b.id === bountyId)?.title}</strong>
                      {" — "}
                      <button type="button" onClick={() => { setBountyId(""); setBountySearch(""); setBountyOpen(true); }} className="text-[var(--primary)] hover:underline">
                        Changer
                      </button>
                    </p>
                  )}
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Tapez pour filtrer la liste des bounties ouverts (intitulé, offre, montant).
                  </p>
                </div>
              )}
              <div>
                <Label htmlFor="candidateId" className="text-[var(--foreground)] font-medium">ID du profil candidat *</Label>
                <Input
                  id="candidateId"
                  value={candidateId}
                  onChange={(e) => setCandidateId(e.target.value)}
                  placeholder="Ex. clp1abc2def3..."
                  className="mt-1.5 max-w-md rounded-xl border-[var(--border)] font-mono text-sm focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
                  aria-describedby="candidateId-help"
                />
                <p id="candidateId-help" className="mt-1.5 text-xs text-[var(--muted-foreground)] leading-relaxed">
                  L&apos;ID figure dans l&apos;URL du profil : <code className="rounded-md bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[var(--foreground)]">/dashboard/candidates/<strong>[ID]</strong></code>. Ouvrez la{" "}
                  <Link href="/dashboard/search" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] font-medium hover:underline">
                    Recherche candidats
                  </Link>
                  , cliquez sur un profil, puis copiez la partie après <code className="rounded-md bg-[var(--muted)] px-1.5 py-0.5 font-mono">/candidates/</code> dans la barre d&apos;adresse.
                </p>
              </div>
              {referError && (
                <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300" role="alert">
                  {referError}
                </div>
              )}
              {createdLink && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">Lien de consentement créé — envoyez-le au candidat</p>
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                    Par email, LinkedIn ou message. Le candidat a 48 h pour accepter. Après acceptation, le recruteur verra la recommandation.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <code className="max-w-full truncate rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-mono dark:bg-black/20">{createdLink}</code>
                    <Button type="button" size="sm" variant="outline" onClick={copyLink} className="gap-1.5 shrink-0 rounded-xl">
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? "Copié" : "Copier le lien"}
                    </Button>
                  </div>
                </div>
              )}
              <Button type="submit" disabled={referSubmitting} className="gap-2 rounded-xl font-medium shadow-sm">
                {referSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Créer la référence
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">Niveau scout</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)]/10">
              <Trophy className="h-4 w-4 text-[var(--primary)]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{LEVEL_LABELS[scout.level] ?? scout.level}</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              {scout.successfulPlacements} placement{scout.successfulPlacements !== 1 ? "s" : ""}
              {placementsToNext > 0 && levelNext && (
                <span className="mt-0.5 block font-medium text-[var(--primary)]">{placementsToNext} de plus pour {levelNext.next}</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">Gains totaux</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10">
              <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{totalEarned.toFixed(2)} €</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              dont réseau : {(scout.networkEarnedCents / 100).toFixed(2)} €
              {typeof scout.earnedThisMonthCents === "number" && scout.earnedThisMonthCents > 0 && (
                <span className="mt-0.5 block font-medium text-[var(--primary)]">Ce mois : {(scout.earnedThisMonthCents / 100).toFixed(2)} €</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">Références</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)]/10">
              <FileText className="h-4 w-4 text-[var(--primary)]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{referrals.length}</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">en cours ou terminées</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">Bounties à pourvoir</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10">
              <Briefcase className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{openBounties.length}</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">récompenses à gagner</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardHeader>
            <CardTitle className="text-base font-semibold tracking-tight">Mes références</CardTitle>
            <p className="text-sm text-[var(--muted-foreground)]">Suivi des candidats recommandés et gains.</p>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/30 py-10 text-center">
                <FileText className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Aucune référence</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Créez-en une avec le bouton ci-dessus.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {referrals.slice(0, 10).map((r) => {
                  const microSub = r.microSubmittedCents ?? 0;
                  const microInt = r.microInterviewCents ?? 0;
                  const microFin = r.microFinalCents ?? 0;
                  const totalMicro = (microSub + microInt + microFin) / 100;
                  const parts: string[] = [];
                  if (microSub > 0) parts.push("5€");
                  if (microInt > 0) parts.push("25€");
                  if (microFin > 0) parts.push("75€");
                  const earnedLabel = parts.length ? parts.join(" + ") : null;
                  return (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 transition-colors hover:bg-[var(--muted)]/50">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)] tracking-tight">
                          {r.candidate.firstName} {r.candidate.lastName}
                          {r.candidate.currentTitle && (
                            <span className="ml-2 text-sm font-normal text-[var(--muted-foreground)]">— {r.candidate.currentTitle}</span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {r.jobOffer?.title ?? r.bounty?.title ?? "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusBadge status={r.status} />
                        {earnedLabel && (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400" title="Micro-récompenses (soumis / entretien / offre)">
                            {totalMicro > 0 && `${totalMicro.toFixed(0)} €`}
                            {parts.length > 1 ? ` (${earnedLabel})` : ""}
                          </span>
                        )}
                        {(r.commissionFullCents ?? 0) > 0 && (
                          <span className="text-xs text-[var(--muted-foreground)]">
                            Comm. J+90 : {(r.commissionFullCents! / 100).toFixed(0)} €
                            {r.paidAt ? " · Payé" : " · À venir"}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardHeader>
            <CardTitle className="text-base font-semibold tracking-tight">Bounties à pourvoir</CardTitle>
            <p className="text-sm text-[var(--muted-foreground)]">Récompense versée à l&apos;embauche du candidat recommandé.</p>
          </CardHeader>
          <CardContent>
            {openBounties.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/30 py-10 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Aucun bounty ouvert</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Aucun bounty ouvert pour le moment.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {openBounties.slice(0, 8).map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 transition-colors hover:bg-[var(--muted)]/50">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--foreground)] tracking-tight">{b.title}</p>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        {b.jobOffer?.title ?? ""}
                        {b.jobOffer?.location ? ` · ${b.jobOffer.location}` : ""}
                        {b.deadline ? ` · Limite ${new Date(b.deadline).toLocaleDateString("fr-FR")}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[var(--primary)]/10 px-2.5 py-1 font-semibold text-[var(--primary)]" title="Récompense">{(b.rewardCents / 100).toFixed(0)} €</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
