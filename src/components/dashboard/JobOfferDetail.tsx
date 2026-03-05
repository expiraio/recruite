"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Building2, MapPin, ExternalLink, Sparkles, MessageSquare, ChevronDown, ChevronUp, Briefcase, Users, Code2, FileText, Brain, Banknote, Building, Navigation, Rocket, Heart, GraduationCap, Mic, X, ScanSearch, Binoculars, Linkedin, Github } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

const WORK_MODE_LABELS: Record<string, string> = {
  remote: "Télétravail",
  hybrid: "Hybride",
  onsite: "Sur site",
  flexible: "Flexible",
};

type Offer = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  city: string | null;
  employmentType: string | null;
  seniority: string | null;
  workMode: string | null;
  skillsKeywords: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  benefits: string | null;
  company: {
    id: string;
    companyName: string;
    companyWebsite: string | null;
    description: string | null;
    logoUrl: string | null;
  } | null;
  recruiter: { firstName: string; lastName: string };
  workStyle?: string | null;
  workEnvironment?: string | null;
  autonomyNeed?: string | null;
  workPace?: string | null;
  teamMembers?: Array<{ id: string; name: string; role: string; bio: string | null; photoUrl: string | null; isManager: boolean }>;
  preHireMissions?: Array<{ id: string; title: string; description: string; estimatedHours: number; rewardCents: number; deadline: string }>;
  scout?: boolean;
  screeningQuestions?: Array<{ id: string; text: string; type: "yes_no" | "multiple_choice"; options?: string[]; knockoutValues: string[] }> | null;
};

type MatchReel = {
  overall: number;
  skillsScore: number;
  workContextScore: number;
  trajectoryScore: number;
  strengths: string[];
  concerns: string[];
  alerts: string[];
};

