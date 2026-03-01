"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  FileText,
  Trophy,
  Briefcase,
  Loader2,
  Plus,
  Copy,
  Check,
  ChevronUp,
  ChevronDown,
  Search,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  pending_consent: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  consented: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  submitted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  interviewed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  final_interview: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  offered: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
  hired: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  paid_partial: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  paid_full: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  cancelled: "bg-[var(--gray-200)] text-[var(--gray-600)]",
};

function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABELS[status] ?? status;
  const style = STATUS_STYLE[status] ?? "bg-[var(--gray-100)] text-[var(--gray-700)]";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>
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
      setReferError("Indiquez l'ID du profil candidat (ex. depuis l'URL du profil).");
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
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error ?? "Une erreur est survenue."}</p>
        <Link href="/login?callbackUrl=/dashboard/talent-broker" className="mt-4 inline-block text-[var(--primary)] underline">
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
    <div className="space-y-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Talent Broker — Dashboard scout</h1>
          <p className="mt-1 text-[var(--gray-600)]">
            Créez des références, envoyez le lien de consentement au candidat, puis suivez l&apos;avancement et vos gains. Un seul scout par candidat et par offre/bounty.
          </p>
        </div>
        <Button
          onClick={() => { setShowReferForm((v) => !v); setReferError(null); setCreatedLink(null); }}
          variant={showReferForm ? "outline" : "default"}
          className="gap-2"
        >
          {showReferForm ? <ChevronUp className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showReferForm ? "Fermer" : "Nouvelle référence"}
        </Button>
      </div>

      {!showReferForm && (
        <Card className="border-[var(--primary)]/20 bg-[var(--secondary)]/10">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-[var(--foreground)]">Comment démarrer</h3>
            <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-[var(--gray-600)]">
              <li>Cliquez sur <strong>Nouvelle référence</strong> et choisissez une offre d&apos;emploi ou un bounty.</li>
              <li>Saisissez l&apos;ID du profil candidat (visible dans l&apos;URL du profil sur CVthèque).</li>
              <li>Après création, <strong>copiez le lien de consentement</strong> et envoyez-le au candidat (email, message).</li>
              <li>Une fois qu&apos;il a accepté, son profil peut être soumis au recruteur. Les micro-gains et la commission suivent selon l&apos;avancement.</li>
            </ol>
          </CardContent>
        </Card>
      )}

      {showReferForm && (
        <Card>
          <CardHeader>
            <CardTitle>Créer une référence</CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Le candidat devra accepter via le lien envoyé (valide 48 h). Un seul scout par candidat et par offre/bounty.</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateReferral} className="space-y-4">
              <div>
                <Label>Type</Label>
                <div className="mt-1 flex gap-4">
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={referType === "job"} onChange={() => setReferType("job")} className="rounded" />
                    <span>Offre d&apos;emploi</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={referType === "bounty"} onChange={() => setReferType("bounty")} className="rounded" />
                    <span>Bounty</span>
                  </label>
                </div>
              </div>
              {referType === "job" && (
                <div className="space-y-1" ref={jobOfferComboRef}>
                  <Label htmlFor="jobOfferSearch">Offre</Label>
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
                      className="pl-9 pr-9"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setJobOfferOpen((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                      aria-expanded={jobOfferOpen}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    {jobOfferOpen && (
                      <ul className="absolute left-0 top-full z-50 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg">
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
                              className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left hover:bg-[var(--muted)]"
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
                <div className="space-y-1" ref={bountyComboRef}>
                  <Label htmlFor="bountySearch">Bounty</Label>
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
                      className="pl-9 pr-9"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setBountyOpen((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                      aria-expanded={bountyOpen}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    {bountyOpen && (
                      <ul className="absolute left-0 top-full z-50 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg">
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
                                className="flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left hover:bg-[var(--muted)]"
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
                <Label htmlFor="candidateId">ID du profil candidat *</Label>
                <Input
                  id="candidateId"
                  value={candidateId}
                  onChange={(e) => setCandidateId(e.target.value)}
                  placeholder="ex. clxx..."
                  className="mt-1 max-w-md font-mono text-sm"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Trouvable dans l&apos;URL du profil candidat (ex. /dashboard/candidates/clxx...).</p>
              </div>
              {referError && <p className="text-sm text-red-600">{referError}</p>}
              {createdLink && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-900/20">
                  <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">Lien de consentement créé — envoyez-le au candidat :</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <code className="max-w-full truncate rounded bg-white/80 px-2 py-1 text-xs dark:bg-black/20">{createdLink}</code>
                    <Button type="button" size="sm" variant="outline" onClick={copyLink} className="gap-1">
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? "Copié" : "Copier"}
                    </Button>
                  </div>
                </div>
              )}
              <Button type="submit" disabled={referSubmitting} className="gap-2">
                {referSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Créer la référence
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Niveau</CardTitle>
            <Trophy className="h-4 w-4 text-[var(--primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{LEVEL_LABELS[scout.level] ?? scout.level}</p>
            <p className="text-xs text-[var(--gray-500)]">
              {scout.successfulPlacements} placement(s)
              {placementsToNext > 0 && levelNext && (
                <span className="block mt-0.5 text-[var(--primary)]">{placementsToNext} de plus pour {levelNext.next}</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total gagné</CardTitle>
            <DollarSign className="h-4 w-4 text-[var(--primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalEarned.toFixed(2)} €</p>
            <p className="text-xs text-[var(--gray-500)]">
              dont réseau : {(scout.networkEarnedCents / 100).toFixed(2)} €
              {typeof scout.earnedThisMonthCents === "number" && (
                <span className="block mt-0.5 text-[var(--primary)]">Ce mois : {(scout.earnedThisMonthCents / 100).toFixed(2)} €</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Références</CardTitle>
            <FileText className="h-4 w-4 text-[var(--primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{referrals.length}</p>
            <p className="text-xs text-[var(--gray-500)]">en cours ou terminées</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bounties ouverts</CardTitle>
            <Briefcase className="h-4 w-4 text-[var(--primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{openBounties.length}</p>
            <p className="text-xs text-[var(--gray-500)]">à pourvoir</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mes références</CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Dernières recommandations.</p>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <p className="text-sm text-[var(--gray-500)]">Aucune référence. Créez-en une avec le bouton ci-dessus.</p>
            ) : (
              <ul className="space-y-3">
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
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--gray-200)] px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)]">
                          {r.candidate.firstName} {r.candidate.lastName}
                          {r.candidate.currentTitle && (
                            <span className="ml-2 text-sm font-normal text-[var(--gray-500)]">— {r.candidate.currentTitle}</span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--gray-500)]">
                          {r.jobOffer?.title ?? r.bounty?.title ?? "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <StatusBadge status={r.status} />
                        {earnedLabel && (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400" title="Micro-récompenses (soumis / entretien / offre)">
                            {totalMicro > 0 && `${totalMicro.toFixed(0)} €`}
                            {parts.length > 1 ? ` (${earnedLabel})` : ""}
                          </span>
                        )}
                        {(r.commissionFullCents ?? 0) > 0 && (
                          <span className="text-xs text-[var(--gray-500)]">
                            Comm. J+90 : {(r.commissionFullCents! / 100).toFixed(0)} €
                            {r.paidAt ? ` · Payé` : " · À venir"}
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

        <Card>
          <CardHeader>
            <CardTitle>Bounties ouverts</CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Soumettez des candidats pour ces postes.</p>
          </CardHeader>
          <CardContent>
            {openBounties.length === 0 ? (
              <p className="text-sm text-[var(--gray-500)]">Aucun bounty ouvert pour le moment.</p>
            ) : (
              <ul className="space-y-3">
                {openBounties.slice(0, 8).map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gray-200)] px-3 py-2 transition-colors hover:bg-[var(--gray-50)]">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--foreground)]">{b.title}</p>
                      <p className="text-xs text-[var(--gray-500)]">
                        {b.jobOffer?.title ?? ""} {b.jobOffer?.location ? ` · ${b.jobOffer.location}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-[var(--primary)]">{(b.rewardCents / 100).toFixed(0)} €</span>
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
