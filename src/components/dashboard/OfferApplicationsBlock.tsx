"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, MapPin, Briefcase, ChevronRight, Download, EyeOff, Eye, List, LayoutGrid, Star, Sparkles, Check, AlertTriangle, Columns3, MessageSquare, ClipboardList, FileText, CalendarClock, Trash2, Copy, Link2, Code2, Video } from "lucide-react";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";

type ApplicationItem = {
  id: string;
  status: string;
  message: string | null;
  pipelineStage: string | null;
  blindMode: boolean;
  identityRevealedAt: string | null;
  createdAt: string;
  applicationSource: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  agency?: { id: string; name: string } | null;
  agencyFee?: { id: string; amountCents: number; status: string; paidAt: string | null } | null;
  agencyRating?: { id: string; rating: number; comment: string | null } | null;
  referredBy?: { id: string; firstName: string | null; lastName: string | null } | null;
  screeningAnswers?: Record<string, string> | null;
  screeningKnockout?: boolean;
  candidate: {
    id: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    expectedSalaryMin?: number | null;
    expectedSalaryMax?: number | null;
  };
};

function referredByLabel(r: { firstName: string | null; lastName: string | null } | null | undefined): string {
  if (!r) return "";
  const name = [r.firstName, r.lastName].filter(Boolean).join(" ").trim();
  return name || "Cooptant";
}