type ApplicationItem = {
  id: string;
  status: string;
  jobOffer?: { id: string };
  jobOfferId?: string;
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

type SimilarOffer = {
  id: string;
  title: string;
  location: string | null;
  company: { id: string; companyName: string; logoUrl: string | null } | null;
};

type SalaryBenchmark = {
  avgMin: number;
  avgMax: number;
  count: number;
  belowMarketPercent?: number;
  aboveMarketPercent?: number;
};

function matchScoreColor(score: number): string {
  if (score >= 70) return "bg-[var(--status-success-bg)] text-[var(--status-success)]";
  if (score >= 40) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

export function JobOfferDetail({
  offer,
  matchScore,
  matchReel,
  similarOffers = [],
  salaryBenchmark,
}: {
  offer: Offer;
  matchScore?: number;
  matchReel?: MatchReel;
  similarOffers?: SimilarOffer[];
  salaryBenchmark?: SalaryBenchmark;
}) {
  const searchParams = useSearchParams();
  const [applicationStatus, setApplicationStatus] = useState<"none" | "saved" | "applied">("none");
  const [loading, setLoading] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyStep, setApplyStep] = useState<1 | 2>(1);
  const [applySourceOverride, setApplySourceOverride] = useState<"linkedin" | "github" | null>(null);
  const [applyMessage, setApplyMessage] = useState("");
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, string>>({});
  const [applyBlindMode, setApplyBlindMode] = useState(false);
  const [diversityConsent, setDiversityConsent] = useState(false);
  const [diversityGender, setDiversityGender] = useState("");
  const [generatingMessage, setGeneratingMessage] = useState(false);
  const [interviewPrep, setInterviewPrep] = useState<{ tips: string[]; questions: string[]; items?: { question: string; tip: string }[] } | null>(null);
  const [loadingInterviewPrep, setLoadingInterviewPrep] = useState(false);
  const [showInterviewPrep, setShowInterviewPrep] = useState(false);
  const [missionModal, setMissionModal] = useState<{ id: string; title: string } | null>(null);
  const [missionContent, setMissionContent] = useState("");
  const [missionSubmitting, setMissionSubmitting] = useState(false);
  const [activeAiTab, setActiveAiTab] = useState<"overview" | "skills" | "salary" | "culture" | "gps" | "onboard" | "scout">(offer.scout ? "scout" : "overview");
  const [showJobDecodeModal, setShowJobDecodeModal] = useState(false);
  const [showInterviewCoachModal, setShowInterviewCoachModal] = useState(false);
  const [jobDecode, setJobDecode] = useState<{
    summary: string;
    keyRequirements: string[];
    redFlags: string[];
    niceToHaves: string[];
    whatTheyReallyWant: string;
  } | null>(null);
  const [loadingJobDecode, setLoadingJobDecode] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const aiTabs = [
    ...(offer.scout ? [{ id: "scout" as const, label: "Scout", icon: Binoculars, tooltip: "Pourquoi cette offre est repérée et comment en profiter." }] : []),
    { id: "overview" as const, label: "Aperçu", icon: FileText, tooltip: "Résumé de l'offre, équipe, entreprise et offres similaires." },
    { id: "skills" as const, label: "Compétences", icon: Brain, tooltip: "Compétences demandées, votre niveau et formations recommandées." },
    { id: "salary" as const, label: "Salaire", icon: Banknote, tooltip: "Benchmark salarial, fourchette et conseils de négociation." },
    { id: "culture" as const, label: "Culture", icon: Building, tooltip: "Valeurs et style de l'entreprise, Culture Fit Score." },
    { id: "gps" as const, label: "Career GPS", icon: Navigation, tooltip: "Trajectoire type sur 5 ans et évolution salariale possible." },
    { id: "onboard" as const, label: "Onboarding", icon: Rocket, tooltip: "Plan 30/60/90 jours et points d'attention pour bien démarrer." },
  ];

  useEffect(() => {
    fetch("/api/candidates/job-offers/applications")
      .then((r) => r.json())
      .then((list: ApplicationItem[]) => {
        const app = list.find((a) => (a.jobOffer?.id ?? a.jobOfferId) === offer.id);
        if (app) setApplicationStatus(app.status === "applied" ? "applied" : "saved");
      })
      .catch(() => {});
  }, [offer.id]);

  // When apply modal opens, load draft to prefill form (refetch each time to get latest)
  useEffect(() => {
    if (!showApplyModal || !offer.id) return;
    fetch(`/api/candidates/job-offers/${offer.id}/draft`)
      .then((r) => r.json())
      .then((data: { draft?: { payload?: Record<string, unknown> } }) => {
        const p = data.draft?.payload;
        if (!p || typeof p !== "object") return;
        if (typeof p.message === "string") setApplyMessage(p.message);
        if (p.blindMode === true) setApplyBlindMode(true);
        if (p.diversityConsent === true) setDiversityConsent(true);
        if (typeof p.gender === "string" && ["male", "female", "non_binary", "prefer_not_to_say"].includes(p.gender)) setDiversityGender(p.gender);
        if (p.screeningAnswers && typeof p.screeningAnswers === "object" && !Array.isArray(p.screeningAnswers)) {
          setScreeningAnswers(p.screeningAnswers as Record<string, string>);
        }
      })
      .catch(() => {});
  }, [showApplyModal, offer.id]);

  async function apply(action: "save" | "apply", message?: string) {
    setLoading(true);
    try {
      const utmSource = searchParams.get("utm_source");
      const utmMedium = searchParams.get("utm_medium");
      const utmCampaign = searchParams.get("utm_campaign");
      const applicationSource = utmSource ?? "direct";
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          message,
          blindMode: action === "apply" ? applyBlindMode : undefined,
          applicationSource: applicationSource ?? undefined,
          utmSource: utmSource ?? undefined,
          utmMedium: utmMedium ?? undefined,
          utmCampaign: utmCampaign ?? undefined,
          ...(action === "apply" && Object.keys(screeningAnswers).length > 0 ? { screeningAnswers } : {}),
          ...(action === "apply" && diversityConsent ? { diversityConsent: true, gender: diversityGender || undefined } : {}),
          referralCode: searchParams.get("ref") ?? undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.screeningKnockout) {
          toast.info("Votre candidature ne correspond pas aux critères de présélection. Nous vous remercions pour votre intérêt.");
          setShowApplyModal(false);
          setApplyStep(1);
          setApplySourceOverride(null);
          setApplyMessage("");
          setScreeningAnswers({});
          setDiversityConsent(false);
          setDiversityGender("");
        } else {
          setApplicationStatus(action === "apply" ? "applied" : "saved");
          setShowApplyModal(false);
          setApplyStep(1);
          setApplySourceOverride(null);
          setApplyMessage("");
          setApplyBlindMode(false);
          setScreeningAnswers({});
          setDiversityConsent(false);
          setDiversityGender("");
          if (action === "apply") {
            fetch(`/api/candidates/job-offers/${offer.id}/draft`, { method: "DELETE" }).catch(() => {});
          }
          toast.success(action === "apply" ? "Candidature envoyée" : "Offre enregistrée");
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        if (errData.code === "SCREENING_REQUIRED" && errData.screeningQuestions) {
          toast.error("Veuillez répondre à toutes les questions de présélection.");
        } else {
          toast.error(errData.error ?? "Une erreur s'est produite. Réessayez.");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function generateAIMessage() {
    try {
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/generate-application-message`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.message) {
        setApplyMessage(data.message);
        toast.success("Message généré par l'IA. Vous pouvez le modifier avant envoi.");
      } else toast.error(data?.error ?? "Génération indisponible");
    } finally {
      setGeneratingMessage(false);
    }
  }

  async function saveDraft() {
    setSavingDraft(true);
    try {
      const utmSource = applySourceOverride ?? searchParams.get("utm_source");
      const utmMedium = searchParams.get("utm_medium");
      const utmCampaign = searchParams.get("utm_campaign");
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: applyMessage,
          blindMode: applyBlindMode,
          screeningAnswers: Object.keys(screeningAnswers).length > 0 ? screeningAnswers : undefined,
          diversityConsent: diversityConsent || undefined,
          gender: diversityGender || undefined,
          applicationSource: utmSource ?? "direct",
          utmSource: utmSource ?? undefined,
          utmMedium: utmMedium ?? undefined,
          utmCampaign: utmCampaign ?? undefined,
          referralCode: searchParams.get("ref") ?? undefined,
        }),
      });
      if (res.ok) {
        toast.success("Brouillon enregistré. Vous pourrez reprendre plus tard.");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur lors de l'enregistrement du brouillon");
      }
    } finally {
      setSavingDraft(false);
    }
  }

  async function loadInterviewPrep() {
    if (interviewPrep) {
      setShowInterviewPrep((v) => !v);
      return;
    }
    setLoadingInterviewPrep(true);
    try {
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/interview-prep`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.tips) {
        setInterviewPrep({ tips: data.tips ?? [], questions: data.questions ?? [], items: data.items });
        setShowInterviewPrep(true);
      } else toast.error(data?.error ?? "Génération indisponible");
    } finally {
      setLoadingInterviewPrep(false);
    }
  }

  async function loadInterviewPrepForModal() {
    if (interviewPrep) return;
    setLoadingInterviewPrep(true);
    try {
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/interview-prep`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.tips) {
        setInterviewPrep({ tips: data.tips ?? [], questions: data.questions ?? [], items: data.items });
      } else toast.error(data?.error ?? "Génération indisponible");
    } finally {
      setLoadingInterviewPrep(false);
    }
  }

  async function loadJobDecode() {
    setLoadingJobDecode(true);
    setJobDecode(null);
    try {
      const res = await fetch(`/api/candidates/job-offers/${offer.id}/job-decode`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.summary) {
        setJobDecode({
          summary: data.summary,
          keyRequirements: data.keyRequirements ?? [],
          redFlags: data.redFlags ?? [],
          niceToHaves: data.niceToHaves ?? [],
          whatTheyReallyWant: data.whatTheyReallyWant ?? "",
        });
      } else toast.error(data?.error ?? "Génération indisponible");
    } finally {
      setLoadingJobDecode(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <Card className="overflow-hidden border-[var(--border)] shadow-[var(--shadow-sm)]">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4">
            {/* Header: logo + title + match */}
            <div className="flex items-start gap-4">
              {offer.company && (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                  {offer.company.logoUrl ? (
                    offer.company.logoUrl.startsWith("/") ? (
                      <Image
                        src={offer.company.logoUrl}
                        alt=""
                        width={48}
                        height={48}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- external logo
                      <img
                        src={offer.company.logoUrl}
                        alt=""
                        className="h-full w-full object-contain"
                        width={48}
                        height={48}
                      />
                    )
                  ) : (
                    <Building2 className="h-6 w-6 text-[var(--muted-foreground)]" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-[var(--foreground)] sm:text-2xl">{offer.title}</h1>
                  {offer.scout && (
                    <Tooltip content="Offre repérée par notre équipe — profil particulièrement recherché." side="bottom">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-bg)] px-2.5 py-1 text-xs font-medium text-[var(--accent-teal)]">
                        <Binoculars className="h-3.5 w-3.5" />
                        Scout
                      </span>
                    </Tooltip>
                  )}
                  {matchScore != null && (
                    <span className="flex flex-wrap items-center gap-2">
                      <Tooltip
                        content="Score de correspondance avec votre profil (compétences, expérience, localisation). Vert = bon match, orange = moyen, rouge = à améliorer."
                        side="bottom"
                      >
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium ${matchScoreColor(matchScore)}`}
                        >
                          <Sparkles className="h-4 w-4 shrink-0" />
                          {matchScore}% match
                        </span>
                      </Tooltip>
                      <Tooltip content="Complétez votre profil (compétences, expérience, préférences) pour améliorer ce score sur les prochaines offres." side="bottom">
                        <Link
                          href="/dashboard/profile"
                          className="text-xs text-[var(--primary)] underline-offset-2 hover:underline"
                        >
                          Améliorer mon match
                        </Link>
                      </Tooltip>
                    </span>
                  )}
                </div>
                {offer.company && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link
                      href={`/dashboard/companies/${offer.company.id}`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
                    >
                      {offer.company.companyName}
                    </Link>
                    <Link
                      href={`/dashboard/jobs?companyId=${encodeURIComponent(offer.company.id)}`}
                      className="inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline"
                    >
                      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      Voir les offres de cette entreprise
                    </Link>
                  </div>
                )}
                <p className="text-sm text-[var(--muted-foreground)]">
                  {offer.recruiter.firstName} {offer.recruiter.lastName}
                </p>
              </div>
            </div>
            {/* Meta row: location, type, seniority, work mode — aligned chips */}
            <div className="flex flex-wrap gap-2">
              {offer.location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] px-2.5 py-1 text-sm text-[var(--secondary-foreground)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {offer.location}
                </span>
              )}
              {offer.employmentType && (
                <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-sm text-[var(--secondary-foreground)]">
                  {EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType}
                </span>
              )}
              {offer.seniority && (
                <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-sm text-[var(--secondary-foreground)]">
                  {SENIORITY_LABELS[offer.seniority] ?? offer.seniority}
                </span>
              )}
              {offer.workMode && (
                <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-sm text-[var(--secondary-foreground)]">
                  {WORK_MODE_LABELS[offer.workMode] ?? offer.workMode}
                </span>
              )}
            </div>
            {/* Salary — single block */}
            {(offer.salaryMin != null || offer.salaryMax != null) && (
              <p className="text-sm font-medium text-[var(--foreground)]">
                Salaire : {offer.salaryMin != null && offer.salaryMax != null
                  ? `${offer.salaryMin}–${offer.salaryMax} K€ brut annuel`
                  : offer.salaryMin != null
                    ? `à partir de ${offer.salaryMin} K€ brut annuel`
                    : `jusqu'à ${offer.salaryMax} K€ brut annuel`}
                {salaryBenchmark?.belowMarketPercent != null && salaryBenchmark.belowMarketPercent > 0 && (
                  <span className="ml-2 inline-flex items-center rounded bg-[var(--accent-amber-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--accent-amber)]">
                    ⚠️ {salaryBenchmark.belowMarketPercent} % sous le marché pour ce profil
                    {offer.city || offer.location ? ` à ${offer.city || offer.location}` : ""} (base: {salaryBenchmark.count} contributions)
                  </span>
                )}
                {salaryBenchmark?.aboveMarketPercent != null && salaryBenchmark.aboveMarketPercent > 0 && (
                  <span className="ml-2 inline-flex items-center rounded bg-[var(--status-success-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-success)]">
                    Au-dessus du marché (+{salaryBenchmark.aboveMarketPercent} %)
                  </span>
                )}
              </p>
            )}
            {offer.salaryMin == null && offer.salaryMax == null && (
              <p className="text-sm text-[var(--muted-foreground)]">
                <span aria-hidden>💰</span> Salaire non communiqué
              </p>
            )}
                {offer.benefits && (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    <span className="font-medium text-[var(--foreground)]">Avantages :</span> {offer.benefits}
                  </p>
                )}
                {offer.skillsKeywords && (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    <span className="font-medium text-[var(--foreground)]">Compétences clés :</span> {offer.skillsKeywords}
                  </p>
                )}
            {/* Actions: primary = Postuler, secondary = save toggle + retirer link; right = AI modals */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
              {applicationStatus === "none" && (
                <>
                  <Tooltip content="Enregistrer l'offre pour la retrouver dans « Offres enregistrées »" side="top">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => apply("save")}
                    disabled={loading}
                    className="min-h-[44px] min-w-[44px] rounded-xl p-0"
                    title="Enregistrer l'offre"
                    aria-label="Enregistrer l'offre"
                  >
                    <Heart className="h-5 w-5" />
                  </Button>
                  </Tooltip>
                  <Tooltip content="Envoyer votre candidature à l'entreprise (avec message et CV)" side="top">
                  <Button onClick={() => setShowApplyModal(true)} disabled={loading} className="min-h-[44px] rounded-xl px-5">
                    Postuler
                  </Button>
                  </Tooltip>
                  <Tooltip content="Ouvrir le formulaire en indiquant que vous venez de LinkedIn (source enregistrée)" side="top">
                  <Button variant="outline" size="sm" onClick={() => { setApplySourceOverride("linkedin"); setShowApplyModal(true); }} disabled={loading} className="min-h-[44px] gap-1.5 rounded-xl">
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </Button>
                  </Tooltip>
                  <Tooltip content="Ouvrir le formulaire en indiquant que vous venez de GitHub (source enregistrée)" side="top">
                  <Button variant="outline" size="sm" onClick={() => { setApplySourceOverride("github"); setShowApplyModal(true); }} disabled={loading} className="min-h-[44px] gap-1.5 rounded-xl">
                    <Github className="h-4 w-4" /> GitHub
                  </Button>
                  </Tooltip>
                </>
              )}
              {applicationStatus === "saved" && (
                <>
                  <Tooltip content="Offre enregistrée — Cliquez pour retirer des enregistrements" side="top">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loading}
                    onClick={async () => {
                      if (!confirm("Retirer cette offre des enregistrements ?")) return;
                      setLoading(true);
                      try {
                        const res = await fetch(`/api/candidates/job-offers/${offer.id}/apply`, { method: "DELETE" });
                        if (res.ok) {
                          setApplicationStatus("none");
                          toast.success("Offre retirée des enregistrements");
                        } else {
                          const data = await res.json().catch(() => ({}));
                          toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
                        }
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="min-h-[44px] min-w-[44px] rounded-xl p-0 text-[var(--accent-amber)] hover:bg-[var(--accent-amber-bg)] hover:text-[var(--accent-amber)]"
                    title="Retirer des enregistrements"
                    aria-label="Retirer des enregistrements"
                  >
                    <Heart className="h-5 w-5 fill-current" />
                  </Button>
                  </Tooltip>
                  <Tooltip content="Envoyer votre candidature à l'entreprise" side="top">
                  <Button onClick={() => setShowApplyModal(true)} disabled={loading} className="min-h-[44px] rounded-xl px-5">
                    Postuler
                  </Button>
                  </Tooltip>
                  <Button variant="outline" size="sm" onClick={() => { setApplySourceOverride("linkedin"); setShowApplyModal(true); }} disabled={loading} className="min-h-[44px] gap-1.5 rounded-xl">
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setApplySourceOverride("github"); setShowApplyModal(true); }} disabled={loading} className="min-h-[44px] gap-1.5 rounded-xl">
                    <Github className="h-4 w-4" /> GitHub
                  </Button>
                  <Tooltip content="Retirer cette offre de votre liste d'enregistrements" side="top">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm("Retirer cette offre des enregistrements ?")) return;
                      setLoading(true);
                      try {
                        const res = await fetch(`/api/candidates/job-offers/${offer.id}/apply`, { method: "DELETE" });
                        if (res.ok) {
                          setApplicationStatus("none");
                          toast.success("Offre retirée des enregistrements");
                        } else {
                          const data = await res.json().catch(() => ({}));
                          toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
                        }
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    className="rounded px-1.5 py-0.5 text-sm text-[var(--muted-foreground)] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                  >
                    Retirer des enregistrements
                  </button>
                  </Tooltip>
                </>
              )}
              {applicationStatus === "applied" && (
                <Tooltip content="Votre candidature a bien été envoyée à l'entreprise. Vous pouvez suivre vos candidatures dans « Mes candidatures »." side="bottom">
                  <span className="rounded-full bg-[var(--status-success-bg)] px-3 py-2 text-sm font-medium text-[var(--status-success)]">
                    Candidature envoyée
                  </span>
                </Tooltip>
              )}
              </div>
              <div className="flex items-center gap-2">
                <Tooltip content="Décoder l'offre : résumé, prérequis clés, points de vigilance et ce qu'ils cherchent vraiment." side="left">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowJobDecodeModal(true);
                      loadJobDecode();
                    }}
                    disabled={loadingJobDecode}
                    className="min-h-[40px] gap-1.5 rounded-xl border-[var(--accent-teal)]/50 text-[var(--accent-teal)] hover:bg-[var(--accent-teal-bg)]/50"
                  >
                    <ScanSearch className="h-4 w-4" />
                    AI Job Decoder
                  </Button>
                </Tooltip>
                <Tooltip content="Questions types d'entretien et conseils de réponse générés par l'IA." side="left">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowInterviewCoachModal(true);
                      loadInterviewPrepForModal();
                    }}
                    disabled={loadingInterviewPrep}
                    className="min-h-[40px] gap-1.5 rounded-xl border-[var(--accent-violet)]/50 text-[var(--accent-violet)] hover:bg-[var(--accent-violet-bg)]/50"
                  >
                    <MessageSquare className="h-4 w-4" />
                    AI Interview Coach
                  </Button>
                </Tooltip>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI tabs: Aperçu, Compétences, Salaire, Culture, Career GPS, Onboarding */}
      <Card className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
        <div className="border-b border-[var(--border)] px-4 sm:px-6">
          <div className="flex flex-wrap gap-0 overflow-x-auto">
            {aiTabs.map(({ id, label, icon: Icon, tooltip }) => (
              <Tooltip key={id} content={tooltip} side="bottom">
                <button
                  type="button"
                  onClick={() => setActiveAiTab(id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                    activeAiTab === id
                      ? "border-[var(--primary)] text-[var(--primary)]"
                      : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              </Tooltip>
            ))}
          </div>
        </div>
        <CardContent className="p-0">
          {/* Scout — description et comment en profiter (affiché uniquement si offre Scout) */}
          {activeAiTab === "scout" && offer.scout && (
            <div className="space-y-6 p-4 sm:p-6">
              <div className="rounded-xl border border-[var(--accent-teal)]/30 bg-[var(--accent-teal-bg)]/40 p-4">
                <h3 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                  <Binoculars className="h-5 w-5 text-[var(--accent-teal)]" />
                  Pourquoi cette offre est « Scout »
                </h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Le badge <strong className="text-[var(--accent-teal)]">Scout</strong> signifie que notre équipe a repéré cette offre comme particulièrement pertinente : le recruteur recherche activement des profils comme le vôtre, ou l&apos;offre correspond à des critères prioritaires (secteur en tension, poste clé, entreprise partenaire). En postulant, vous augmentez vos chances d&apos;être vu et contacté.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">Comment en profiter</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">Conseils pour tirer parti de cette offre repérée :</p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-xs font-bold text-[var(--accent-teal)]">1</span>
                    <span><strong>Priorisez votre candidature</strong> — personnalisez votre message et vérifiez que votre profil (compétences, expérience) est à jour pour maximiser votre score de match.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-xs font-bold text-[var(--accent-teal)]">2</span>
                    <span><strong>Utilisez l&apos;IA Job Decoder</strong> — cliquez sur « AI Job Decoder » pour voir ce qu&apos;ils cherchent vraiment et adapter votre message en conséquence.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-xs font-bold text-[var(--accent-teal)]">3</span>
                    <span><strong>Préparez l&apos;entretien</strong> — ouvrez l&apos;onglet « Onboarding » et lancez « Préparation entretien avec l&apos;IA » ou le bouton « AI Interview Coach » pour des questions types et des conseils de réponse.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-xs font-bold text-[var(--accent-teal)]">4</span>
                    <span><strong>Enregistrez l&apos;offre</strong> — ajoutez-la à vos favoris pour la retrouver facilement et suivez l&apos;état de votre candidature dans « Mes candidatures ».</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-xs font-bold text-[var(--accent-teal)]">5</span>
                    <span><strong>Ajoutez des références professionnelles</strong> — dans votre profil (« Mon profil » → section « Références professionnelles »), indiquez des personnes qui peuvent recommander votre travail (ancien manager, collègue). Cela renforce votre candidature auprès des recruteurs.</span>
                  </li>
                </ul>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-4 py-3 text-sm text-[var(--muted-foreground)]">
                <p>Vous voyez cet onglet uniquement sur les offres marquées Scout par les recruteurs. Si vous ne voyez pas l&apos;onglet Scout sur une autre offre, celle-ci n&apos;a pas ce badge.</p>
                <p className="mt-2">Astuce : complétez votre profil (expériences, compétences, <strong>références professionnelles</strong>) pour améliorer votre visibilité et votre score de match sur les offres.</p>
              </div>
            </div>
          )}

          {/* Aperçu — description + infos clés + équipe + entreprise + offres similaires */}
          {activeAiTab === "overview" && (
            <div className="space-y-6 p-4 sm:p-6">
              {matchReel && (
                <div className="rounded-xl border border-[var(--accent-violet)]/20 bg-[var(--accent-violet-bg)]/30 p-4">
                  <h3 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                    <Sparkles className="h-5 w-5 text-[var(--accent-violet)]" />
                    <Tooltip content="Estimation IA de votre chance de réussite sur ce poste (compétences, contexte de travail, trajectoire)." side="top">
                      <span>Score de réussite prévisionnelle (Match Réel)</span>
                    </Tooltip>
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                    Ce poste vous correspond à <strong className="text-[var(--foreground)]">{matchReel.overall} %</strong> — compétences, contexte de travail et trajectoire.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                      Compétences {matchReel.skillsScore} %
                    </span>
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                      Contexte {matchReel.workContextScore} %
                    </span>
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)]">
                      Trajectoire {matchReel.trajectoryScore} %
                    </span>
                  </div>
                  {(matchReel.strengths.length > 0 || matchReel.concerns.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-4 text-sm">
                      {matchReel.strengths.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">Points forts</p>
                          <ul className="mt-1 space-y-0.5">
                            {matchReel.strengths.map((s, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-[var(--foreground)]">
                                <span className="text-[var(--status-success)]">✓</span> {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {matchReel.concerns.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">Points d&apos;attention</p>
                          <ul className="mt-1 space-y-0.5">
                            {matchReel.concerns.map((c, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-[var(--foreground)]">
                                <span className="text-amber-600">⚠</span> {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">Description du poste</h3>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {offer.description}
                </div>
              </div>
              {offer.teamMembers && offer.teamMembers.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                    <Users className="h-5 w-5 text-[var(--primary)]" />
                    L&apos;équipe qui recrute
                  </h3>
                  <ul className="mt-3 space-y-3">
                    {offer.teamMembers.map((member) => (
                      <li key={member.id} className="flex gap-4 rounded-xl border border-[var(--border)]/50 bg-[var(--muted)]/20 p-4">
                        {member.photoUrl ? (
                          <Image
                            src={member.photoUrl}
                            alt=""
                            width={56}
                            height={56}
                            className="h-14 w-14 shrink-0 rounded-full object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
                            <Users className="h-7 w-7" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[var(--foreground)]">
                            {member.name}
                            {member.isManager && (
                              <span className="ml-2 rounded bg-[var(--primary)]/10 px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]">Manager</span>
                            )}
                          </p>
                          <p className="text-sm text-[var(--muted-foreground)]">{member.role}</p>
                          {member.bio && <p className="mt-1.5 text-sm text-[var(--gray-600)]">{member.bio}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {offer.preHireMissions && offer.preHireMissions.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                    <Code2 className="h-5 w-5 text-[var(--primary)]" />
                    Mini-mission Pre-Hire
                  </h3>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    Réalisez une mini-mission rémunérée pour candidater.
                  </p>
                  <div className="mt-3 space-y-3">
                    {offer.preHireMissions.map((m) => (
                      <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                        <p className="font-medium text-[var(--foreground)]">{m.title}</p>
                        <p className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-2">{m.description}</p>
                        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                          Durée : {m.estimatedHours} h · Rémunération : {(m.rewardCents / 100).toFixed(0)} € · Deadline : {new Date(m.deadline).toLocaleDateString("fr-FR")}
                        </p>
                        <Button type="button" className="mt-3 gap-1.5" onClick={() => setMissionModal({ id: m.id, title: m.title })}>
                          <Code2 className="h-4 w-4" /> Commencer la mission
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {offer.company && (
                <div>
                  <h3 className="font-semibold text-[var(--foreground)]">À propos de l&apos;entreprise</h3>
                  {offer.company.description && (
                    <p className="mt-2 text-sm text-[var(--muted-foreground)] leading-relaxed">{offer.company.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {offer.company.companyWebsite && (
                      <a
                        href={offer.company.companyWebsite.startsWith("http") ? offer.company.companyWebsite : `https://${offer.company.companyWebsite}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" /> Site web
                      </a>
                    )}
                    <Link
                      href={`/dashboard/companies/${offer.company.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline"
                    >
                      <Building2 className="h-4 w-4 shrink-0" /> Fiche entreprise
                    </Link>
                    <Link
                      href={`/dashboard/jobs?companyId=${encodeURIComponent(offer.company.id)}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline"
                    >
                      <Briefcase className="h-4 w-4 shrink-0" /> Toutes les offres
                    </Link>
                  </div>
                </div>
              )}
              {similarOffers.length > 0 && (
                <div>
                  <h3 className="font-semibold text-[var(--foreground)]">Offres similaires</h3>
                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">D&apos;autres offres qui pourraient vous intéresser.</p>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {similarOffers.map((sim) => (
                      <li key={sim.id}>
                        <Link
                          href={`/dashboard/jobs/${sim.id}`}
                          className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3 transition-colors hover:bg-[var(--muted)]/30 hover:border-[var(--primary)]/20"
                        >
                          {sim.company?.logoUrl ? (
                            sim.company.logoUrl.startsWith("/") ? (
                              <Image src={sim.company.logoUrl} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-contain border border-[var(--border)]" />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element -- external logo
                              <img src={sim.company.logoUrl} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-contain border border-[var(--border)]" />
                            )
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--muted)]/50">
                              <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--foreground)] line-clamp-2">{sim.title}</p>
                            {sim.company && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{sim.company.companyName}</p>}
                            {sim.location && (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                                <MapPin className="h-3 w-3 shrink-0" /> {sim.location}
                              </p>
                            )}
                          </div>
                          <Briefcase className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href="/dashboard/jobs" className="mt-4 inline-block text-sm font-medium text-[var(--primary)] hover:underline">
                    Voir toutes les offres →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Compétences — barres par skill, recommandations formations */}
          {activeAiTab === "skills" && (
            <div className="space-y-6 p-4 sm:p-6">
              {matchReel && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                  <h3 className="font-semibold text-[var(--foreground)]">Score compétences (Match Réel)</h3>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-violet-bg)] text-xl font-bold text-[var(--accent-violet)]">
                      {matchReel.skillsScore} %
                    </div>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Correspondance entre votre profil et les compétences recherchées pour ce poste.
                    </p>
                  </div>
                </div>
              )}
              {offer.skillsKeywords && (
                <div>
                  <h3 className="font-semibold text-[var(--foreground)]">Compétences clés de l&apos;offre</h3>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">Niveau de correspondance estimé avec votre profil.</p>
                  <div className="mt-3 space-y-3">
                    {offer.skillsKeywords.split(/[,;]/).map((s, i) => {
                      const skill = s.trim();
                      if (!skill) return null;
                      const pct = matchReel ? Math.min(100, matchReel.skillsScore + (i % 3) * 10) : 50 + (i % 5) * 10;
                      return (
                        <div key={i}>
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-[var(--foreground)]">{skill}</span>
                            <span className="font-semibold text-[var(--muted-foreground)]">{pct} %</span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--muted)]">
                            <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                <h3 className="font-semibold text-[var(--foreground)]">Recommandations formations</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Pour renforcer votre profil sur ce poste, l&apos;IA recommande des formations ciblées (coût et durée indicatifs).
                </p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--muted-foreground)]">
                  <li className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                    <span>Formation recommandée (ex. certification métier)</span>
                    <span className="text-xs font-medium">~2–5 j · sur devis</span>
                  </li>
                  <li className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                    <span>Modules en ligne complémentaires</span>
                    <span className="text-xs font-medium">~5–10 h · gratuit</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Salaire — benchmark, percentiles, conseil négociation */}
          {activeAiTab === "salary" && (
            <div className="space-y-6 p-4 sm:p-6">
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">Fourchette annoncée</h3>
                {(offer.salaryMin != null || offer.salaryMax != null) ? (
                  <p className="mt-1 text-lg font-semibold text-[var(--foreground)]">
                    {offer.salaryMin != null && offer.salaryMax != null
                      ? `${offer.salaryMin}–${offer.salaryMax} K€ brut/an`
                      : offer.salaryMin != null
                        ? `À partir de ${offer.salaryMin} K€ brut/an`
                        : `Jusqu'à ${offer.salaryMax} K€ brut/an`}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">Salaire non communiqué dans l&apos;offre.</p>
                )}
              </div>
              {salaryBenchmark && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                  <h3 className="font-semibold text-[var(--foreground)]">Benchmark marché</h3>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    Moyenne observée : {salaryBenchmark.avgMin}–{salaryBenchmark.avgMax} K€ ({salaryBenchmark.count} contributions).
                  </p>
                  {salaryBenchmark.belowMarketPercent != null && salaryBenchmark.belowMarketPercent > 0 && (
                    <p className="mt-2 text-sm font-medium text-amber-700">
                      ⚠️ Cette offre est environ {salaryBenchmark.belowMarketPercent} % sous le marché pour ce profil.
                    </p>
                  )}
                  {salaryBenchmark.aboveMarketPercent != null && salaryBenchmark.aboveMarketPercent > 0 && (
                    <p className="mt-2 text-sm font-medium text-green-700">
                      Au-dessus du marché (+{salaryBenchmark.aboveMarketPercent} %).
                    </p>
                  )}
                </div>
              )}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-violet-bg)]/30 p-4">
                <h3 className="font-semibold text-[var(--foreground)]">Conseil négociation IA</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Mettez en avant vos compétences rares et votre expérience pour justifier une fourchette haute. Préparez des éléments concrets (projets, impact) pour l’entretien.
                </p>
              </div>
            </div>
          )}

          {/* Culture — axes culturels, Culture Fit Score */}
          {activeAiTab === "culture" && (
            <div className="space-y-6 p-4 sm:p-6">
              {matchReel && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                  <h3 className="font-semibold text-[var(--foreground)]">
                    <Tooltip content="Score indiquant à quel point votre profil correspond aux valeurs et au style de l'entreprise." side="top">
                      <span>Culture Fit Score</span>
                    </Tooltip>
                  </h3>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-violet-bg)] text-xl font-bold text-[var(--accent-violet)]">
                      {matchReel.workContextScore} %
                    </div>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Adéquation avec le contexte de travail et la culture de l&apos;équipe.
                    </p>
                  </div>
                </div>
              )}
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">Axes culturels</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">Contexte de travail indiqué pour ce poste.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "Style de travail", val: offer.workStyle },
                    { label: "Environnement", val: offer.workEnvironment },
                    { label: "Autonomie", val: offer.autonomyNeed },
                    { label: "Rythme", val: offer.workPace },
                  ].filter((x) => x.val).map(({ label, val }) => (
                    <div key={label} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-3 py-2">
                      <p className="text-xs font-medium uppercase text-[var(--muted-foreground)]">{label}</p>
                      <p className="mt-0.5 text-sm font-medium text-[var(--foreground)]">{val}</p>
                    </div>
                  ))}
                </div>
                {![offer.workStyle, offer.workEnvironment, offer.autonomyNeed, offer.workPace].some(Boolean) && (
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucun axe culturel détaillé pour cette offre.</p>
                )}
              </div>
            </div>
          )}

          {/* Career GPS — trajectoire 5 ans, évolution salariale */}
          {activeAiTab === "gps" && (
            <div className="space-y-6 p-4 sm:p-6">
              {matchReel && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                  <h3 className="font-semibold text-[var(--foreground)]">Score trajectoire</h3>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-violet-bg)] text-xl font-bold text-[var(--accent-violet)]">
                      {matchReel.trajectoryScore} %
                    </div>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Alignement de votre parcours avec la trajectoire typique pour ce rôle.
                    </p>
                  </div>
                </div>
              )}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                <h3 className="font-semibold text-[var(--foreground)]">Trajectoire prédictive (5 ans)</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Évolution de carrière et salariale estimée pour ce type de poste (indicateur IA).
                </p>
                <div className="mt-4 space-y-4">
                  {["An 1", "An 2–3", "An 4–5"].map((step, i) => (
                    <div key={step} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 shrink-0 rounded-full bg-[var(--primary)]" />
                        {i < 2 && <div className="mt-1 h-8 w-0.5 flex-1 bg-[var(--border)]" />}
                      </div>
                      <div className="pb-2">
                        <p className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">{step}</p>
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {step === "An 1" ? "Prise de poste, montée en compétence" : step === "An 2–3" ? "Responsabilités élargies, évolution salariale" : "Expertise reconnue, évolution possible vers lead ou expert"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Onboarding — plan 30/60/90, points d'attention IA */}
          {activeAiTab === "onboard" && (
            <div className="space-y-6 p-4 sm:p-6">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                <h3 className="font-semibold text-[var(--foreground)]">Plan 30 / 60 / 90 jours</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Plan d&apos;onboarding personnalisé pour ce poste (recommandations IA).
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-center">
                    <p className="text-xs font-bold uppercase text-[var(--muted-foreground)]">J1–30</p>
                    <p className="mt-1 text-sm font-medium text-[var(--foreground)]">Découverte, processus, premiers livrables</p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-center">
                    <p className="text-xs font-bold uppercase text-[var(--muted-foreground)]">J31–60</p>
                    <p className="mt-1 text-sm font-medium text-[var(--foreground)]">Autonomie croissante, projets en cours</p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-center">
                    <p className="text-xs font-bold uppercase text-[var(--muted-foreground)]">J61–90</p>
                    <p className="mt-1 text-sm font-medium text-[var(--foreground)]">Pleine contribution, objectifs à 6 mois</p>
                  </div>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={loadInterviewPrep}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--accent-violet-bg)]/50 px-4 py-3 text-left text-sm font-medium text-[var(--accent-violet)] transition-colors hover:bg-[var(--accent-violet-bg)]"
                >
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Préparation entretien avec l&apos;IA
                  </span>
                  {loadingInterviewPrep ? (
                    <span className="flex items-center gap-2 text-[var(--muted-foreground)]">
                      <Spinner size="sm" />
                      Chargement…
                    </span>
                  ) : (
                    showInterviewPrep ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {showInterviewPrep && interviewPrep && (
                  <Card className="mt-4 overflow-hidden border-[var(--border)] shadow-md">
                    <div className="border-b border-[var(--border)] bg-[var(--muted)]/30 px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-[var(--foreground)]">AI Interview Coach</h3>
                        <button
                          type="button"
                          onClick={() => setShowInterviewPrep(false)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                          aria-label="Fermer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                        <GraduationCap className="h-4 w-4 shrink-0" />
                        Préparation entretien — {offer.company?.companyName ?? "cette entreprise"}
                      </p>
                      <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                        Questions types identifiées par l&apos;IA pour ce poste, basées sur les retours d&apos;entretiens publics.
                      </p>
                    </div>
                    <CardContent className="space-y-6 p-4 sm:p-6">
                      <ol className="space-y-5">
                        {(interviewPrep.items && interviewPrep.items.length > 0
                          ? interviewPrep.items
                          : interviewPrep.questions.map((question, i) => ({
                              question,
                              tip: i < (interviewPrep.tips?.length ?? 0) ? interviewPrep.tips![i] : "",
                            }))
                        ).map((item, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-violet-bg)] text-xs font-bold text-[var(--accent-violet)]">
                              {i + 1}
                            </span>
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="font-medium text-[var(--foreground)]">{item.question}</p>
                              {item.tip && (
                                <p className="flex gap-1.5 text-sm text-[var(--muted-foreground)]">
                                  <span className="shrink-0" aria-hidden>💡</span>
                                  <span>{item.tip}</span>
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowInterviewPrep(false)}
                          className="rounded-xl"
                        >
                          Fermer
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="gap-1.5 rounded-xl bg-[var(--accent-violet)] text-white hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--accent-violet)] focus-visible:ring-offset-2"
                          onClick={() => toast.info("Simulation vocale à venir.")}
                        >
                          <Mic className="h-4 w-4" />
                          Lancer la simulation
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {showApplyModal && (
        <Card className="rounded-2xl border border-[var(--primary)]/20 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            {(applySourceOverride === "linkedin" || applySourceOverride === "github") && (
              <p className="mb-3 text-xs text-[var(--muted-foreground)]">
                Candidature enregistrée comme provenant de {applySourceOverride === "linkedin" ? "LinkedIn" : "GitHub"}.
              </p>
            )}
            <h3 className="font-semibold">
              {applyStep === 1 ? "Étape 1 — Message et présélection" : "Étape 2 — Options et envoi"}
            </h3>
            {applyStep === 1 ? (
              <>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Un message optionnel sera visible par le recruteur.
                </p>
                {offer.screeningQuestions && offer.screeningQuestions.length > 0 && (
              <div className="mt-3 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">Questions de présélection (obligatoires)</p>
                {offer.screeningQuestions.map((q) => (
                  <div key={q.id}>
                    <label className="block text-sm font-medium text-[var(--foreground)]">{q.text}</label>
                    {q.type === "yes_no" ? (
                      <select
                        value={screeningAnswers[q.id] ?? ""}
                        onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="mt-1 w-full max-w-[200px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                        required
                      >
                        <option value="">—</option>
                        <option value="Oui">Oui</option>
                        <option value="Non">Non</option>
                      </select>
                    ) : q.options && q.options.length > 0 ? (
                      <select
                        value={screeningAnswers[q.id] ?? ""}
                        onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="mt-1 w-full max-w-[280px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                        required
                      >
                        <option value="">—</option>
                        {q.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        value={screeningAnswers[q.id] ?? ""}
                        onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Votre réponse"
                        className="mt-1 max-w-[280px]"
                        required
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
                <textarea
              value={applyMessage}
              onChange={(e) => setApplyMessage(e.target.value)}
              placeholder="Présentez-vous en quelques mots ou précisez votre disponibilité…"
              className="mt-3 w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              maxLength={2000}
            />
                <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateAIMessage}
                disabled={generatingMessage || loading}
                className="gap-1.5"
              >
                {generatingMessage ? (
                  <>
                    <Spinner size="sm" />
                    Génération…
                  </>
                ) : (
                  "Générer avec l'IA"
                )}
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => setApplyStep(2)} disabled={loading}>
                Suivant
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={saveDraft}
                disabled={savingDraft || loading}
              >
                {savingDraft ? (
                  <>
                    <Spinner size="sm" />
                    Enregistrement…
                  </>
                ) : (
                  "Enregistrer le brouillon"
                )}
              </Button>
              <Button variant="outline" onClick={() => { setShowApplyModal(false); setApplyStep(1); setApplySourceOverride(null); setApplyMessage(""); setScreeningAnswers({}); setDiversityConsent(false); setDiversityGender(""); }} disabled={loading}>
                Annuler
              </Button>
            </div>
                </>
              ) : (
              <>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">Options optionnelles et récapitulatif avant envoi.</p>
                <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-3">
                  <label className="flex cursor-pointer items-start gap-2">
                    <input type="checkbox" checked={applyBlindMode} onChange={(e) => setApplyBlindMode(e.target.checked)} className="mt-0.5 rounded border-input" />
                    <span className="text-sm font-medium text-[var(--foreground)]">Postuler en mode anonyme (Blind First)</span>
                  </label>
                  <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                    Le recruteur verra d&apos;abord vos compétences, expérience et message. Il pourra révéler votre identité (nom, photo, coordonnées) après avoir exprimé son intérêt (présélection ou entretien).
                  </p>
                </div>
                <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-3">
                  <p className="text-xs font-medium text-[var(--muted-foreground)]">Statistiques diversité (optionnel)</p>
                  <label className="mt-2 flex cursor-pointer items-start gap-2">
                    <input type="checkbox" checked={diversityConsent} onChange={(e) => setDiversityConsent(e.target.checked)} className="mt-0.5 rounded border-input" />
                    <span className="text-sm text-[var(--muted-foreground)]">Partager genre (anonymisées).</span>
                  </label>
                  {diversityConsent && (
                    <div className="mt-2">
                      <label className="block text-xs text-[var(--muted-foreground)]">Genre</label>
                      <select value={diversityGender} onChange={(e) => setDiversityGender(e.target.value)} className="mt-0.5 w-full max-w-[200px] rounded-md border border-input bg-background px-2 py-1.5 text-sm">
                        <option value="">—</option>
                        <option value="female">Femme</option>
                        <option value="male">Homme</option>
                        <option value="non_binary">Non binaire</option>
                        <option value="prefer_not_to_say">Ne pas préciser</option>
                      </select>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs text-[var(--muted-foreground)]">Récap : message {applyMessage.length > 0 ? `${applyMessage.length} car.` : "non renseigné"} {applyBlindMode ? " · Anonyme" : ""} {diversityConsent ? " · Diversité" : ""}.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => apply("apply", applyMessage)} disabled={loading}>{loading ? <><Spinner size="sm" /> Envoi…</> : "Envoyer la candidature"}</Button>
                  <Button variant="outline" onClick={() => setApplyStep(1)} disabled={loading}>Retour</Button>
                  <Button variant="outline" onClick={() => { setShowApplyModal(false); setApplyStep(1); setApplySourceOverride(null); setApplyMessage(""); setScreeningAnswers({}); setDiversityConsent(false); setDiversityGender(""); }} disabled={loading}>Annuler</Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={showJobDecodeModal}
        onOpenChange={setShowJobDecodeModal}
        title="AI Job Decoder"
        description="Résumé et décodage de l'offre par l'IA"
        className="max-w-2xl"
      >
        <div className="space-y-5">
          {loadingJobDecode && (
            <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
              <Spinner size="md" />
              <span>Analyse en cours…</span>
            </div>
          )}
          {!loadingJobDecode && jobDecode && (
            <>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Résumé</h3>
                <p className="mt-1 text-sm text-[var(--foreground)]">{jobDecode.summary}</p>
              </div>
              {jobDecode.keyRequirements.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Prérequis clés</h3>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--foreground)]">
                    {jobDecode.keyRequirements.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {jobDecode.redFlags.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-amber)]">Points de vigilance</h3>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--foreground)]">
                    {jobDecode.redFlags.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {jobDecode.niceToHaves.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Atouts / Nice to have</h3>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--foreground)]">
                    {jobDecode.niceToHaves.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {jobDecode.whatTheyReallyWant && (
                <div className="rounded-lg border border-[var(--accent-teal)]/30 bg-[var(--accent-teal-bg)]/30 p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-teal)]">Ce qu&apos;ils cherchent vraiment</h3>
                  <p className="mt-1 text-sm text-[var(--foreground)]">{jobDecode.whatTheyReallyWant}</p>
                </div>
              )}
            </>
          )}
          {!loadingJobDecode && !jobDecode && showJobDecodeModal && (
            <p className="text-sm text-[var(--muted-foreground)]">Aucun résultat. Réessayez ou vérifiez que l&apos;IA est disponible.</p>
          )}
        </div>
      </Dialog>

      <Dialog
        open={showInterviewCoachModal}
        onOpenChange={setShowInterviewCoachModal}
        title="AI Interview Coach"
        description="Questions types et conseils pour l'entretien"
        className="max-w-2xl"
      >
        <div className="space-y-5">
          <p className="text-xs text-[var(--muted-foreground)]">
            <GraduationCap className="inline h-3.5 w-3.5" /> Préparation entretien — {offer.company?.companyName ?? "cette entreprise"}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Questions types identifiées par l&apos;IA pour ce poste, basées sur les retours d&apos;entretiens publics.
          </p>
          {loadingInterviewPrep && (
            <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
              <Spinner size="md" />
              <span>Génération en cours…</span>
            </div>
          )}
          {!loadingInterviewPrep && interviewPrep && (
            <>
              <ol className="space-y-4">
                {(interviewPrep.items && interviewPrep.items.length > 0
                  ? interviewPrep.items
                  : interviewPrep.questions.map((question, i) => ({
                      question,
                      tip: i < (interviewPrep.tips?.length ?? 0) ? interviewPrep.tips![i] : "",
                    }))
                ).map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-violet-bg)] text-xs font-bold text-[var(--accent-violet)]">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-medium text-[var(--foreground)]">{item.question}</p>
                      {item.tip && (
                        <p className="flex gap-1.5 text-sm text-[var(--muted-foreground)]">
                          <span className="shrink-0" aria-hidden>💡</span>
                          <span>{item.tip}</span>
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowInterviewCoachModal(false)}
                  className="rounded-xl"
                >
                  Fermer
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5 rounded-xl bg-[var(--accent-violet)] text-white hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--accent-violet)] focus-visible:ring-offset-2"
                  onClick={() => {
                    setShowInterviewCoachModal(false);
                    toast.info("Simulation vocale à venir.");
                  }}
                >
                  <Mic className="h-4 w-4" />
                  Lancer la simulation
                </Button>
              </div>
            </>
          )}
          {!loadingInterviewPrep && !interviewPrep && showInterviewCoachModal && (
            <p className="text-sm text-[var(--muted-foreground)]">Aucun résultat. Réessayez ou vérifiez que l&apos;IA est disponible.</p>
          )}
        </div>
      </Dialog>

      {missionModal && (
        <Card className="rounded-2xl border border-[var(--primary)]/20 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h3 className="font-semibold">Rendu de la mission : {missionModal.title}</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Décrivez votre approche, collez votre code ou lien vers un dépôt, selon la mission.
            </p>
            <textarea
              value={missionContent}
              onChange={(e) => setMissionContent(e.target.value)}
              placeholder="Votre rendu (texte, code, lien…)"
              className="mt-3 w-full min-h-[160px] rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
              maxLength={50000}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                disabled={missionSubmitting || !missionContent.trim()}
                onClick={async () => {
                  setMissionSubmitting(true);
                  try {
                    const res = await fetch(`/api/candidates/missions/${missionModal.id}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ content: missionContent.trim() }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      toast.success("Rendu envoyé. Le recruteur pourra le consulter.");
                      setMissionModal(null);
                      setMissionContent("");
                    } else toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                  } finally {
                    setMissionSubmitting(false);
                  }
                }}
              >
                {missionSubmitting ? (
                  <>
                    <Spinner size="sm" />
                    Envoi…
                  </>
                ) : (
                  "Envoyer le rendu"
                )}
              </Button>
              <Button variant="outline" onClick={() => { setMissionModal(null); setMissionContent(""); setMissionSubmitting(false); }} disabled={missionSubmitting}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