function AgencyRatingForm({
  jobOfferId,
  applicationId,
  onRated,
}: {
  jobOfferId: string;
  applicationId: string;
  onRated: (r: { id: string; rating: number; comment: string | null }) => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  return (
    <div className="mt-2">
      <p className="text-xs text-[var(--muted-foreground)]">Noter la qualité du profil soumis par l&apos;agence (1 à 5)</p>
      <div className="mt-1.5 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className="rounded p-0.5 text-lg text-[var(--muted-foreground)] hover:text-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            aria-label={`${n} étoiles`}
          >
            <Star className={`h-5 w-5 ${rating >= n ? "fill-amber-400 text-amber-400" : ""}`} />
          </button>
        ))}
      </div>
      <input
        type="text"
        placeholder="Commentaire (optionnel)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="mt-1.5 w-full rounded border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
      />
      <Button
        type="button"
        size="sm"
        className="mt-1.5"
        disabled={rating < 1 || submitting}
        onClick={async () => {
          setSubmitting(true);
          try {
            const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}/agency-rating`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ rating, comment: comment.trim() || null }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
              onRated({ id: data.id, rating: data.rating, comment: data.comment ?? null });
              toast.success("Notation enregistrée");
            } else {
              toast.error((data as { error?: string }).error ?? "Erreur");
            }
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {submitting ? "Envoi…" : "Enregistrer la notation"}
      </Button>
    </div>
  );
}

const DEFAULT_PIPELINE_STAGE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "— Étape —" },
  { value: "viewed", label: "En cours d'examen" },
  { value: "shortlisted", label: "Présélectionné" },
  { value: "interview", label: "Entretien" },
  { value: "offer", label: "Offre" },
  { value: "hired", label: "Embauché" },
  { value: "rejected", label: "Refusé" },
];

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

type SortOption = "date" | "name" | "scoreDesc" | "scoreAsc";
type ScoreFilterValue = "" | "80" | "70" | "50" | "any";

function getAppMatchScore(
  app: ApplicationItem,
  matchByCandidateId: Record<string, { overallScore?: number; matchReel?: { overall: number } } | "loading">
): number | null {
  if (app.blindMode || !app.candidate?.id) return null;
  const m = matchByCandidateId[app.candidate.id];
  if (m === "loading" || !m) return null;
  const overall = m.matchReel?.overall ?? m.overallScore;
  if (overall == null) return null;
  return overall <= 1 ? overall * 100 : overall;
}

const SCORE_FILTER_OPTIONS: { value: ScoreFilterValue; label: string }[] = [
  { value: "", label: "Tous les scores" },
  { value: "80", label: "≥ 80 %" },
  { value: "70", label: "≥ 70 %" },
  { value: "50", label: "≥ 50 %" },
  { value: "any", label: "Avec score uniquement" },
];

export function OfferApplicationsBlock({
  jobOfferId,
  offerTitle,
  screeningQuestions: offerScreeningQuestions = null,
  pipelineStages: offerPipelineStages = null,
  anonymousUntilStage = null,
  schedulingLinkUrl = null,
  className = "",
}: {
  jobOfferId: string;
  offerTitle?: string;
  screeningQuestions?: Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> | null;
  pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null;
  anonymousUntilStage?: string | null;
  schedulingLinkUrl?: string | null;
  className?: string;
}) {
  const PIPELINE_STAGE_OPTIONS = useMemo(() => {
    if (offerPipelineStages && offerPipelineStages.length > 0) {
      const sorted = [...offerPipelineStages].sort((a, b) => a.displayOrder - b.displayOrder);
      return [{ value: "", label: "— Étape —" }, ...sorted.map((s) => ({ value: s.value, label: s.label }))];
    }
    return DEFAULT_PIPELINE_STAGE_OPTIONS;
  }, [offerPipelineStages]);
  /** Order of pipeline stages for anonymous-until-stage: lower = earlier. Unknown stages get 999. */
  const pipelineStageOrder = useMemo(() => {
    const order: Record<string, number> = {};
    PIPELINE_STAGE_OPTIONS.forEach((opt, i) => {
      if (opt.value) order[opt.value] = i;
    });
    return order;
  }, [PIPELINE_STAGE_OPTIONS]);
  function getStageOrder(stage: string | null): number {
    if (!stage) return -1;
    return pipelineStageOrder[stage] ?? 999;
  }
  function showAnonymized(app: ApplicationItem): boolean {
    if (!anonymousUntilStage) return false;
    if (app.identityRevealedAt) return false;
    return getStageOrder(app.pipelineStage) < getStageOrder(anonymousUntilStage);
  }
  const [list, setList] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [pipelineFilter, setPipelineFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("date");
  const [scoreMinFilter, setScoreMinFilter] = useState<ScoreFilterValue>("");
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null);
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [previewApp, setPreviewApp] = useState<ApplicationItem | null>(null);
  const [matchScore, setMatchScore] = useState<{
    overallScore?: number;
    explanation?: string;
    recommendations?: string[];
    matchReel?: {
      overall: number;
      skillsScore: number;
      workContextScore: number;
      trajectoryScore: number;
      strengths: string[];
      concerns: string[];
      alerts: string[];
      trajectorySummary?: { averageTenureMonths: number; totalJobs: number };
    };
  } | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "list" | "kanban">("cards");
  const [kanbanDrag, setKanbanDrag] = useState<{ applicationId: string; fromStage: string | null } | null>(null);
  const [kanbanDropTarget, setKanbanDropTarget] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [applicationNotes, setApplicationNotes] = useState<Array<{ id: string; content: string; createdAt: string; visibility?: string }>>([]);
  const [applicationInterviews, setApplicationInterviews] = useState<Array<{ id: string; scheduledAt: string; endAt: string; durationMinutes: number; title: string; meetingUrl?: string | null; status: string; recruiterFeedbackToCandidate?: string | null; candidateFeedbackSentAt?: string | null }>>([]);
  const [applicationInterviewsLoading, setApplicationInterviewsLoading] = useState(false);
  const [feedbackLinks, setFeedbackLinks] = useState<Array<{ id: string; title: string; scheduledAt: string; tokens: Array<{ id: string; url: string; expiresAt: string; invitedEmail: string | null; submittedAt: string | null; createdAt: string }> }>>([]);
  const [feedbackLinkCreating, setFeedbackLinkCreating] = useState(false);
  const [feedbackLinkInterviewId, setFeedbackLinkInterviewId] = useState<string>("");
  const [feedbackLinkEmail, setFeedbackLinkEmail] = useState("");
  const [candidateFeedbackDraft, setCandidateFeedbackDraft] = useState<Record<string, string>>({});
  const [candidateFeedbackSendingId, setCandidateFeedbackSendingId] = useState<string | null>(null);
  const [newInterviewDate, setNewInterviewDate] = useState("");
  const [newInterviewTime, setNewInterviewTime] = useState("10:00");
  const [newInterviewDuration, setNewInterviewDuration] = useState(45);
  const [newInterviewTitle, setNewInterviewTitle] = useState("Entretien");
  const [newInterviewMeetingUrl, setNewInterviewMeetingUrl] = useState("");
  const [addingInterview, setAddingInterview] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [noteVisibility, setNoteVisibility] = useState<"private" | "team" | "manager">("team");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [companyAgencies, setCompanyAgencies] = useState<Array<{ id: string; name: string }>>([]);
  const [companyAgenciesLoading, setCompanyAgenciesLoading] = useState(false);
  const [agencyUpdating, setAgencyUpdating] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [comparisonData, setComparisonData] = useState<{
    assessments: Array<{ id: string; name: string; type: string; displayOrder: number }>;
    rows: Array<{
      applicationId: string;
      candidateId: string | null;
      candidateName: string;
      results: Record<string, { score: number | null; completedAt: string | null; recruiterNote: string | null }>;
    }>;
  } | null>(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  type ScorecardCriterion = { id: string; name: string; description: string | null; displayOrder: number };
  type ScorecardEval = { criterionId: string; rating: string; comment: string | null };
  const [scorecardCriteria, setScorecardCriteria] = useState<ScorecardCriterion[]>([]);
  const [scorecardForm, setScorecardForm] = useState<Record<string, { rating: string; comment: string }>>({});
  const [scorecardLoading, setScorecardLoading] = useState(false);
  const [scorecardSaving, setScorecardSaving] = useState(false);
  type OnboardingChecklistItem = { id: string; role: string; label: string; done: boolean; displayOrder: number };
  type OfferLetterApprovalStep = { id: string; stepOrder: number; approver: { id: string; firstName: string; lastName: string }; status: string; commentedAt: string | null; comment: string | null };
  type OfferLetterItem = {
    id: string;
    status: string;
    bodyHtml: string;
    sentAt: string | null;
    signedAt?: string | null;
    expiresAt: string | null;
    handoffUrl?: string | null;
    startDate?: string | null;
    onboardingChecklistItems?: OnboardingChecklistItem[];
    currentApproval?: {
      id: string;
      status: string;
      submittedAt: string;
      submittedBy: { id: string; firstName: string; lastName: string };
      steps: OfferLetterApprovalStep[];
    } | null;
  };
  const [offerLetter, setOfferLetter] = useState<OfferLetterItem | null>(null);
  const [offerLetterBody, setOfferLetterBody] = useState("");
  const [handoffUrlInput, setHandoffUrlInput] = useState("");
  const [handoffUrlSaving, setHandoffUrlSaving] = useState(false);
  const [startDateInput, setStartDateInput] = useState("");
  const [startDateSaving, setStartDateSaving] = useState(false);
  const [newChecklistRole, setNewChecklistRole] = useState("IT");
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [checklistAdding, setChecklistAdding] = useState(false);
  const [checklistTogglingId, setChecklistTogglingId] = useState<string | null>(null);
  const [offerLetterLoading, setOfferLetterLoading] = useState(false);
  const [offerLetterSaving, setOfferLetterSaving] = useState(false);
  type OfferLetterTemplateItem = { id: string; label: string; body: string };
  const [offerLetterTemplates, setOfferLetterTemplates] = useState<OfferLetterTemplateItem[]>([]);
  const [currentRecruiterId, setCurrentRecruiterId] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  type AsyncVideoResponseItem = {
    id: string;
    videoFileUrl: string;
    durationSeconds: number | null;
    submittedAt: string;
    question: { id: string; questionText: string; displayOrder: number; maxDurationSeconds: number | null };
  };
  const [asyncVideoResponses, setAsyncVideoResponses] = useState<AsyncVideoResponseItem[]>([]);
  const [asyncVideoResponsesLoading, setAsyncVideoResponsesLoading] = useState(false);
  const [companyRecruitersForApproval, setCompanyRecruitersForApproval] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [selectedApproverIds, setSelectedApproverIds] = useState<Set<string>>(new Set());
  const [approvalSubmitting, setApprovalSubmitting] = useState(false);
  const [approvalResponding, setApprovalResponding] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [showApprovalPicker, setShowApprovalPicker] = useState(false);
  type InterviewGuideForDrawer = { id: string; name: string; questions: { id: string; questionText: string; criterionName: string | null; starHint: string | null }[] };
  const [interviewGuidesForDrawer, setInterviewGuidesForDrawer] = useState<InterviewGuideForDrawer[]>([]);
  const [interviewGuidesForDrawerLoading, setInterviewGuidesForDrawerLoading] = useState(false);
  type AssessmentForDrawer = { id: string; name: string; type: string; displayOrder: number; result: { id: string; score: number | null; recruiterNote: string | null; completedAt: string | null; createdAt: string } | null };
  const [applicationAssessments, setApplicationAssessments] = useState<AssessmentForDrawer[]>([]);
  const [applicationAssessmentsLoading, setApplicationAssessmentsLoading] = useState(false);
  const [assessmentResultSavingId, setAssessmentResultSavingId] = useState<string | null>(null);
  /** Match scores for list: candidateId -> result or "loading" */
  const [matchByCandidateId, setMatchByCandidateId] = useState<Record<string, {
    overallScore?: number;
    matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number };
  } | "loading">>({});

  async function revealIdentity(applicationId: string) {
    setRevealingId(applicationId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revealIdentity: true }),
      });
      if (res.ok) {
        setPreviewApp(null);
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        const listRes = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications?${params}`);
        const data = await listRes.json().catch(() => ({}));
        setList(data.applications ?? []);
        toast.success("Identité révélée");
      }
    } finally {
      setRevealingId(null);
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const BULK_SELECTION_MAX = 500;

  function selectAllFiltered() {
    const ids = filteredList.map((a) => a.id);
    if (ids.length > BULK_SELECTION_MAX) {
      setSelectedIds(new Set(ids.slice(0, BULK_SELECTION_MAX)));
      toast.info(`Sélection limitée à ${BULK_SELECTION_MAX} candidatures maximum. Utilisez les filtres pour cibler.`);
    } else {
      setSelectedIds(new Set(ids));
    }
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function bulkUpdateStage(pipelineStage: string) {
    const ids = Array.from(selectedIds).slice(0, BULK_SELECTION_MAX);
    if (ids.length === 0) return;
    setBulkSubmitting(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationIds: ids, pipelineStage }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.updated != null) {
        toast.success(`${data.updated} candidature(s) mise(s) à jour`);
        setSelectedIds(new Set());
        setPreviewApp(null);
        setLoading(true);
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        const listRes = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications?${params}`);
        const listData = await listRes.json().catch(() => ({}));
        setList(listData.applications ?? []);
      } else {
        toast.error(data.error ?? "Erreur lors de la mise à jour en masse.");
      }
    } finally {
      setBulkSubmitting(false);
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications?${params}`)
      .then((r) => (r.ok ? r.json() : { applications: [] }))
      .then((data) => {
        if (!cancelled) setList(data.applications ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setList([]);
          toast.error("Impossible de charger les candidatures. Réessayez.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [jobOfferId, statusFilter]);

  const sortedList = useMemo(() => {
    const arr = [...list];
    if (sortBy === "name") {
      arr.sort((a, b) => {
        const na = `${a.candidate.lastName} ${a.candidate.firstName}`.toLowerCase();
        const nb = `${b.candidate.lastName} ${b.candidate.firstName}`.toLowerCase();
        return na.localeCompare(nb);
      });
    } else if (sortBy === "scoreDesc" || sortBy === "scoreAsc") {
      arr.sort((a, b) => {
        const sa = getAppMatchScore(a, matchByCandidateId);
        const sb = getAppMatchScore(b, matchByCandidateId);
        const na = sa ?? -1;
        const nb = sb ?? -1;
        const scoreCmp = sortBy === "scoreDesc" ? nb - na : na - nb;
        if (scoreCmp !== 0) return scoreCmp;
        // Secondary sort by date (most recent first)
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return arr;
  }, [list, sortBy, matchByCandidateId]);

  const pipelineFilteredList = useMemo(() => {
    if (!pipelineFilter) return sortedList;
    return sortedList.filter((app) => (app.pipelineStage ?? "") === pipelineFilter);
  }, [sortedList, pipelineFilter]);

  const filteredList = useMemo(() => {
    if (!scoreMinFilter) return pipelineFilteredList;
    if (scoreMinFilter === "any") {
      return pipelineFilteredList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null);
    }
    const min = parseInt(scoreMinFilter, 10);
    return pipelineFilteredList.filter((app) => {
      const s = getAppMatchScore(app, matchByCandidateId);
      return s != null && s >= min;
    });
  }, [pipelineFilteredList, scoreMinFilter, matchByCandidateId]);

  const listForKanban = useMemo(() => {
    if (!scoreMinFilter) return sortedList;
    if (scoreMinFilter === "any") {
      return sortedList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null);
    }
    const min = parseInt(scoreMinFilter, 10);
    return sortedList.filter((app) => {
      const s = getAppMatchScore(app, matchByCandidateId);
      return s != null && s >= min;
    });
  }, [sortedList, scoreMinFilter, matchByCandidateId]);

  const kanbanData = useMemo(() => {
    const order = PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => o.value);
    const byStage: Record<string, ApplicationItem[]> = {};
    order.forEach((s) => (byStage[s] = []));
    listForKanban.forEach((app) => {
      const s = app.pipelineStage && order.includes(app.pipelineStage) ? app.pipelineStage : (order[0] ?? "viewed");
      byStage[s].push(app);
    });
    return { order, byStage };
  }, [listForKanban, PIPELINE_STAGE_OPTIONS]);

  const listCandidateIdsKey = useMemo(
    () => [...new Set(pipelineFilteredList.map((a: ApplicationItem) => a.candidate?.id).filter(Boolean))].sort().join(","),
    [pipelineFilteredList]
  );

  useEffect(() => {
    if (!previewApp?.candidate?.id || !jobOfferId || previewApp.blindMode) {
      setMatchScore(null);
      return;
    }
    setMatchLoading(true);
    setMatchScore(null);
    fetch(`/api/recruiters/candidates/${previewApp.candidate.id}/match?offerId=${jobOfferId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setMatchScore(data))
      .catch(() => setMatchScore(null))
      .finally(() => setMatchLoading(false));
  }, [previewApp?.candidate?.id, jobOfferId, previewApp?.blindMode]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setApplicationNotes([]);
      return;
    }
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/notes`)
      .then((r) => (r.ok ? r.json() : { notes: [] }))
      .then((data) => setApplicationNotes(data.notes ?? []))
      .catch(() => setApplicationNotes([]));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setApplicationInterviews([]);
      return;
    }
    setApplicationInterviewsLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/interviews`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setApplicationInterviews(Array.isArray(data) ? data : []))
      .catch(() => setApplicationInterviews([]))
      .finally(() => setApplicationInterviewsLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setFeedbackLinks([]);
      return;
    }
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/feedback-links`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setFeedbackLinks(Array.isArray(data) ? data : []))
      .catch(() => setFeedbackLinks([]));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setScorecardCriteria([]);
      setScorecardForm({});
      return;
    }
    setScorecardLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/scorecard`)
      .then((r) => (r.ok ? r.json() : { criteria: [], evaluations: [] }))
      .then((data) => {
        const criteria = data.criteria ?? [];
        const evaluations = data.evaluations ?? [];
        setScorecardCriteria(criteria);
        const form: Record<string, { rating: string; comment: string }> = {};
        criteria.forEach((c: ScorecardCriterion) => {
          const ev = evaluations.find((e: ScorecardEval) => e.criterionId === c.id);
          form[c.id] = { rating: ev?.rating ?? "", comment: ev?.comment ?? "" };
        });
        setScorecardForm(form);
      })
      .catch(() => {
        setScorecardCriteria([]);
        setScorecardForm({});
      })
      .finally(() => setScorecardLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setAsyncVideoResponses([]);
      return;
    }
    setAsyncVideoResponsesLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/async-video-responses`)
      .then((r) => (r.ok ? r.json() : { responses: [] }))
      .then((data) => setAsyncVideoResponses(Array.isArray(data.responses) ? data.responses : []))
      .catch(() => setAsyncVideoResponses([]))
      .finally(() => setAsyncVideoResponsesLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!comparisonOpen || !jobOfferId) return;
    setComparisonLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/assessment-comparison`)
      .then((r) => (r.ok ? r.json() : { assessments: [], rows: [] }))
      .then((data) => setComparisonData({ assessments: data.assessments ?? [], rows: data.rows ?? [] }))
      .catch(() => setComparisonData({ assessments: [], rows: [] }))
      .finally(() => setComparisonLoading(false));
  }, [comparisonOpen, jobOfferId]);

  useEffect(() => {
    setComparisonData(null);
  }, [jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setOfferLetter(null);
      setOfferLetterBody("");
      return;
    }
    setOfferLetterLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`)
      .then((r) => (r.ok ? r.json() : { letter: null }))
      .then((data) => {
        const letter = data.letter ?? null;
        setOfferLetter(letter);
        setOfferLetterBody(letter?.bodyHtml ?? "");
        setHandoffUrlInput(letter?.handoffUrl ?? "");
        setStartDateInput(letter?.startDate ? new Date(letter.startDate).toISOString().slice(0, 10) : "");
        setShowApprovalPicker(false);
      })
      .catch(() => {
        setOfferLetter(null);
        setOfferLetterBody("");
      })
      .finally(() => setOfferLetterLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    fetch("/api/recruiters/offer-letter-templates")
      .then((r) => (r.ok ? r.json() : { templates: [] }))
      .then((data) => setOfferLetterTemplates(data.templates ?? []))
      .catch(() => setOfferLetterTemplates([]));
  }, []);

  useEffect(() => {
    if (offerLetter?.status === "draft" || offerLetter?.status === "pending_approval") {
      fetch("/api/users/me")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const id = data?.recruiterProfile?.id ?? null;
          setCurrentRecruiterId(id);
          if (data?.referralCode) setReferralCode(data.referralCode);
        })
        .catch(() => setCurrentRecruiterId(null));
    } else {
      setCurrentRecruiterId(null);
    }
  }, [offerLetter?.status]);

  useEffect(() => {
    if (referralCode) return;
    fetch("/api/users/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data?.referralCode && setReferralCode(data.referralCode))
      .catch(() => {});
    // Load referral code once on mount for "Partager (cooptation)" button
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setInterviewGuidesForDrawer([]);
      return;
    }
    setInterviewGuidesForDrawerLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/interview-guides`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setInterviewGuidesForDrawer(Array.isArray(data) ? data : []))
      .catch(() => setInterviewGuidesForDrawer([]))
      .finally(() => setInterviewGuidesForDrawerLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setApplicationAssessments([]);
      return;
    }
    setApplicationAssessmentsLoading(true);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/assessment-results`)
      .then((r) => (r.ok ? r.json() : { assessments: [] }))
      .then((data) => setApplicationAssessments(data.assessments ?? []))
      .catch(() => setApplicationAssessments([]))
      .finally(() => setApplicationAssessmentsLoading(false));
  }, [previewApp?.id, jobOfferId]);

  useEffect(() => {
    if (!previewApp?.id) {
      setCompanyAgencies([]);
      return;
    }
    setCompanyAgenciesLoading(true);
    fetch("/api/recruiters/company/agencies")
      .then((r) => (r.ok ? r.json() : { agencies: [] }))
      .then((data) => setCompanyAgencies(Array.isArray(data.agencies) ? data.agencies : []))
      .catch(() => setCompanyAgencies([]))
      .finally(() => setCompanyAgenciesLoading(false));
  }, [previewApp?.id]);

  // Load match scores for list candidates (non-blind) with limited concurrency
  useEffect(() => {
    if (!jobOfferId || pipelineFilteredList.length === 0) return;
    const candidateIds = pipelineFilteredList
      .filter((app) => !app.blindMode && app.candidate?.id)
      .map((app) => app.candidate!.id);
    const idsToFetch = [...new Set(candidateIds)].filter((id) => matchByCandidateId[id] === undefined);
    if (idsToFetch.length === 0) return;

    let cancelled = false;
    const CONCURRENCY = 5;
    setMatchByCandidateId((prev) => {
      const next = { ...prev };
      idsToFetch.forEach((id) => { next[id] = "loading"; });
      return next;
    });

    const fetchOne = async (candidateId: string) => {
      try {
        const r = await fetch(`/api/recruiters/candidates/${candidateId}/match?offerId=${jobOfferId}`);
        const data = r.ok ? await r.json() : null;
        return { candidateId, data };
      } catch {
        return { candidateId, data: null };
      }
    };

    (async () => {
      const results: { candidateId: string; data: { overallScore?: number; matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number } } | null }[] = [];
      for (let i = 0; i < idsToFetch.length; i += CONCURRENCY) {
        const chunk = idsToFetch.slice(i, i + CONCURRENCY);
        const chunkResults = await Promise.all(chunk.map(fetchOne));
        results.push(...chunkResults);
      }
      if (cancelled) return;
      setMatchByCandidateId((prev) => {
        const next = { ...prev };
        results.forEach(({ candidateId, data }) => {
          if (!data) {
            delete next[candidateId];
            return;
          }
          next[candidateId] = {
            overallScore: data.overallScore,
            matchReel: data.matchReel
              ? {
                  overall: data.matchReel.overall,
                  skillsScore: data.matchReel.skillsScore,
                  workContextScore: data.matchReel.workContextScore,
                  trajectoryScore: data.matchReel.trajectoryScore,
                }
              : undefined,
          };
        });
        return next;
      });
    })();
    return () => { cancelled = true; };
    // Only re-fetch when the set of candidate IDs in the list changes, not when matchByCandidateId updates
  }, [jobOfferId, listCandidateIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function updatePipelineStage(applicationId: string, pipelineStage: string | null) {
    if (updatingStageId !== null) return;
    setUpdatingStageId(applicationId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage: pipelineStage || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        setList((prev) => prev.map((a) => (a.id === applicationId ? { ...a, pipelineStage: updated.pipelineStage } : a)));
        if (previewApp?.id === applicationId) setPreviewApp((p) => (p ? { ...p, pipelineStage: updated.pipelineStage } : null));
        toast.success(pipelineStage === "shortlisted" ? "Candidat présélectionné" : "Étape mise à jour");
      }
    } finally {
      setUpdatingStageId(null);
    }
  }

  async function updateApplicationAgency(applicationId: string, agencyId: string | null) {
    setAgencyUpdating(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId }),
      });
      if (res.ok) {
        await res.json();
        const agency = agencyId ? companyAgencies.find((a) => a.id === agencyId) : null;
        setList((prev) => prev.map((a) => (a.id === applicationId ? { ...a, agency: agency ?? null } : a)));
        if (previewApp?.id === applicationId) setPreviewApp((p) => (p ? { ...p, agency: agency ?? null } : null));
        toast.success(agency ? `Soumis par : ${agency.name}` : "Agence retirée");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAgencyUpdating(false);
    }
  }

  function quickShortlist(app: ApplicationItem) {
    if (app.status !== "applied") return;
    updatePipelineStage(app.id, "shortlisted");
  }

  function exportCsv() {
    const toExport = filteredList;
    const hasScores = toExport.some((app) => getAppMatchScore(app, matchByCandidateId) != null);
    const headers = ["Nom", "Prénom", "Poste actuel", "Lieu", "Expérience (ans)", "Statut", "Étape", hasScores ? "Score match %" : "", "Source", "Présélection", "Message", "Date"].filter(Boolean);
    const rows = toExport.map((app) => {
      const score = getAppMatchScore(app, matchByCandidateId);
      const sourceLabel = app.referredBy
        ? `Coopté par ${referredByLabel(app.referredBy)}`
        : app.agency
          ? `Agence : ${app.agency.name}`
          : (app.applicationSource ?? (app.utmSource ? app.utmSource : null) ?? "—");
      const preselectLabel = app.screeningKnockout ? "Rejeté (présélection)" : "—";
      const base = [
        app.candidate.lastName,
        app.candidate.firstName,
        app.candidate.currentTitle ?? "",
        app.candidate.location ?? "",
        app.candidate.yearsOfExperience ?? "",
        app.status === "applied" ? "Postulé" : "Enregistré",
        app.pipelineStage ? PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage : "",
      ];
      if (hasScores) base.push(score != null ? String(score) : "");
      base.push(sourceLabel, preselectLabel, app.message ?? "", new Date(app.createdAt).toLocaleDateString("fr-FR"));
      return base;
    });
    const csv = [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candidatures-${offerTitle ? offerTitle.replace(/[^a-z0-9]/gi, "-").slice(0, 40) : jobOfferId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé");
  }

  const scoresLoadingCount = useMemo(
    () => pipelineFilteredList.filter((app) => !app.blindMode && app.candidate?.id && matchByCandidateId[app.candidate.id] === "loading").length,
    [pipelineFilteredList, matchByCandidateId]
  );
  const scoresLoadedCount = useMemo(
    () => pipelineFilteredList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null).length,
    [pipelineFilteredList, matchByCandidateId]
  );

  if (loading && list.length === 0) {
    return (
      <div className={`space-y-2 ${className}`} aria-busy="true" aria-live="polite" role="status">
        <div className="h-6 w-48 animate-pulse rounded bg-[var(--muted)]" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-[var(--muted)]" />
        ))}
        <span className="sr-only">Chargement des candidatures…</span>
      </div>
    );
  }

  return (
    <section id="candidatures" className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          <Tooltip content="Liste des candidatures pour cette offre. Filtrez par statut ou étape, consultez les scores de match et gérez le pipeline." side="bottom">
            <span>
              Candidatures ({list.length})
              {pipelineFilter && ` · ${pipelineFilteredList.length} à cette étape`}
              {(scoreMinFilter || pipelineFilter) && filteredList.length !== pipelineFilteredList.length && ` · ${filteredList.length} affichées`}
              {pipelineFilteredList.length > 0 && scoresLoadedCount > 0 && (
                <span className="text-sm font-normal text-[var(--muted-foreground)]">
                  {" "}({scoresLoadedCount} avec score)
                </span>
              )}
            </span>
          </Tooltip>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--muted)]/50 text-sm">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "" ? "bg-[var(--secondary)] text-[var(--primary)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"}`}
            >
              Toutes
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("applied")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"}`}
            >
              Postulées
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("saved")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "saved" ? "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"}`}
            >
              Enregistrées
            </button>
          </div>
          <select
            value={pipelineFilter}
            onChange={(e) => setPipelineFilter(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
            aria-label="Filtrer par étape du pipeline"
          >
            <option value="">Toutes les étapes</option>
            {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <Tooltip content="Afficher uniquement les candidatures avec un score de match supérieur ou égal au seuil" side="bottom">
            <select
              value={scoreMinFilter}
              onChange={(e) => setScoreMinFilter(e.target.value as ScoreFilterValue)}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Filtrer par score de match"
            >
              {SCORE_FILTER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Tooltip>
          <Tooltip content="Trier la liste : par date, nom ou score de match" side="bottom">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Trier les candidatures"
            >
              <option value="date">Plus récentes</option>
              <option value="name">Nom A–Z</option>
              <option value="scoreDesc">Meilleur match d&apos;abord</option>
              <option value="scoreAsc">Score croissant</option>
            </select>
          </Tooltip>
          <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--muted)]/50 text-sm">
            <Tooltip content="Vue cartes" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-md p-1.5 ${viewMode === "cards" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
                aria-label="Vue cartes"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </Tooltip>
            <Tooltip content="Vue liste" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
                aria-label="Vue liste"
              >
                <List className="h-4 w-4" />
              </button>
            </Tooltip>
            <Tooltip content="Vue Kanban (pipeline)" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`rounded-md p-1.5 ${viewMode === "kanban" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
                aria-label="Vue Kanban"
              >
                <Columns3 className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
          <Tooltip content="Tableau des résultats des tests côte à côte" side="bottom">
            <button
              type="button"
              onClick={() => setComparisonOpen((o) => !o)}
              className={`rounded-lg border border-[var(--border)] px-2 py-1.5 text-sm gap-1.5 inline-flex items-center ${comparisonOpen ? "bg-[var(--secondary)] text-[var(--primary)]" : "bg-[var(--muted)]/50 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
              aria-label="Tableau des tests"
            >
              <Code2 className="h-4 w-4" />
              Tableau des tests
            </button>
          </Tooltip>
          {filteredList.length > 0 && (
            <Tooltip content="Télécharger la liste des candidatures en fichier CSV (Excel)" side="bottom">
              <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1.5">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </Tooltip>
          )}
          <Tooltip content={referralCode ? "Copier le lien de l'offre avec votre code cooptation (les candidatures seront reliées à vous)" : "Chargement du code cooptation…"} side="bottom">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={!referralCode}
              onClick={() => {
                if (!referralCode) return;
                const url = `${typeof window !== "undefined" ? window.location.origin : ""}/offres/${jobOfferId}?ref=${encodeURIComponent(referralCode)}`;
                void navigator.clipboard.writeText(url).then(() => toast.success("Lien cooptation copié"));
              }}
            >
              <Link2 className="h-4 w-4" />
              Partager (cooptation)
            </Button>
          </Tooltip>
          {filteredList.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={selectedIds.size > 0 ? clearSelection : selectAllFiltered}
              className="gap-1.5"
            >
              {selectedIds.size > 0 ? "Tout désélectionner" : "Sélectionner tout"}
            </Button>
          )}
        </div>
      </div>
      {comparisonOpen && (
        <Card className="mb-4 overflow-hidden rounded-xl border-[var(--border)]">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
              <span className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[var(--muted-foreground)]" />
                Comparaison des résultats des tests
              </span>
              <Button variant="ghost" size="sm" onClick={() => setComparisonOpen(false)}>
                Fermer
              </Button>
            </div>
            {comparisonLoading ? (
              <div className="p-6 text-center text-sm text-[var(--muted-foreground)]">Chargement…</div>
            ) : !comparisonData ? null : comparisonData.assessments.length === 0 ? (
              <p className="p-4 text-sm text-[var(--muted-foreground)]">Aucun test configuré pour cette offre. Ajoutez des tests dans la fiche offre.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--muted)]/30">
                      <th className="text-left px-3 py-2 font-medium text-[var(--foreground)]">Candidat</th>
                      {comparisonData.assessments.map((a) => (
                        <th key={a.id} className="text-left px-3 py-2 font-medium text-[var(--foreground)] whitespace-nowrap" title={a.type}>
                          {a.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonData.rows.map((row) => (
                      <tr key={row.applicationId} className="border-b border-[var(--border)] hover:bg-[var(--muted)]/20">
                        <td className="px-3 py-2 font-medium text-[var(--foreground)]">
                          <button
                            type="button"
                            className="text-left hover:underline"
                            onClick={() => {
                              const app = list.find((a) => a.id === row.applicationId);
                              if (app) setPreviewApp(app);
                            }}
                          >
                            {row.candidateName}
                          </button>
                        </td>
                        {comparisonData.assessments.map((a) => {
                          const res = row.results[a.id];
                          return (
                            <td key={a.id} className="px-3 py-2 text-[var(--muted-foreground)]">
                              {res?.score != null ? (
                                <span className="font-medium text-[var(--foreground)]">{res.score}/100</span>
                              ) : (
                                <span className="text-[var(--muted-foreground)]">—</span>
                              )}
                              {res?.completedAt && (
                                <span className="ml-1 text-xs text-[var(--muted-foreground)]">
                                  ({new Date(res.completedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })})
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {selectedIds.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-2">
          <span className="text-sm font-medium text-[var(--foreground)]">
            {selectedIds.size} sélectionnée{selectedIds.size > 1 ? "s" : ""}
          </span>
          <select
            value=""
            onChange={(e) => {
              const v = e.target.value;
              if (v) bulkUpdateStage(v);
              e.target.value = "";
            }}
            disabled={bulkSubmitting}
            className="rounded-md border border-[var(--input)] bg-[var(--background)] px-2 py-1.5 text-sm"
          >
            <option value="">Déplacer vers…</option>
            {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => bulkUpdateStage("rejected")}
            disabled={bulkSubmitting}
            className="text-[var(--destructive)] hover:bg-[var(--destructive)]/10"
          >
            Rejeter
          </Button>
          <Button variant="ghost" size="sm" onClick={clearSelection}>
            Annuler
          </Button>
        </div>
      )}
      {(sortBy === "scoreDesc" || sortBy === "scoreAsc") && scoresLoadingCount > 0 && filteredList.length > 0 && (
        <p className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-2 text-sm text-[var(--muted-foreground)]">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" />
          Calcul des scores en cours… L&apos;ordre peut évoluer lorsque tous les scores sont chargés.
        </p>
      )}
      {list.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
              <Briefcase className="h-6 w-6 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-3 font-medium text-[var(--foreground)]">Aucune candidature pour le moment</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
              Les candidats qui postulent ou enregistrent cette offre apparaîtront ici. Partagez le lien de l&apos;offre pour accélérer les candidatures.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" className="rounded-full" asChild>
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
              <Button size="sm" className="rounded-full" asChild>
                <Link href="/dashboard/offers">Voir mes offres</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredList.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] animate-fade-in">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
              <FileText className="h-6 w-6 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-3 font-medium text-[var(--foreground)]">Aucune candidature à afficher</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {scoreMinFilter
                ? "Aucune candidature ne correspond au filtre de score. Essayez un seuil plus bas (ex. ≥ 50 %) ou affichez tous les scores."
                : "Modifiez l&apos;étape du pipeline ou affichez toutes les candidatures pour voir la liste complète."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => { setPipelineFilter(""); setScoreMinFilter(""); }}>
                Réinitialiser les filtres
              </Button>
              {scoreMinFilter && (
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => setScoreMinFilter("")}>
                  Afficher tous les scores
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
        {viewMode === "kanban" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 overflow-x-auto pb-2">
            {kanbanData.order.map((stageKey) => {
              const stageLabel = PIPELINE_STAGE_OPTIONS.find((o) => o.value === stageKey)?.label ?? stageKey;
              const apps = kanbanData.byStage[stageKey] ?? [];
              const isDropTarget = kanbanDropTarget === stageKey;
              return (
                <div
                  key={stageKey}
                  className={`flex min-w-[180px] flex-col rounded-xl border border-[var(--border)] bg-[var(--card)] transition-colors ${isDropTarget ? "ring-2 ring-[var(--primary)] bg-[var(--primary)]/5" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setKanbanDropTarget(stageKey);
                  }}
                  onDragLeave={() => setKanbanDropTarget(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setKanbanDropTarget(null);
                    const raw = e.dataTransfer.getData("application/json");
                    if (!raw) return;
                    try {
                      const d = JSON.parse(raw) as { applicationId?: string; fromStage?: string | null };
                      if (d.applicationId && d.fromStage !== stageKey) updatePipelineStage(d.applicationId, stageKey);
                    } catch {
                      // ignore
                    }
                  }}
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-3 py-2">
                    <span className="text-sm font-semibold text-[var(--foreground)]">{stageLabel}</span>
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                      {apps.length}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-2 p-2 max-h-[calc(100vh-280px)] overflow-y-auto">
                    {apps.map((app) => {
                      const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
                      const matchPct = typeof matchData === "object" && matchData
                        ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
                        : null;
                      const isDragging = kanbanDrag?.applicationId === app.id;
                      return (
                        <li
                          key={app.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("application/json", JSON.stringify({ applicationId: app.id, fromStage: app.pipelineStage ?? null }));
                            e.dataTransfer.effectAllowed = "move";
                            setKanbanDrag({ applicationId: app.id, fromStage: app.pipelineStage ?? null });
                          }}
                          onDragEnd={() => setKanbanDrag(null)}
                          className={isDragging ? "opacity-50 cursor-grabbing" : "cursor-grab"}
                        >
                          <Card className="overflow-hidden transition-shadow hover:shadow-md">
                            <CardContent className="p-2">
                              <div className="flex items-start gap-2">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.has(app.id)}
                                  onChange={() => toggleSelection(app.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="mt-1 h-3.5 w-3.5 shrink-0 rounded border-[var(--input)]"
                                  aria-label={`Sélectionner ${app.candidate.firstName} ${app.candidate.lastName}`}
                                />
                                <button
                                type="button"
                                onClick={() => setPreviewApp(app)}
                                className="min-w-0 flex-1 flex items-start gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-lg -m-1 p-1"
                                aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                              >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] text-xs font-medium">
                                  {(app.candidate.firstName?.[0] ?? "").toUpperCase()}{(app.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-[var(--foreground)] text-sm truncate">
                                    {app.candidate.firstName} {app.candidate.lastName}
                                  </p>
                                  <p className="text-xs text-[var(--muted-foreground)] truncate">{app.candidate.currentTitle ?? "—"}</p>
                                  {matchPct != null && (
                                    <span className="mt-0.5 inline-flex items-center gap-0.5 rounded bg-[var(--primary)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                                      <Sparkles className="h-2.5 w-2.5" /> {matchPct}%
                                    </span>
                                  )}
                                  {app.screeningKnockout && (
                                    <span className="mt-0.5 inline-block rounded bg-[var(--destructive)]/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--destructive)]">
                                      Rejeté (présélection)
                                    </span>
                                  )}
                                </div>
                              </button>
                              </div>
                              <select
                                value={app.pipelineStage ?? ""}
                                onChange={(e) => updatePipelineStage(app.id, e.target.value || null)}
                                disabled={updatingStageId === app.id}
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2 w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                                aria-label="Changer l'étape du pipeline"
                              >
                                {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
                                  <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                              </select>
                            </CardContent>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : viewMode === "list" ? (
          <ul className="space-y-1 rounded-xl border border-[var(--border)] overflow-hidden">
            {filteredList.map((app) => {
              const stageLabel = app.pipelineStage ? PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage : "—";
              const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
              const matchPct = typeof matchData === "object" && matchData
                ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
                : null;
              const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
                ? (matchData.matchReel!.skillsScore <= 1 ? Math.round(matchData.matchReel!.skillsScore * 100) : Math.round(matchData.matchReel!.skillsScore))
                : null;
              const matchLoading = matchData === "loading";
              const matchTooltip = matchLoading
                ? "Calcul du score en cours…"
                : matchPct != null
                  ? skillsPct != null
                    ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                    : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                  : "";
              return (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => setPreviewApp(app)}
                    className="flex w-full items-center gap-3 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--muted)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                    aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.has(app.id)}
                      onChange={() => toggleSelection(app.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 shrink-0 rounded border-[var(--input)]"
                      aria-label={`Sélectionner ${app.candidate.firstName} ${app.candidate.lastName}`}
                    />
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] text-sm font-medium">
                      {(app.candidate.firstName?.[0] ?? "").toUpperCase()}{(app.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--foreground)] truncate">
                        {app.candidate.firstName} {app.candidate.lastName}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">{app.candidate.currentTitle ?? "—"}</p>
                    </div>
                    {!app.blindMode && (matchLoading || matchPct != null) && (
                      <Tooltip content={matchTooltip} side="top">
                        <span className="shrink-0 flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                          {matchLoading ? (
                            <span className="inline-block h-3 w-4 animate-pulse rounded bg-[var(--primary)]/30" aria-hidden />
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3" />
                              {matchPct}%
                              {skillsPct != null && skillsPct !== matchPct && (
                                <Tooltip content="Score compétences (adéquation avec les besoins du poste)" side="top">
                                  <span className="text-[10px] font-normal text-[var(--muted-foreground)]"> · Comp. {skillsPct}%</span>
                                </Tooltip>
                              )}
                            </>
                          )}
                        </span>
                      </Tooltip>
                    )}
                    <Tooltip content="Étape actuelle du candidat dans votre pipeline de recrutement" side="top">
                      <span className="shrink-0 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                        {stageLabel}
                      </span>
                    </Tooltip>
                    {app.screeningKnockout && (
                      <span className="shrink-0 rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--destructive)]">
                        Rejeté (présélection)
                      </span>
                    )}
                    <Tooltip content="Date de candidature" side="top">
                      <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                        {new Date(app.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                        {(app.applicationSource || app.utmSource || app.referredBy) && ` · ${app.referredBy ? `Coopté par ${referredByLabel(app.referredBy)}` : (app.applicationSource ?? app.utmSource)}`}
                      </span>
                    </Tooltip>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
        <ul className="space-y-2">
          {filteredList.map((app) => {
            const isBlindAnonymous = (app.blindMode && !app.identityRevealedAt) || showAnonymized(app);
            const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
            const matchPct = typeof matchData === "object" && matchData
              ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
              : null;
            const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
              ? (matchData.matchReel!.skillsScore <= 1 ? Math.round(matchData.matchReel!.skillsScore * 100) : Math.round(matchData.matchReel!.skillsScore))
              : null;
            const matchLoading = matchData === "loading";
            const matchTooltip = matchLoading
              ? "Calcul du score en cours…"
              : matchPct != null
                ? skillsPct != null
                  ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                  : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                : "";
            const CandidateBlock = (
              <>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-[var(--foreground)] group-hover:text-[var(--primary)]">
                    {app.candidate.firstName} {app.candidate.lastName}
                  </p>
                  {app.candidate.currentTitle && (
                    <p className="text-sm text-[var(--muted-foreground)]">{app.candidate.currentTitle}</p>
                  )}
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0 text-xs text-[var(--muted-foreground)]">
                    {app.candidate.location && (
                      <span className="flex items-center gap-0.5">
                        <MapPin className="h-3 shrink-0" />
                        {app.candidate.location}
                      </span>
                    )}
                    {app.candidate.yearsOfExperience != null && (
                      <span>{app.candidate.yearsOfExperience} an(s) d&apos;exp.</span>
                    )}
                    {isBlindAnonymous && (app.candidate.expectedSalaryMin != null || app.candidate.expectedSalaryMax != null) && (
                      <span>
                        Prétention : {app.candidate.expectedSalaryMin != null && app.candidate.expectedSalaryMax != null
                          ? `${app.candidate.expectedSalaryMin}–${app.candidate.expectedSalaryMax} K€`
                          : app.candidate.expectedSalaryMin != null
                            ? `≥ ${app.candidate.expectedSalaryMin} K€`
                            : `≤ ${app.candidate.expectedSalaryMax} K€`}
                      </span>
                    )}
                  </div>
                  {app.message && (
                    <p className="mt-1.5 line-clamp-2 text-sm italic text-[var(--muted-foreground)]">
                      « {app.message} »
                    </p>
                  )}
                </div>
              </>
            );
            return (
            <li key={app.id}>
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(app.id)}
                      onChange={() => toggleSelection(app.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 shrink-0 rounded border-[var(--input)]"
                      aria-label={`Sélectionner ${app.candidate.firstName} ${app.candidate.lastName}`}
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewApp(app)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 -m-1 p-1"
                      aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                    >
                      {CandidateBlock}
                    </button>
                    <div className="flex shrink-0 flex-wrap items-center gap-2" onClick={(e) => e.preventDefault()}>
                      {(matchLoading || matchPct != null) && (
                        <Tooltip content={matchTooltip} side="top">
                          <span className="flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-1 text-xs font-semibold text-[var(--primary)]">
                            {matchLoading ? "—" : <><Sparkles className="h-3.5 w-3.5" /> {matchPct}%{skillsPct != null && skillsPct !== matchPct ? ` · Comp. ${skillsPct}%` : ""}</>}
                          </span>
                        </Tooltip>
                      )}
                      <Tooltip content="Aperçu rapide" side="top">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full gap-1"
                          onClick={() => setPreviewApp(app)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Aperçu
                        </Button>
                      </Tooltip>
                      {app.status === "applied" && app.pipelineStage !== "shortlisted" && (
                        <Tooltip content="Présélectionner" side="top">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full gap-1 text-[var(--status-success)] border-[var(--status-success)] hover:bg-[var(--status-success-bg)]"
                            onClick={() => quickShortlist(app)}
                            disabled={updatingStageId === app.id}
                          >
                            <Star className="h-3.5 w-3.5" />
                            Présélectionner
                          </Button>
                        </Tooltip>
                      )}
                      {isBlindAnonymous && (
                        <Tooltip content="Révéler l'identité du candidat (candidature en mode anonyme Blind First)" side="top">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => revealIdentity(app.id)}
                            disabled={revealingId === app.id}
                            className="gap-1.5 text-xs"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            {revealingId === app.id ? "Révélation…" : "Révéler l'identité"}
                          </Button>
                        </Tooltip>
                      )}
                      {app.status === "applied" && (
                        <select
                          value={app.pipelineStage ?? ""}
                          onChange={(e) => updatePipelineStage(app.id, e.target.value || null)}
                          disabled={updatingStageId === app.id}
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {PIPELINE_STAGE_OPTIONS.map((o) => (
                            <option key={o.value || "empty"} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      )}
                      <Tooltip content={app.status === "applied" ? "Le candidat a postulé à cette offre" : "Le candidat a enregistré l'offre sans postuler"} side="top">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            app.status === "applied"
                              ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                              : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                          }`}
                        >
                          {app.status === "applied" ? "Postulé" : "Enregistré"}
                        </span>
                      </Tooltip>
                      {app.screeningKnockout && (
                        <span className="rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-xs font-medium text-[var(--destructive)]">
                          Rejeté (présélection)
                        </span>
                      )}
                      <Tooltip content="Date de candidature" side="top">
                        <span className="text-[var(--muted-foreground)] text-xs">
                          {new Date(app.createdAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {(app.applicationSource || app.utmSource || app.referredBy) && (
                            <> · <span className="text-[var(--muted-foreground)]">{app.referredBy ? `Coopté par ${referredByLabel(app.referredBy)}` : `Source : ${app.applicationSource ?? app.utmSource}`}</span></>
                          )}
                        </span>
                      </Tooltip>
                      {!isBlindAnonymous && (
                        <Tooltip content="Ouvrir le profil complet du candidat (avec contexte de l'offre)" side="top">
                          <Button variant="ghost" size="sm" className="rounded-full gap-1" asChild>
                            <Link href={`/dashboard/candidates/${app.candidate.id}?offerId=${jobOfferId}`} onClick={(e) => e.stopPropagation()}>
                              Profil
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                  {isBlindAnonymous && (
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      Candidature en mode anonyme (Blind First). Révélez l&apos;identité pour accéder au profil complet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </li>
          );
          })}
        </ul>
        )}
        </>
      )}
      <Drawer
        open={previewApp != null}
        onOpenChange={(open) => { if (!open) { setPreviewApp(null); setNoteInput(""); } }}
        title={previewApp ? `${previewApp.candidate.firstName} ${previewApp.candidate.lastName}` : undefined}
        side="right"
        className="max-w-[min(100vw,480px)]"
      >
        {previewApp && (
          <div className="flex flex-col gap-5 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)] font-semibold text-lg">
                {(previewApp.candidate.firstName?.[0] ?? "").toUpperCase()}{(previewApp.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
              </div>
              <div className="min-w-0 flex-1">
                {previewApp.candidate.currentTitle && (
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">{previewApp.candidate.currentTitle}</p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {previewApp.candidate.location && (
                    <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
                      <MapPin className="h-3.5 w-3.5" />
                      {previewApp.candidate.location}
                    </span>
                  )}
                  {previewApp.candidate.yearsOfExperience != null && (
                    <span className="text-[var(--muted-foreground)]">{previewApp.candidate.yearsOfExperience} an(s) d&apos;exp.</span>
                  )}
                  {!previewApp.blindMode && (previewApp.candidate.expectedSalaryMin != null || previewApp.candidate.expectedSalaryMax != null) && (
                    <span className="text-[var(--muted-foreground)]">
                      Prétention : {[previewApp.candidate.expectedSalaryMin, previewApp.candidate.expectedSalaryMax].filter((v) => v != null).join("–")} K€
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    previewApp.status === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                  }`}>
                    {previewApp.status === "applied" ? "Postulé" : "Enregistré"}
                  </span>
                  {previewApp.screeningKnockout && (
                    <span className="rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-xs font-medium text-[var(--destructive)]">
                      Rejeté (présélection)
                    </span>
                  )}
                  <span className="text-xs text-[var(--muted-foreground)]">
                    Candidature le {new Date(previewApp.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                    {(previewApp.referredBy || previewApp.applicationSource || previewApp.utmSource || previewApp.agency) && (
                      <> · {previewApp.referredBy ? `Coopté par ${referredByLabel(previewApp.referredBy)}` : previewApp.agency ? `Soumis par l'agence : ${previewApp.agency.name}` : `Source : ${previewApp.applicationSource ?? previewApp.utmSource}`}</>
                    )}
                  </span>
                </div>
                {(companyAgencies.length > 0 || previewApp.agency) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[var(--muted-foreground)]">Soumis par l&apos;agence :</span>
                    <select
                      value={previewApp.agency?.id ?? ""}
                      onChange={(e) => updateApplicationAgency(previewApp.id, e.target.value || null)}
                      disabled={agencyUpdating}
                      className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs text-[var(--foreground)]"
                    >
                      <option value="">Aucune</option>
                      {companyAgencies.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                    {companyAgenciesLoading && <span className="text-xs text-[var(--muted-foreground)]">Chargement…</span>}
                  </div>
                )}
                {previewApp.agency && (previewApp.agencyFee || previewApp.pipelineStage === "hired" || previewApp.pipelineStage === "rejected") && (
                  <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Agence — Commission & notation</h4>
                    {previewApp.agencyFee && (
                      <p className="mt-1.5 text-sm text-[var(--foreground)]">
                        Commission : {(previewApp.agencyFee.amountCents / 100).toFixed(2)} € — {previewApp.agencyFee.status === "paid" ? "Payée" : "En attente"}
                        {previewApp.agencyFee.paidAt && ` (${new Date(previewApp.agencyFee.paidAt).toLocaleDateString("fr-FR")})`}
                      </p>
                    )}
                    {previewApp.agencyRating ? (
                      <p className="mt-1.5 text-sm text-[var(--foreground)]">
                        <Star className="inline h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {previewApp.agencyRating.rating}/5
                        {previewApp.agencyRating.comment && <span className="text-[var(--muted-foreground)]"> — {previewApp.agencyRating.comment}</span>}
                      </p>
                    ) : (previewApp.pipelineStage === "hired" || previewApp.pipelineStage === "rejected") && (
                      <AgencyRatingForm
                        jobOfferId={jobOfferId}
                        applicationId={previewApp.id}
                        onRated={(rating) => {
                          setPreviewApp((p) => (p ? { ...p, agencyRating: rating } : null));
                          setList((prev) => prev.map((a) => (a.id === previewApp.id ? { ...a, agencyRating: rating } : a)));
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
            {previewApp.screeningAnswers && Object.keys(previewApp.screeningAnswers).length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-preselection">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Réponses de présélection
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {Object.entries(previewApp.screeningAnswers).map(([qId, answer]) => {
                    const q = offerScreeningQuestions?.find((x) => x.id === qId);
                    return (
                      <li key={qId} className="text-sm">
                        <span className="font-medium text-[var(--foreground)]">{q?.text ?? `Question`}</span>
                        <span className="text-[var(--muted-foreground)]"> — {answer}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {(asyncVideoResponsesLoading || asyncVideoResponses.length > 0) && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-video">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <Video className="h-3.5 w-3.5" />
                  Réponses vidéo asynchrones
                </h4>
                {asyncVideoResponsesLoading ? (
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">Chargement…</p>
                ) : (
                  <ul className="mt-2 space-y-4">
                    {asyncVideoResponses.map((r) => (
                      <li key={r.id} className="rounded-lg border border-[var(--border)]/50 bg-background p-3">
                        <p className="text-sm font-medium text-[var(--foreground)]">{r.question.questionText}</p>
                        {r.durationSeconds != null && (
                          <p className="text-xs text-[var(--muted-foreground)]">Durée : {r.durationSeconds}s</p>
                        )}
                        <video
                          src={r.videoFileUrl}
                          controls
                          className="mt-2 max-h-64 w-full rounded-md bg-black"
                          preload="metadata"
                        />
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          Envoyé le {new Date(r.submittedAt).toLocaleString("fr-FR")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <nav className="sticky top-0 z-10 flex flex-wrap gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)]/95 p-2 text-xs backdrop-blur-sm" aria-label="Aller à la section">
              <a href="#drawer-section-entretiens" className="text-[var(--primary)] hover:underline">Entretiens</a>
              <a href="#drawer-section-notes" className="text-[var(--primary)] hover:underline">Notes</a>
              <a href="#drawer-section-tests" className="text-[var(--primary)] hover:underline">Tests</a>
              {asyncVideoResponses.length > 0 && <a href="#drawer-section-video" className="text-[var(--primary)] hover:underline">Vidéo</a>}
              <a href="#drawer-section-scorecard" className="text-[var(--primary)] hover:underline">Scorecard</a>
              <a href="#drawer-section-lettre" className="text-[var(--primary)] hover:underline">Lettre d&apos;offre</a>
            </nav>
            {schedulingLinkUrl && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <Link2 className="h-3.5 w-3.5" />
                  Lien de planification
                </h4>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Envoyez ce lien au candidat pour qu&apos;il choisisse un créneau (Calendly, Cal.com, etc.).
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a
                    href={schedulingLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate text-sm text-[var(--primary)] underline"
                  >
                    {schedulingLinkUrl}
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(schedulingLinkUrl);
                        toast.success("Lien copié");
                      } catch {
                        toast.error("Copie impossible");
                      }
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copier
                  </Button>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-entretiens">
              <details className="group" open>
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  <span>Entretiens</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-2">
              {applicationInterviewsLoading ? (
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
              ) : (
                <>
                  <ul className="mt-2 max-h-28 space-y-2 overflow-y-auto">
                    {applicationInterviews.length === 0 && (
                      <li className="text-xs text-[var(--muted-foreground)]">Aucun entretien planifié.</li>
                    )}
                    {applicationInterviews.map((i) => (
                      <li key={i.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm">
                        <p className="font-medium text-[var(--foreground)]">{i.title}</p>
                        <p className="text-[10px] text-[var(--muted-foreground)]">
                          {new Date(i.scheduledAt).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} — {i.durationMinutes} min
                        </p>
                        {i.meetingUrl && (
                          <a href={i.meetingUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-block text-[10px] text-[var(--primary)] underline">
                            Lien de réunion
                          </a>
                        )}
                        <span className="ml-1 rounded bg-[var(--muted)] px-1.5 py-0.5 text-[10px] text-[var(--muted-foreground)]">{i.status === "scheduled" ? "Planifié" : i.status === "completed" ? "Terminé" : i.status === "cancelled" ? "Annulé" : "No-show"}</span>
                      </li>
                    ))}
                  </ul>
                  <form
                    className="mt-2 flex flex-wrap gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!previewApp?.id || !jobOfferId || !newInterviewDate.trim()) return;
                      const scheduledAt = new Date(`${newInterviewDate}T${newInterviewTime}`);
                      if (isNaN(scheduledAt.getTime())) {
                        toast.error("Date ou heure invalide");
                        return;
                      }
                      setAddingInterview(true);
                      try {
                        const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/interviews`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            scheduledAt: scheduledAt.toISOString(),
                            durationMinutes: newInterviewDuration,
                            title: newInterviewTitle.trim() || "Entretien",
                            meetingUrl: newInterviewMeetingUrl.trim() || undefined,
                          }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (res.ok) {
                          setApplicationInterviews((prev) => [data, ...prev]);
                          setNewInterviewDate("");
                          setNewInterviewTime("10:00");
                          setNewInterviewTitle("Entretien");
                          setNewInterviewMeetingUrl("");
                          toast.success("Entretien ajouté");
                        } else {
                          toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                        }
                      } finally {
                        setAddingInterview(false);
                      }
                    }}
                  >
                    <input
                      type="date"
                      value={newInterviewDate}
                      onChange={(e) => setNewInterviewDate(e.target.value)}
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                      required
                    />
                    <input
                      type="time"
                      value={newInterviewTime}
                      onChange={(e) => setNewInterviewTime(e.target.value)}
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    />
                    <select
                      value={newInterviewDuration}
                      onChange={(e) => setNewInterviewDuration(Number(e.target.value))}
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    >
                      <option value={30}>30 min</option>
                      <option value={45}>45 min</option>
                      <option value={60}>1 h</option>
                      <option value={90}>1 h 30</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Titre"
                      value={newInterviewTitle}
                      onChange={(e) => setNewInterviewTitle(e.target.value)}
                      className="min-w-[80px] rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    />
                    <input
                      type="url"
                      placeholder="Lien réunion (optionnel)"
                      value={newInterviewMeetingUrl}
                      onChange={(e) => setNewInterviewMeetingUrl(e.target.value)}
                      className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    />
                    <Button type="submit" size="sm" disabled={addingInterview || !newInterviewDate.trim()}>
                      {addingInterview ? "…" : "Ajouter"}
                    </Button>
                  </form>
                </>
              )}
                </div>
              </details>
            </div>
            {applicationInterviews.length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <Link2 className="h-3.5 w-3.5" />
                  Lien feedback intervieweur
                </h4>
                <p className="mt-1 text-[10px] text-[var(--muted-foreground)]">
                  Envoyer un lien à un manager / intervieweur pour qu&apos;il dépose son feedback sans compte.
                </p>
                <div className="mt-2 space-y-2">
                  {applicationInterviews.map((inv) => {
                    const linkData = feedbackLinks.find((f) => f.id === inv.id);
                    const tokens = linkData?.tokens ?? [];
                    return (
                    <div key={inv.id}>
                      <p className="text-[10px] font-medium text-[var(--foreground)]">{inv.title} — {new Date(inv.scheduledAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                      {tokens.length === 0 ? (
                        <p className="text-[10px] text-[var(--muted-foreground)]">Aucun lien créé.</p>
                      ) : (
                        <ul className="mt-0.5 space-y-1">
                          {tokens.map((t) => (
                            <li key={t.id} className="flex flex-wrap items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[10px]">
                              <span className="text-[var(--muted-foreground)]">{t.invitedEmail || "Lien"}</span>
                              <span className="text-[var(--muted-foreground)]">· expire {new Date(t.expiresAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                              {t.submittedAt ? <span className="rounded bg-[var(--status-success-bg)] px-1 text-[var(--status-success)]">Reçu</span> : <span className="rounded bg-[var(--muted)] px-1 text-[var(--muted-foreground)]">En attente</span>}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 gap-0.5 px-1"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(t.url);
                                    toast.success("Lien copié");
                                  } catch { toast.error("Copie impossible"); }
                                }}
                              >
                                <Copy className="h-3 w-3" /> Copier
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <input
                          type="email"
                          placeholder="Email (optionnel)"
                          value={feedbackLinkInterviewId === inv.id ? feedbackLinkEmail : ""}
                          onChange={(e) => { setFeedbackLinkInterviewId(inv.id); setFeedbackLinkEmail(e.target.value); }}
                          className="min-w-[120px] rounded border border-input bg-background px-2 py-1 text-[10px]"
                        />
                        <Button
                          type="button"
                          size="sm"
                          className="h-6 text-[10px]"
                          disabled={feedbackLinkCreating}
                          onClick={async () => {
                            if (!jobOfferId || !previewApp?.id) return;
                            setFeedbackLinkCreating(true);
                            try {
                              const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/interviews/${inv.id}/feedback-link`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ expiresInDays: 7, invitedEmail: feedbackLinkEmail.trim() || undefined }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (res.ok && data.url) {
                                setFeedbackLinks((prev) => {
                                  const existing = prev.find((p) => p.id === inv.id);
                                  const newToken = { id: data.id, url: data.url, expiresAt: data.expiresAt, invitedEmail: data.invitedEmail ?? null, submittedAt: null, createdAt: new Date().toISOString() };
                                  if (existing) return prev.map((p) => (p.id === inv.id ? { ...p, tokens: [newToken, ...p.tokens] } : p));
                                  return [...prev, { id: inv.id, title: inv.title, scheduledAt: inv.scheduledAt, tokens: [newToken] }];
                                });
                                await navigator.clipboard.writeText(data.url);
                                toast.success("Lien créé et copié");
                                setFeedbackLinkInterviewId("");
                                setFeedbackLinkEmail("");
                              } else {
                                toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                              }
                            } finally {
                              setFeedbackLinkCreating(false);
                            }
                          }}
                        >
                          {feedbackLinkCreating ? "…" : "Créer"}
                        </Button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
            {applicationInterviews.length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Feedback au candidat
                </h4>
                <p className="mt-1 text-[10px] text-[var(--muted-foreground)]">
                  Rédigez le feedback envoyé au candidat après l&apos;entretien (sous 48h recommandé). Un rappel vous sera envoyé si non fait.
                </p>
                <div className="mt-2 space-y-3">
                  {applicationInterviews.map((inv) => {
                    const sentAt = inv.candidateFeedbackSentAt;
                    const text = inv.recruiterFeedbackToCandidate ?? candidateFeedbackDraft[inv.id] ?? "";
                    const isOver48h = new Date(inv.scheduledAt).getTime() < Date.now() - 48 * 60 * 60 * 1000;
                    return (
                      <div key={inv.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-2">
                        <p className="text-xs font-medium text-[var(--foreground)]">{inv.title}</p>
                        <p className="text-[10px] text-[var(--muted-foreground)]">
                          {new Date(inv.scheduledAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </p>
                        {sentAt ? (
                          <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                            Feedback envoyé au candidat le {new Date(sentAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}.
                          </p>
                        ) : (
                          <>
                            {isOver48h && (
                              <p className="mt-1 text-[10px] font-medium text-amber-600 dark:text-amber-500">
                                À envoyer sous 48h — un rappel vous a été envoyé par email si configuré.
                              </p>
                            )}
                            <textarea
                              placeholder="Rédigez le feedback pour le candidat…"
                              value={text}
                              onChange={(e) => setCandidateFeedbackDraft((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                              className="mt-1.5 w-full min-h-[80px] rounded border border-input bg-background px-2 py-1.5 text-xs"
                              rows={3}
                            />
                            <Button
                              size="sm"
                              className="mt-1.5"
                              disabled={!text.trim() || candidateFeedbackSendingId === inv.id}
                              onClick={async () => {
                                if (!previewApp?.id || !jobOfferId || !text.trim()) return;
                                setCandidateFeedbackSendingId(inv.id);
                                try {
                                  const patchRes = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/interviews/${inv.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ recruiterFeedbackToCandidate: text.trim() }),
                                  });
                                  if (!patchRes.ok) {
                                    const err = await patchRes.json().catch(() => ({}));
                                    toast.error((err as { error?: string }).error ?? "Une erreur s'est produite. Réessayez.");
                                    return;
                                  }
                                  const sendRes = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/interviews/${inv.id}/send-feedback-to-candidate`, { method: "POST" });
                                  const sendData = await sendRes.json().catch(() => ({}));
                                  if (sendRes.ok) {
                                    setApplicationInterviews((prev) =>
                                      prev.map((i) => (i.id === inv.id ? { ...i, candidateFeedbackSentAt: sendData.sentAt, recruiterFeedbackToCandidate: text.trim() } : i))
                                    );
                                    toast.success("Feedback envoyé au candidat");
                                  } else {
                                    toast.error((sendData as { error?: string }).error ?? "Erreur lors de l'envoi. Réessayez.");
                                  }
                                } finally {
                                  setCandidateFeedbackSendingId(null);
                                }
                              }}
                            >
                              {candidateFeedbackSendingId === inv.id ? "Envoi…" : "Envoyer le feedback au candidat"}
                            </Button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {interviewGuidesForDrawerLoading ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <ClipboardList className="h-3.5 w-3.5" />
                  Guide pour cet entretien
                </h4>
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
              </div>
            ) : interviewGuidesForDrawer.length > 0 ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <ClipboardList className="h-3.5 w-3.5" />
                  Guide pour cet entretien
                </h4>
                <div className="mt-2 max-h-48 space-y-3 overflow-y-auto">
                  {interviewGuidesForDrawer.map((guide) => (
                    <div key={guide.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5">
                      <p className="text-xs font-medium text-[var(--foreground)]">{guide.name}</p>
                      {guide.questions.length === 0 ? (
                        <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">Aucune question.</p>
                      ) : (
                        <ol className="mt-1 list-decimal list-inside space-y-0.5 text-xs text-[var(--foreground)]">
                          {guide.questions.map((q) => (
                            <li key={q.id}>
                              {q.questionText}
                              {q.criterionName && <span className="text-[10px] text-[var(--muted-foreground)]"> ({q.criterionName})</span>}
                              {q.starHint && <span className="block text-[10px] text-[var(--muted-foreground)] pl-4">STAR: {q.starHint}</span>}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {applicationAssessmentsLoading ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-tests">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                    <Code2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Tests</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                  </summary>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                </details>
              </div>
            ) : applicationAssessments.length > 0 ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-tests">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                    <Code2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Tests</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                  </summary>
                <div className="mt-2 space-y-3">
                  {applicationAssessments.map((a) => (
                    <div key={a.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-2">
                      <p className="text-xs font-medium text-[var(--foreground)]">{a.name}</p>
                      <p className="text-[10px] text-[var(--muted-foreground)]">
                        {a.type === "technical" ? "Technique" : a.type === "case_study" ? "Cas pratique" : "Personnalité"}
                      </p>
                      {a.result ? (
                        <div className="mt-1.5 text-xs">
                          {a.result.score != null && <span className="font-medium">{a.result.score}/100</span>}
                          {a.result.recruiterNote && <p className="mt-0.5 text-[var(--muted-foreground)]">{a.result.recruiterNote}</p>}
                          {a.result.completedAt && <p className="text-[10px] text-[var(--muted-foreground)]">{new Date(a.result.completedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</p>}
                        </div>
                      ) : null}
                      <form
                        className="mt-2 flex flex-wrap gap-2 items-end"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const form = e.currentTarget;
                          const scoreVal = (form.querySelector('input[name="score"]') as HTMLInputElement)?.value;
                          const noteVal = (form.querySelector('textarea[name="note"]') as HTMLTextAreaElement)?.value;
                          if (!previewApp?.id || !jobOfferId) return;
                          setAssessmentResultSavingId(a.id);
                          try {
                            const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/assessment-results`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                assessmentId: a.id,
                                score: scoreVal !== "" && scoreVal != null ? parseInt(scoreVal, 10) : null,
                                recruiterNote: noteVal?.trim() || null,
                              }),
                            });
                            const postData = await res.json().catch(() => ({}));
                            if (res.ok) {
                              const data = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/assessment-results`).then((r) => r.json()).catch(() => ({ assessments: [] }));
                              setApplicationAssessments(data.assessments ?? []);
                              toast.success("Résultat enregistré");
                            } else {
                              toast.error(postData?.error ?? "Une erreur s'est produite. Réessayez.");
                            }
                          } finally {
                            setAssessmentResultSavingId(null);
                          }
                        }}
                      >
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[10px] text-[var(--muted-foreground)]">Score (0-100)</span>
                          <input type="number" name="score" min={0} max={100} defaultValue={a.result?.score ?? ""} className="w-16 rounded border border-input bg-background px-1.5 py-1 text-xs" placeholder="—" />
                        </label>
                        <label className="flex flex-1 min-w-0 flex-col gap-0.5">
                          <span className="text-[10px] text-[var(--muted-foreground)]">Note</span>
                          <textarea name="note" rows={2} defaultValue={a.result?.recruiterNote ?? ""} className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-1 text-xs" placeholder="Commentaire optionnel" />
                        </label>
                        <Button type="submit" size="sm" disabled={assessmentResultSavingId === a.id}>
                          {assessmentResultSavingId === a.id ? "…" : a.result ? "Modifier" : "Enregistrer"}
                        </Button>
                      </form>
                    </div>
                  ))}
                </div>
                </details>
              </div>
            ) : null}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-notes">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span>Notes d&apos;équipe</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-2">
              <ul className="max-h-32 space-y-2 overflow-y-auto">
                {applicationNotes.length === 0 && (
                  <li className="text-xs text-[var(--muted-foreground)]">Aucune note.</li>
                )}
                {applicationNotes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm">
                    {n.content}
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {n.visibility && (
                        <span className="rounded bg-[var(--muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                          {n.visibility === "private" ? "Privé" : n.visibility === "manager" ? "Manager" : "Équipe"}
                        </span>
                      )}
                      <span className="text-[10px] text-[var(--muted-foreground)]">
                        {new Date(n.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <form
                className="mt-2 flex flex-wrap gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const content = noteInput.trim();
                  if (!content || !previewApp?.id || !jobOfferId) return;
                  setNoteSubmitting(true);
                  try {
                    const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/notes`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ content, visibility: noteVisibility }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      setApplicationNotes((prev) => [{ id: data.id, content: data.content, createdAt: data.createdAt, visibility: data.visibility }, ...prev]);
                      setNoteInput("");
                      toast.success("Note ajoutée");
                    } else {
                      toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                    }
                  } finally {
                    setNoteSubmitting(false);
                  }
                }}
              >
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Ajouter une note… (@userId pour mentionner un collègue)"
                  className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                  maxLength={5000}
                  disabled={noteSubmitting}
                />
                <select
                  value={noteVisibility}
                  onChange={(e) => setNoteVisibility(e.target.value as "private" | "team" | "manager")}
                  className="rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                  title="Visible par"
                  aria-label="Visibilité de la note"
                >
                  <option value="team">Équipe</option>
                  <option value="manager">Manager</option>
                  <option value="private">Privé</option>
                </select>
                <Button type="submit" size="sm" disabled={noteSubmitting || !noteInput.trim()}>
                  Ajouter
                </Button>
              </form>
                </div>
              </details>
            </div>
            {scorecardCriteria.length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-scorecard">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                    <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                    <span>Grille d&apos;évaluation</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                  </summary>
                {scorecardLoading ? (
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">Chargement…</p>
                ) : (
                <div className="mt-2 space-y-3">
                    {scorecardCriteria.map((c) => (
                      <div key={c.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-2">
                        <p className="text-sm font-medium text-[var(--foreground)]">{c.name}{c.description ? ` — ${c.description}` : ""}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <select
                            value={scorecardForm[c.id]?.rating ?? ""}
                            onChange={(e) => setScorecardForm((prev) => ({ ...prev, [c.id]: { ...prev[c.id], rating: e.target.value } }))}
                            className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                          >
                            <option value="">—</option>
                            <option value="strong_yes">Strong Yes</option>
                            <option value="yes">Yes</option>
                            <option value="no">No</option>
                            <option value="strong_no">Strong No</option>
                          </select>
                          <input
                            type="text"
                            value={scorecardForm[c.id]?.comment ?? ""}
                            onChange={(e) => setScorecardForm((prev) => ({ ...prev, [c.id]: { ...prev[c.id], comment: e.target.value } }))}
                            placeholder="Commentaire (optionnel)"
                            className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
                            maxLength={2000}
                          />
                        </div>
                      </div>
                    ))}
                    <Button
                      size="sm"
                      disabled={scorecardSaving}
                      onClick={async () => {
                        if (!previewApp?.id || !jobOfferId) return;
                        setScorecardSaving(true);
                        try {
                          const evaluations = scorecardCriteria
                            .filter((c) => (scorecardForm[c.id]?.rating ?? "") !== "")
                            .map((c) => ({
                              criterionId: c.id,
                              rating: scorecardForm[c.id].rating,
                              comment: scorecardForm[c.id].comment?.trim() || undefined,
                            }));
                          const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/scorecard`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ evaluations }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (res.ok) {
                            const form: Record<string, { rating: string; comment: string }> = {};
                            scorecardCriteria.forEach((c) => {
                              const ev = (data.evaluations ?? []).find((e: ScorecardEval) => e.criterionId === c.id);
                              form[c.id] = { rating: ev?.rating ?? "", comment: ev?.comment ?? "" };
                            });
                            setScorecardForm(form);
                            toast.success("Scorecard enregistrée");
                          } else {
                            toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                          }
                        } finally {
                          setScorecardSaving(false);
                        }
                      }}
                    >
                      {scorecardSaving ? "Enregistrement…" : "Enregistrer la grille"}
                    </Button>
                  </div>
                )}
                </details>
              </div>
            )}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3" id="drawer-section-lettre">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] [&::-webkit-details-marker]:hidden">
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>Lettre d&apos;offre</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
              <div className="mt-2">
              {offerLetterLoading ? (
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">Chargement…</p>
              ) : offerLetter && offerLetter.status !== "draft" && offerLetter.status !== "pending_approval" ? (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-[var(--foreground)]">
                    Envoyée le {offerLetter.sentAt ? new Date(offerLetter.sentAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—"}
                    {offerLetter.status === "expired" && " (expirée)"}
                    {offerLetter.status === "signed" && (
                      <> — Signée par le candidat{offerLetter.signedAt ? ` le ${new Date(offerLetter.signedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : ""}</>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Lien onboarding :</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={handoffUrlInput}
                      onChange={(e) => setHandoffUrlInput(e.target.value)}
                      className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={handoffUrlSaving}
                      onClick={async () => {
                        if (!previewApp?.id || !jobOfferId) return;
                        setHandoffUrlSaving(true);
                        try {
                          const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ handoffUrl: handoffUrlInput.trim() || null }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (res.ok) {
                            setOfferLetter((prev) => prev ? { ...prev, handoffUrl: data.letter?.handoffUrl ?? null } : null);
                            toast.success("Lien enregistré");
                          } else {
                            toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                          }
                        } finally {
                          setHandoffUrlSaving(false);
                        }
                      }}
                    >
                      {handoffUrlSaving ? "…" : "Enregistrer"}
                    </Button>
                  </div>
                  {offerLetter.handoffUrl && (
                    <p className="text-xs">
                      <a href={offerLetter.handoffUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] underline">
                        Ouvrir le lien onboarding
                      </a>
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border)]">
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Date de démarrage :</label>
                    <input
                      type="date"
                      value={startDateInput}
                      onChange={(e) => setStartDateInput(e.target.value)}
                      className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={startDateSaving}
                      onClick={async () => {
                        if (!previewApp?.id || !jobOfferId) return;
                        setStartDateSaving(true);
                        try {
                          const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ startDate: startDateInput.trim() || null }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (res.ok) {
                            setOfferLetter((prev) => prev ? { ...prev, startDate: data.letter?.startDate ?? null } : null);
                            toast.success("Date enregistrée");
                          } else {
                            toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                          }
                        } finally {
                          setStartDateSaving(false);
                        }
                      }}
                    >
                      {startDateSaving ? "…" : "Enregistrer"}
                    </Button>
                  </div>
                  <div className="pt-2 border-t border-[var(--border)]">
                    <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1.5">Checklist onboarding</p>
                    {(offerLetter.onboardingChecklistItems ?? []).length === 0 ? (
                      <p className="text-xs text-[var(--muted-foreground)]">Aucune tâche. Ajoutez-en ci-dessous.</p>
                    ) : (
                      <ul className="space-y-1">
                        {(offerLetter.onboardingChecklistItems ?? []).map((item) => (
                          <li key={item.id} className="flex items-center gap-2 text-sm">
                            <button
                              type="button"
                              disabled={checklistTogglingId === item.id}
                              onClick={async () => {
                                if (!previewApp?.id || !jobOfferId) return;
                                setChecklistTogglingId(item.id);
                                try {
                                  const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/checklist/${item.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ done: !item.done }),
                                  });
                                  if (res.ok) {
                                    const data = await res.json();
                                    setOfferLetter((prev) => prev && prev.onboardingChecklistItems
                                      ? { ...prev, onboardingChecklistItems: prev.onboardingChecklistItems.map((i) => i.id === item.id ? { ...i, done: data.item?.done ?? !item.done } : i) }
                                      : prev);
                                  }
                                } finally {
                                  setChecklistTogglingId(null);
                                }
                              }}
                              className="shrink-0 rounded border border-[var(--border)] bg-background p-0.5 min-w-[18px] min-h-[18px] flex items-center justify-center"
                              aria-label={item.done ? "Marquer non fait" : "Marquer fait"}
                            >
                              {item.done ? <Check className="h-3.5 w-3.5 text-[var(--primary)]" /> : null}
                            </button>
                            <span className={item.done ? "line-through text-[var(--muted-foreground)]" : ""}>
                              <span className="font-medium">{item.role}</span> — {item.label}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="ml-auto h-6 w-6 p-0 text-destructive hover:text-destructive"
                              aria-label="Supprimer"
                              onClick={async () => {
                                if (!previewApp?.id || !jobOfferId) return;
                                try {
                                  const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/checklist/${item.id}`, { method: "DELETE" });
                                  if (res.ok) {
                                    setOfferLetter((prev) => prev && prev.onboardingChecklistItems
                                      ? { ...prev, onboardingChecklistItems: prev.onboardingChecklistItems.filter((i) => i.id !== item.id) }
                                      : prev);
                                    toast.success("Tâche supprimée");
                                  }
                                } catch {}
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <select
                        value={newChecklistRole}
                        onChange={(e) => setNewChecklistRole(e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-sm w-24"
                      >
                        <option value="IT">IT</option>
                        <option value="Manager">Manager</option>
                        <option value="Finance">Finance</option>
                        <option value="RH">RH</option>
                        <option value="Autre">Autre</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Tâche (ex. Créer les accès)"
                        value={newChecklistLabel}
                        onChange={(e) => setNewChecklistLabel(e.target.value)}
                        className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm max-w-[200px]"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={checklistAdding || !newChecklistLabel.trim()}
                        onClick={async () => {
                          if (!previewApp?.id || !jobOfferId) return;
                          setChecklistAdding(true);
                          try {
                            const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/checklist`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ role: newChecklistRole, label: newChecklistLabel.trim() }),
                            });
                            const data = await res.json().catch(() => ({}));
                            if (res.ok) {
                              const newItem = data.item;
                              if (newItem) {
                                setOfferLetter((prev) => prev && prev.onboardingChecklistItems
                                  ? { ...prev, onboardingChecklistItems: [...prev.onboardingChecklistItems, newItem] }
                                  : prev ? { ...prev, onboardingChecklistItems: [newItem] } : prev);
                                setNewChecklistLabel("");
                                toast.success("Tâche ajoutée");
                              }
                            } else {
                              toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                            }
                          } finally {
                            setChecklistAdding(false);
                          }
                        }}
                      >
                        {checklistAdding ? "…" : "Ajouter"}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : offerLetter && offerLetter.status === "pending_approval" ? (
                <div className="mt-2 space-y-3">
                  <p className="text-sm font-medium text-[var(--foreground)]">En attente d&apos;approbation</p>
                  {offerLetter.currentApproval && (
                    <ul className="space-y-1.5 text-sm">
                      {offerLetter.currentApproval.steps.map((s) => (
                        <li key={s.id} className="flex items-center gap-2">
                          <span className={s.status === "approved" ? "text-[var(--status-success)]" : s.status === "rejected" ? "text-destructive" : ""}>
                            {s.status === "approved" ? "✓" : s.status === "rejected" ? "✗" : "○"} {s.approver.firstName} {s.approver.lastName}
                            {s.status === "pending" && " (en attente)"}
                            {s.comment != null && s.comment !== "" && <span className="block text-xs text-[var(--muted-foreground)]">{s.comment}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {offerLetter.currentApproval && currentRecruiterId && (() => {
                    const pendingStep = offerLetter.currentApproval.steps.find((s) => s.status === "pending");
                    const isPendingApprover = pendingStep?.approver.id === currentRecruiterId;
                    if (!isPendingApprover || !pendingStep) return null;
                    return (
                      <div className="pt-2 border-t border-[var(--border)] space-y-2">
                        <p className="text-xs font-medium text-[var(--muted-foreground)]">Vous êtes le validateur en attente.</p>
                        <textarea
                          placeholder="Commentaire (optionnel)"
                          value={approvalComment}
                          onChange={(e) => setApprovalComment(e.target.value)}
                          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm min-h-[60px]"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={approvalResponding}
                            onClick={async () => {
                              if (!previewApp?.id || !jobOfferId) return;
                              setApprovalResponding(true);
                              try {
                                const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/approval/respond`, {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ stepId: pendingStep.id, approved: true, comment: approvalComment.trim() || undefined }),
                                });
                                if (res.ok) {
                                  const r = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`);
                                  const data = await r.json().catch(() => ({}));
                                  setOfferLetter(data.letter ?? null);
                                  setApprovalComment("");
                                  toast.success("Approbation enregistrée");
                                } else {
                                  const err = await res.json().catch(() => ({}));
                                  toast.error(err.error ?? "Une erreur s'est produite. Réessayez.");
                                }
                              } finally {
                                setApprovalResponding(false);
                              }
                            }}
                          >
                            {approvalResponding ? "…" : "Approuver"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive"
                            disabled={approvalResponding}
                            onClick={async () => {
                              if (!previewApp?.id || !jobOfferId) return;
                              setApprovalResponding(true);
                              try {
                                const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/approval/respond`, {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ stepId: pendingStep.id, approved: false, comment: approvalComment.trim() || undefined }),
                                });
                                if (res.ok) {
                                  const r = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`);
                                  const data = await r.json().catch(() => ({}));
                                  setOfferLetter(data.letter ?? null);
                                  setApprovalComment("");
                                  toast.success("Refus enregistré");
                                } else {
                                  const err = await res.json().catch(() => ({}));
                                  toast.error(err.error ?? "Une erreur s'est produite. Réessayez.");
                                }
                              } finally {
                                setApprovalResponding(false);
                              }
                            }}
                          >
                            Refuser
                          </Button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  {offerLetterTemplates.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Modèle :</label>
                      <select
                        value=""
                        onChange={(e) => {
                          const id = e.target.value;
                          if (id) {
                            const t = offerLetterTemplates.find((x) => x.id === id);
                            if (t) setOfferLetterBody(t.body);
                          }
                        }}
                        className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                      >
                        <option value="">Personnalisé</option>
                        {offerLetterTemplates.map((t) => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
                      <span className="text-xs text-[var(--muted-foreground)]">Variables remplacées à l&apos;envoi : prénom, poste, entreprise, salaire.</span>
                    </div>
                  )}
                  <textarea
                    value={offerLetterBody}
                    onChange={(e) => setOfferLetterBody(e.target.value)}
                    placeholder="Contenu de la lettre d'offre (HTML ou texte)..."
                    className="min-h-[120px] w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                    rows={5}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={offerLetterSaving || !offerLetterBody.trim()}
                      onClick={async () => {
                        if (!previewApp?.id || !jobOfferId) return;
                        setOfferLetterSaving(true);
                        try {
                          const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ bodyHtml: offerLetterBody.trim(), sendEmail: false }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (res.ok) {
                            setOfferLetter(data.letter);
                            toast.success("Brouillon enregistré");
                          } else {
                            toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
                          }
                        } finally {
                          setOfferLetterSaving(false);
                        }
                      }}
                    >
                      {offerLetterSaving ? "Enregistrement…" : "Enregistrer brouillon"}
                    </Button>
                    <Button
                      size="sm"
                      disabled={offerLetterSaving || !offerLetterBody.trim()}
                      onClick={async () => {
                        if (!previewApp?.id || !jobOfferId) return;
                        setOfferLetterSaving(true);
                        try {
                          const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ bodyHtml: offerLetterBody.trim(), sendEmail: true }),
                          });
                          if (res.ok) {
                            const data = await res.json();
                            setOfferLetter(data.letter);
                            toast.success("Lettre envoyée au candidat");
                          } else {
                            const err = await res.json().catch(() => ({}));
                            toast.error(err.error ?? "Une erreur s'est produite. Réessayez.");
                          }
                        } finally {
                          setOfferLetterSaving(false);
                        }
                      }}
                    >
                      Envoyer au candidat
                    </Button>
                    {offerLetter && offerLetter.status === "draft" && (
                      <>
                        {!showApprovalPicker ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={offerLetterSaving || !offerLetterBody.trim()}
                            onClick={async () => {
                              setShowApprovalPicker(true);
                              if (companyRecruitersForApproval.length === 0) {
                                const r = await fetch("/api/recruiters/company/recruiters");
                                const data = await r.json().catch(() => ({}));
                                const list = Array.isArray(data.recruiters) ? data.recruiters : [];
                                setCompanyRecruitersForApproval(list);
                                setSelectedApproverIds(new Set());
                              }
                            }}
                          >
                            Soumettre pour approbation
                          </Button>
                        ) : (
                          <div className="w-full pt-2 border-t border-[var(--border)] space-y-2">
                            <p className="text-xs font-medium text-[var(--muted-foreground)]">Sélectionnez les approbateurs</p>
                            {companyRecruitersForApproval.length === 0 ? (
                              <p className="text-xs text-[var(--muted-foreground)]">Chargement…</p>
                            ) : (
                              <ul className="space-y-1">
                                {companyRecruitersForApproval.map((rec) => (
                                  <li key={rec.id}>
                                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={selectedApproverIds.has(rec.id)}
                                        onChange={(e) => {
                                          setSelectedApproverIds((prev) => {
                                            const next = new Set(prev);
                                            if (e.target.checked) next.add(rec.id);
                                            else next.delete(rec.id);
                                            return next;
                                          });
                                        }}
                                        className="rounded border-input"
                                      />
                                      {rec.firstName} {rec.lastName}
                                    </label>
                                  </li>
                                ))}
                              </ul>
                            )}
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                disabled={approvalSubmitting || selectedApproverIds.size === 0}
                                onClick={async () => {
                                  if (!previewApp?.id || !jobOfferId) return;
                                  setApprovalSubmitting(true);
                                  try {
                                    const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter/submit-for-approval`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        approverRecruiterIds: Array.from(selectedApproverIds),
                                        bodyHtml: offerLetterBody.trim(),
                                      }),
                                    });
                                    const data = await res.json().catch(() => ({}));
                                    if (res.ok && data.approval) {
                                      const r = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/offer-letter`);
                                      const letterData = await r.json().catch(() => ({}));
                                      setOfferLetter(letterData.letter ?? null);
                                      setShowApprovalPicker(false);
                                      setSelectedApproverIds(new Set());
                                      toast.success("Demande d'approbation envoyée");
                                    } else {
                                      toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
                                    }
                                  } finally {
                                    setApprovalSubmitting(false);
                                  }
                                }}
                              >
                                {approvalSubmitting ? "…" : "Soumettre"}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={approvalSubmitting}
                                onClick={() => { setShowApprovalPicker(false); setSelectedApproverIds(new Set()); }}
                              >
                                Annuler
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
              </div>
            </details>
            </div>
            {matchLoading && (
              <p className="text-sm text-[var(--muted-foreground)]">Calcul du score de match…</p>
            )}
            {!matchLoading && matchScore && !previewApp.blindMode && (
              <>
                {/* Match Réel — Score compétences + 3 dimensions */}
                {(matchScore.matchReel != null && (matchScore.matchReel.skillsScore != null || matchScore.matchReel.overall != null)) && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                      Match Réel — Score de réussite prévisionnelle
                    </h4>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {matchScore.matchReel.overall != null && (
                        <Tooltip content="Score global de réussite prévisionnelle (synthèse des 3 dimensions ci-dessous)" side="top">
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                            <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score global</p>
                            <p className="text-lg font-bold text-[var(--primary)]">{matchScore.matchReel.overall} %</p>
                          </div>
                        </Tooltip>
                      )}
                      <Tooltip content="Adéquation des compétences du candidat avec les besoins du poste" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score compétences</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.skillsScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Compatibilité du contexte de travail (rythme, autonomie, environnement) candidat / offre" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Contexte de travail</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.workContextScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Stabilité et cohérence du parcours (durée moyenne par poste, évolution)" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Trajectoire</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.trajectoryScore ?? "—"} %</p>
                          {matchScore.matchReel.trajectorySummary && matchScore.matchReel.trajectorySummary.totalJobs > 0 && (
                            <Tooltip content="Durée moyenne passée par poste (indicateur de stabilité)" side="top">
                              <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                                ~{matchScore.matchReel.trajectorySummary.averageTenureMonths} mois / poste
                              </p>
                            </Tooltip>
                          )}
                        </div>
                      </Tooltip>
                    </div>
                    {(matchScore.matchReel.strengths?.length > 0 || matchScore.matchReel.concerns?.length > 0) && (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-4">
                        {matchScore.matchReel.strengths?.length > 0 && (
                          <Tooltip content="Atouts du candidat par rapport à l'offre" side="top">
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points forts</p>
                              <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                                {matchScore.matchReel.strengths.map((s, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
                                    {s}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </Tooltip>
                        )}
                        {matchScore.matchReel.concerns?.length > 0 && (
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points d&apos;attention</p>
                            <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                              {matchScore.matchReel.concerns.map((c, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)]" />
                                  {c}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                    {matchScore.matchReel.alerts?.length > 0 && (
                      <Tooltip content="Alertes importantes à prendre en compte" side="top">
                        <div className="mt-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-bg)]/50 p-2 text-xs text-[var(--foreground)]">
                          {matchScore.matchReel.alerts.map((a, i) => (
                            <p key={i}>{a}</p>
                          ))}
                        </div>
                      </Tooltip>
                    )}
                  </div>
                )}
                {/* Synthèse match (IA) — explanation + recommendations */}
                {(matchScore.explanation || (matchScore.recommendations && matchScore.recommendations.length > 0)) && (
                  <Tooltip content="Synthèse et recommandations générées par l'IA à partir du profil et de l'offre" side="top">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                        Synthèse match
                      </h4>
                      {matchScore.explanation && (
                        <p className="mt-2 text-sm text-[var(--foreground)]">{matchScore.explanation}</p>
                      )}
                      {matchScore.recommendations && matchScore.recommendations.length > 0 && (
                        <div className="mt-2">
                          <Tooltip content="Suggestions pour la suite du recrutement" side="top">
                            <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Recommandations</p>
                          </Tooltip>
                          <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                            {matchScore.recommendations.map((r, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-[var(--primary)]">•</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </Tooltip>
                )}
                {/* Fallback: only overall % when no matchReel */}
                {!(matchScore.matchReel != null && (matchScore.matchReel.skillsScore != null || matchScore.matchReel.overall != null)) && matchScore.overallScore != null && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Pertinence pour cette offre</h4>
                    <p className="mt-2">
                      <span className="rounded-full bg-[var(--primary)]/20 px-3 py-1 text-sm font-semibold text-[var(--primary)]">
                        {matchScore.overallScore <= 1 ? Math.round(matchScore.overallScore * 100) : Math.round(matchScore.overallScore)}% match
                      </span>
                    </p>
                    {matchScore.explanation && <p className="mt-2 text-sm text-[var(--muted-foreground)]">{matchScore.explanation}</p>}
                  </div>
                )}
              </>
            )}
            {previewApp.message && (
              <Tooltip content="Message laissé par le candidat lors de sa candidature" side="top">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Message du candidat</h4>
                  <p className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-sm text-[var(--foreground)] whitespace-pre-wrap italic">
                    « {previewApp.message} »
                  </p>
                </div>
              </Tooltip>
            )}
            {previewApp.status === "applied" && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">Étape du pipeline</h4>
                <select
                  value={previewApp.pipelineStage ?? ""}
                  onChange={(e) => updatePipelineStage(previewApp.id, e.target.value || null)}
                  disabled={updatingStageId === previewApp.id}
                  className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                >
                  {PIPELINE_STAGE_OPTIONS.map((o) => (
                    <option key={o.value || "empty"} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
              {previewApp.status === "applied" && previewApp.pipelineStage !== "shortlisted" && (
                <Tooltip content="Marquer ce candidat comme présélectionné pour cette offre" side="top">
                  <Button size="sm" className="rounded-full gap-1.5" onClick={() => quickShortlist(previewApp)} disabled={updatingStageId === previewApp.id}>
                    <Star className="h-4 w-4" />
                    Présélectionner
                  </Button>
                </Tooltip>
              )}
              {(previewApp.blindMode && !previewApp.identityRevealedAt) || showAnonymized(previewApp) ? (
                <Tooltip content={previewApp.blindMode ? "Révéler l'identité du candidat (candidature en mode anonyme)" : "Révéler l'identité du candidat (présélection anonyme)"} side="top">
                  <Button variant="outline" size="sm" className="rounded-full gap-1.5" onClick={() => revealIdentity(previewApp.id)} disabled={revealingId === previewApp.id}>
                    <EyeOff className="h-4 w-4" />
                    {revealingId === previewApp.id ? "Révélation…" : "Révéler l'identité"}
                  </Button>
                </Tooltip>
              ) : (
                <Tooltip content="Ouvrir le profil complet du candidat avec le contexte de cette offre" side="top">
                  <Button variant="default" size="sm" className="rounded-full gap-1.5" asChild>
                    <Link href={`/dashboard/candidates/${previewApp.candidate.id}?offerId=${jobOfferId}`} onClick={() => setPreviewApp(null)}>
                      Voir le profil complet
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Tooltip>
              )}
            </div>
            <p className="text-[11px] text-[var(--muted-foreground)]">Échap pour fermer</p>
          </div>
        )}
      </Drawer>
    </section>
  );
}
