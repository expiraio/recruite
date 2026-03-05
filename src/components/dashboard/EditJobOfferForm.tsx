"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Users, Trash2, Plus, Code2, FileText, Binoculars, HelpCircle, GripVertical, Columns3, Zap, Banknote, ClipboardList, ChevronDown, ChevronRight, CheckCircle2, XCircle, Clock, Share2, CheckCircle, Calendar, Palette, Eye, Video } from "lucide-react";
import { computeInclusivityScore } from "@/lib/inclusivity-score";
import { EMPLOYMENT_LABELS, WORK_MODE_LABELS } from "@/lib/offer-labels";
import { TIMEZONE_OPTIONS } from "@/lib/timezones";

type TeamMember = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  photoUrl: string | null;
  isManager: boolean;
  displayOrder: number;
};

type Offer = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  workMode: string | null;
  timezone?: string | null;
  skillsKeywords: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  benefits: string | null;
  teamTenureSummary?: string | null;
  teamLastDeparture?: string | null;
  status: string;
  workStyle?: string | null;
  workEnvironment?: string | null;
  autonomyNeed?: string | null;
  workPace?: string | null;
  scout?: boolean;
  screeningQuestions?: Array<{ id: string; text: string; type: "yes_no" | "multiple_choice"; options?: string[]; knockoutValues: string[] }> | null;
  pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null;
  anonymousUntilStage?: string | null;
  schedulingLinkUrl?: string | null;
  companyId?: string | null;
  openToAgencies?: boolean;
  agencyBrief?: string | null;
  agencyBriefDeadline?: string | null;
  company?: { companyName: string } | null;
  currentApproval?: {
    id: string;
    status: string;
    submittedAt: string;
    submittedBy: { id: string; firstName: string; lastName: string };
    steps: Array<{
      id: string;
      stepOrder: number;
      approver: { id: string; firstName: string; lastName: string };
      status: string;
      commentedAt?: string | null;
      comment?: string | null;
    }>;
  } | null;
};

type PreHireMission = {
  id: string;
  title: string;
  description: string;
  type: string;
  estimatedHours: number;
  rewardCents: number;
  deadline: string;
  status: string;
  _count?: { submissions: number };
};

export function EditJobOfferForm({
  offer,
  pendingApprovalStepId = null,
  className = "",
}: {
  offer: Offer;
  pendingApprovalStepId?: string | null;
  className?: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(offer.title);
  const [description, setDescription] = useState(offer.description);
  const [location, setLocation] = useState(offer.location ?? "");
  const [employmentType, setEmploymentType] = useState(offer.employmentType ?? "");
  const [seniority, setSeniority] = useState(offer.seniority ?? "");
  const [workMode, setWorkMode] = useState(offer.workMode ?? "");
  const [timezone, setTimezone] = useState(offer.timezone ?? "");
  const [skillsKeywords, setSkillsKeywords] = useState(offer.skillsKeywords ?? "");
  const [salaryMin, setSalaryMin] = useState(offer.salaryMin != null ? String(offer.salaryMin) : "");
  const [salaryMax, setSalaryMax] = useState(offer.salaryMax != null ? String(offer.salaryMax) : "");
  const [benefits, setBenefits] = useState(offer.benefits ?? "");
  const [teamTenureSummary, setTeamTenureSummary] = useState(offer.teamTenureSummary ?? "");
  const [teamLastDeparture, setTeamLastDeparture] = useState(offer.teamLastDeparture ?? "");
  const [workStyle, setWorkStyle] = useState(offer.workStyle ?? "");
  const [workEnvironment, setWorkEnvironment] = useState(offer.workEnvironment ?? "");
  const [autonomyNeed, setAutonomyNeed] = useState(offer.autonomyNeed ?? "");
  const [workPace, setWorkPace] = useState(offer.workPace ?? "");
  const [scout, setScout] = useState(!!offer.scout);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const inclusivityResult = useMemo(() => computeInclusivityScore(title, description), [title, description]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [newMember, setNewMember] = useState({ name: "", role: "", bio: "", isManager: false });
  const [addingMember, setAddingMember] = useState(false);
  const [missions, setMissions] = useState<PreHireMission[]>([]);
  const [missionsLoading, setMissionsLoading] = useState(true);
  const [newMission, setNewMission] = useState({
    title: "",
    description: "",
    type: "other" as "code" | "design" | "other",
    estimatedHours: "2",
    rewardCents: "8000",
    deadline: "",
  });
  const [addingMission, setAddingMission] = useState(false);
  const [submissionsMissionId, setSubmissionsMissionId] = useState<string | null>(null);
  const [submissionsData, setSubmissionsData] = useState<{
    mission: { id: string; title: string; rewardCents?: number };
    submissions: Array<{
      id: string;
      content: string | null;
      status: string;
      recruiterFeedback: string | null;
      paidAt: string | null;
      createdAt: string;
      candidate: { id: string; firstName: string; lastName: string; currentTitle: string | null };
    }>;
  } | null>(null);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [submissionsViewMode, setSubmissionsViewMode] = useState<"list" | "comparison">("list");
  const [submissionFeedbackDraft, setSubmissionFeedbackDraft] = useState<Record<string, string>>({});
  const [submissionFeedbackSaving, setSubmissionFeedbackSaving] = useState<Record<string, boolean>>({});
  const [submissionStatusSaving, setSubmissionStatusSaving] = useState<Record<string, boolean>>({});

  type ScorecardCriterionItem = { id: string; name: string; description: string | null; displayOrder: number };
  const [scorecardCriteria, setScorecardCriteria] = useState<ScorecardCriterionItem[]>([]);
  const [scorecardLoading, setScorecardLoading] = useState(true);
  const [newCriterionName, setNewCriterionName] = useState("");
  const [newCriterionDesc, setNewCriterionDesc] = useState("");
  const [addingCriterion, setAddingCriterion] = useState(false);

  type ScreeningQuestionItem = { id: string; text: string; type: "yes_no" | "multiple_choice"; options?: string[]; knockoutValues: string[] };
  const [screeningQuestions, setScreeningQuestions] = useState<ScreeningQuestionItem[]>(() => {
    const raw = (offer as { screeningQuestions?: unknown }).screeningQuestions;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((q: unknown) => {
        const x = q as Record<string, unknown>;
        return {
          id: typeof x.id === "string" ? x.id : crypto.randomUUID(),
          text: typeof x.text === "string" ? x.text : "",
          type: (x.type === "multiple_choice" ? "multiple_choice" : "yes_no") as "yes_no" | "multiple_choice",
          options: Array.isArray(x.options) ? (x.options as string[]) : undefined,
          knockoutValues: Array.isArray(x.knockoutValues) ? (x.knockoutValues as string[]) : ["Non"],
        };
      });
    }
    return [];
  });

  const DEFAULT_PIPELINE_STAGES = [
    { value: "viewed", label: "En cours d'examen", displayOrder: 0 },
    { value: "shortlisted", label: "Présélectionné", displayOrder: 1 },
    { value: "interview", label: "Entretien", displayOrder: 2 },
    { value: "offer", label: "Offre", displayOrder: 3 },
    { value: "hired", label: "Embauché", displayOrder: 4 },
    { value: "rejected", label: "Refusé", displayOrder: 5 },
  ];
  type PipelineStageItem = { value: string; label: string; displayOrder: number };
  const [pipelineStages, setPipelineStages] = useState<PipelineStageItem[]>(() => {
    const raw = (offer as { pipelineStages?: unknown }).pipelineStages;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw
        .map((s: unknown) => {
          const x = s as Record<string, unknown>;
          return {
            value: typeof x.value === "string" ? x.value : "",
            label: typeof x.label === "string" ? x.label : "",
            displayOrder: typeof x.displayOrder === "number" ? x.displayOrder : 0,
          };
        })
        .filter((s) => s.value.trim() && s.label.trim())
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((s, i) => ({ ...s, displayOrder: i }));
    }
    return DEFAULT_PIPELINE_STAGES.map((s, i) => ({ ...s, displayOrder: i }));
  });

  const [anonymousUntilStage, setAnonymousUntilStage] = useState<string>(
    (offer as { anonymousUntilStage?: string | null }).anonymousUntilStage ?? ""
  );

  const [schedulingLinkUrl, setSchedulingLinkUrl] = useState<string>(
    (offer as { schedulingLinkUrl?: string | null }).schedulingLinkUrl ?? ""
  );
  const [openToAgencies, setOpenToAgencies] = useState<boolean>(
    (offer as { openToAgencies?: boolean }).openToAgencies ?? false
  );
  const [agencyBrief, setAgencyBrief] = useState<string>(
    (offer as { agencyBrief?: string | null }).agencyBrief ?? ""
  );
  const [agencyBriefDeadline, setAgencyBriefDeadline] = useState<string>(
    (offer as { agencyBriefDeadline?: string | null }).agencyBriefDeadline
      ? String((offer as { agencyBriefDeadline?: string | null }).agencyBriefDeadline).slice(0, 10)
      : ""
  );

  type InterviewSlotItem = { id: string; startAt: string; endAt: string; booked: boolean; createdAt: string };
  const [interviewSlots, setInterviewSlots] = useState<InterviewSlotItem[]>([]);
  const [interviewSlotsLoading, setInterviewSlotsLoading] = useState(false);
  const [newSlotStart, setNewSlotStart] = useState("");
  const [newSlotEnd, setNewSlotEnd] = useState("");
  const [addingSlot, setAddingSlot] = useState(false);
  const [calendlyImportLoading, setCalendlyImportLoading] = useState(false);
  const [calendlyImportError, setCalendlyImportError] = useState<string | null>(null);
  const [calendlyImportedSlots, setCalendlyImportedSlots] = useState<{ startAt: string; endAt: string }[]>([]);

  type PipelineAutomationItem = {
    id: string;
    triggerType: string;
    sourceStage: string;
    action: string;
    config: { templateKey?: string; subject?: string; body?: string; daysThreshold?: number; webhookUrl?: string };
    displayOrder: number;
  };
  const [automations, setAutomations] = useState<PipelineAutomationItem[]>([]);
  const [automationsLoading, setAutomationsLoading] = useState(true);
  const [newAutoStage, setNewAutoStage] = useState("");
  const [newAutoTemplate, setNewAutoTemplate] = useState<"stage_change" | "application_received" | "rejection">("stage_change");
  const [newAutoAction, setNewAutoAction] = useState<"send_email" | "notify_slack" | "send_sms" | "send_whatsapp">("send_email");
  const [newAutoSlackWebhook, setNewAutoSlackWebhook] = useState("");
  const [newAutoSmsBody, setNewAutoSmsBody] = useState("");
  const [addingAutomation, setAddingAutomation] = useState(false);
  const [newStaleStage, setNewStaleStage] = useState("");
  const [newStaleDays, setNewStaleDays] = useState("5");
  const [newStaleAction, setNewStaleAction] = useState<"notify_recruiter" | "notify_slack">("notify_recruiter");
  const [newStaleSlackWebhook, setNewStaleSlackWebhook] = useState("");
  const [addingStaleAutomation, setAddingStaleAutomation] = useState(false);

  type RecruitmentCostItem = { id: string; amountCents: number; type: string; source: string | null; note: string | null; createdAt: string };
  const [recruitmentCosts, setRecruitmentCosts] = useState<RecruitmentCostItem[]>([]);
  const [recruitmentCostsLoading, setRecruitmentCostsLoading] = useState(true);
  const [approval, setApproval] = useState<{
    id: string;
    status: string;
    submittedAt: string;
    submittedBy: { id: string; firstName: string; lastName: string };
    steps: Array<{
      id: string;
      stepOrder: number;
      approver: { id: string; firstName: string; lastName: string };
      status: string;
      commentedAt?: string | null;
      comment?: string | null;
    }>;
  } | null>(offer.currentApproval ?? null);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [companyRecruiters, setCompanyRecruiters] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [selectedApproverIds, setSelectedApproverIds] = useState<string[]>([]);
  const [approvalRespondComment, setApprovalRespondComment] = useState("");
  const [approvalResponding, setApprovalResponding] = useState(false);
  const [newCostEuros, setNewCostEuros] = useState("");
  const [newCostType, setNewCostType] = useState<"board" | "agency" | "internal">("board");
  const [newCostSource, setNewCostSource] = useState("");
  const [addingCost, setAddingCost] = useState(false);

  type JobBoardWithPosting = {
    board: { id: string; name: string; slug: string; urlTemplate: string | null };
    posting: { id: string; status: string; postedAt: string | null; costCents: number | null; externalId: string | null; note: string | null } | null;
  };
  const [boardsWithPostings, setBoardsWithPostings] = useState<JobBoardWithPosting[]>([]);
  const [jobPostingsLoading, setJobPostingsLoading] = useState(true);
  const [postingUpdating, setPostingUpdating] = useState<string | null>(null);

  type InterviewGuideQuestionItem = { id: string; questionText: string; criterionId: string | null; criterionName: string | null; starHint: string | null; displayOrder: number };
  type InterviewGuideItem = { id: string; name: string; displayOrder: number; questions: InterviewGuideQuestionItem[] };
  const [interviewGuides, setInterviewGuides] = useState<InterviewGuideItem[]>([]);
  const [interviewGuidesLoading, setInterviewGuidesLoading] = useState(true);
  const [newGuideName, setNewGuideName] = useState("");
  const [addingGuide, setAddingGuide] = useState(false);
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(null);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionCriterionId, setNewQuestionCriterionId] = useState("");
  const [newQuestionStarHint, setNewQuestionStarHint] = useState("");
  const [addingQuestionToGuideId, setAddingQuestionToGuideId] = useState<string | null>(null);

  type AssessmentItem = { id: string; name: string; type: string; displayOrder: number };
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [assessmentsLoading, setAssessmentsLoading] = useState(true);
  const [newAssessmentName, setNewAssessmentName] = useState("");
  const [newAssessmentType, setNewAssessmentType] = useState<"technical" | "case_study" | "personality">("technical");
  const [addingAssessment, setAddingAssessment] = useState(false);

  type AsyncVideoQuestionItem = { id: string; questionText: string; displayOrder: number; maxDurationSeconds: number | null };
  const [asyncVideoQuestions, setAsyncVideoQuestions] = useState<AsyncVideoQuestionItem[]>([]);
  const [asyncVideoQuestionsLoading, setAsyncVideoQuestionsLoading] = useState(true);
  const [newAsyncVideoQuestionText, setNewAsyncVideoQuestionText] = useState("");
  const [newAsyncVideoQuestionMaxSec, setNewAsyncVideoQuestionMaxSec] = useState<string>("");
  const [addingAsyncVideoQuestion, setAddingAsyncVideoQuestion] = useState(false);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/team-members`)
      .then((r) => (r.ok ? r.json() : { teamMembers: [] }))
      .then((data) => setTeamMembers(data.teamMembers ?? []))
      .catch(() => setTeamMembers([]))
      .finally(() => setTeamLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/missions`)
      .then((r) => (r.ok ? r.json() : { missions: [] }))
      .then((data) => setMissions(data.missions ?? []))
      .catch(() => setMissions([]))
      .finally(() => setMissionsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/scorecard-criteria`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setScorecardCriteria(Array.isArray(data) ? data : []))
      .catch(() => setScorecardCriteria([]))
      .finally(() => setScorecardLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/automations`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setAutomations(Array.isArray(data) ? data : []))
      .catch(() => setAutomations([]))
      .finally(() => setAutomationsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/recruitment-costs`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRecruitmentCosts(Array.isArray(data) ? data : []))
      .catch(() => setRecruitmentCosts([]))
      .finally(() => setRecruitmentCostsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/job-postings`)
      .then((r) => (r.ok ? r.json() : { boardsWithPostings: [] }))
      .then((data) => setBoardsWithPostings(Array.isArray(data.boardsWithPostings) ? data.boardsWithPostings : []))
      .catch(() => setBoardsWithPostings([]))
      .finally(() => setJobPostingsLoading(false));
  }, [offer.id]);

  const showApprovalSection = offer.status === "draft" && !!offer.companyId;
  useEffect(() => {
    if (!showApprovalSection) return;
    setApprovalLoading(true);
    Promise.all([
      fetch(`/api/recruiters/job-offers/${offer.id}/approval`).then((r) => (r.ok ? r.json() : { approval: null })),
      fetch("/api/recruiters/company/recruiters").then((r) => (r.ok ? r.json() : { recruiters: [] })),
    ])
      .then(([approvalRes, recruitersRes]) => {
        setApproval(approvalRes.approval ?? null);
        setCompanyRecruiters(Array.isArray((recruitersRes as { recruiters?: unknown }).recruiters) ? (recruitersRes as { recruiters: Array<{ id: string; firstName: string; lastName: string }> }).recruiters : []);
      })
      .catch(() => {})
      .finally(() => setApprovalLoading(false));
  }, [offer.id, showApprovalSection]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/assessments`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setAssessments(Array.isArray(data) ? data : []))
      .catch(() => setAssessments([]))
      .finally(() => setAssessmentsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/async-video-questions`)
      .then((r) => (r.ok ? r.json() : { questions: [] }))
      .then((data) => {
        const list = Array.isArray((data as { questions?: AsyncVideoQuestionItem[] }).questions) ? (data as { questions: AsyncVideoQuestionItem[] }).questions : [];
        setAsyncVideoQuestions(list);
      })
      .catch(() => setAsyncVideoQuestions([]))
      .finally(() => setAsyncVideoQuestionsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetch(`/api/recruiters/job-offers/${offer.id}/interview-guides`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setInterviewGuides(list.map((g: { id: string; name: string; displayOrder: number; questions?: Array<{ id: string; questionText: string; criterionId: string | null; criterionName: string | null; starHint: string | null; displayOrder: number }> }) => ({
          id: g.id,
          name: g.name,
          displayOrder: g.displayOrder,
          questions: (g.questions ?? []).map((q) => ({
            id: q.id,
            questionText: q.questionText,
            criterionId: q.criterionId,
            criterionName: q.criterionName ?? null,
            starHint: q.starHint ?? null,
            displayOrder: q.displayOrder,
          })),
        })));
      })
      .catch(() => setInterviewGuides([]))
      .finally(() => setInterviewGuidesLoading(false));
  }, [offer.id]);

  const fetchInterviewSlots = useCallback(() => {
    setInterviewSlotsLoading(true);
    fetch(`/api/recruiters/job-offers/${offer.id}/slots?days=14`)
      .then((r) => (r.ok ? r.json() : { slots: [] }))
      .then((data) => setInterviewSlots(Array.isArray(data.slots) ? data.slots : []))
      .catch(() => setInterviewSlots([]))
      .finally(() => setInterviewSlotsLoading(false));
  }, [offer.id]);

  useEffect(() => {
    fetchInterviewSlots();
  }, [fetchInterviewSlots]);

  const isDirty = useMemo(() => {
    if (title.trim() !== (offer.title ?? "")) return true;
    if (description.trim() !== (offer.description ?? "")) return true;
    if ((location ?? "").trim() !== (offer.location ?? "").trim()) return true;
    if ((employmentType ?? "").trim() !== (offer.employmentType ?? "").trim()) return true;
    if ((seniority ?? "").trim() !== (offer.seniority ?? "").trim()) return true;
    if ((workMode ?? "") !== (offer.workMode ?? "")) return true;
    if ((skillsKeywords ?? "").trim() !== (offer.skillsKeywords ?? "").trim()) return true;
    const min = salaryMin ? parseInt(salaryMin, 10) : null;
    const max = salaryMax ? parseInt(salaryMax, 10) : null;
    if (min !== (offer.salaryMin ?? null) || max !== (offer.salaryMax ?? null)) return true;
    if ((benefits ?? "").trim() !== (offer.benefits ?? "").trim()) return true;
    if ((teamTenureSummary ?? "").trim() !== (offer.teamTenureSummary ?? "").trim()) return true;
    if ((teamLastDeparture ?? "").trim() !== (offer.teamLastDeparture ?? "").trim()) return true;
    if ((workStyle ?? "") !== (offer.workStyle ?? "")) return true;
    if ((workEnvironment ?? "") !== (offer.workEnvironment ?? "")) return true;
    if ((autonomyNeed ?? "") !== (offer.autonomyNeed ?? "")) return true;
    if ((workPace ?? "") !== (offer.workPace ?? "")) return true;
    if (scout !== (offer.scout ?? false)) return true;
    if ((anonymousUntilStage ?? "").trim() !== (offer.anonymousUntilStage ?? "").trim()) return true;
    if ((schedulingLinkUrl ?? "").trim() !== (offer.schedulingLinkUrl ?? "").trim()) return true;
    if (openToAgencies !== (offer.openToAgencies ?? false)) return true;
    if ((agencyBrief ?? "").trim() !== (offer.agencyBrief ?? "").trim()) return true;
    const deadlineStr = agencyBriefDeadline ? agencyBriefDeadline.slice(0, 10) : "";
    const offerDeadlineStr = offer.agencyBriefDeadline ? String(offer.agencyBriefDeadline).slice(0, 10) : "";
    if (deadlineStr !== offerDeadlineStr) return true;
    const sq = screeningQuestions.length > 0 ? screeningQuestions : null;
    const offerSq = offer.screeningQuestions ?? null;
    if (JSON.stringify(sq) !== JSON.stringify(offerSq)) return true;
    const ps = pipelineStages.length > 0 ? pipelineStages.map((s, i) => ({ value: s.value, label: s.label, displayOrder: i })) : null;
    const offerPs = offer.pipelineStages ?? null;
    if (JSON.stringify(ps) !== JSON.stringify(offerPs)) return true;
    return false;
  }, [offer, title, description, location, employmentType, seniority, workMode, skillsKeywords, salaryMin, salaryMax, benefits, teamTenureSummary, teamLastDeparture, workStyle, workEnvironment, autonomyNeed, workPace, scout, anonymousUntilStage, schedulingLinkUrl, openToAgencies, agencyBrief, agencyBriefDeadline, screeningQuestions, pipelineStages]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty && !saving) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, saving]);

  async function addInterviewSlot() {
    if (!newSlotStart.trim() || !newSlotEnd.trim()) return;
    const start = new Date(newSlotStart);
    const end = new Date(newSlotEnd);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      toast.error("Dates invalides (début < fin)");
      return;
    }
    setAddingSlot(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/slots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt: start.toISOString(), endAt: end.toISOString() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchInterviewSlots();
        setNewSlotStart("");
        setNewSlotEnd("");
        toast.success("Créneau ajouté");
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingSlot(false);
    }
  }

  async function removeInterviewSlot(slotId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/slots/${slotId}`, { method: "DELETE" });
    if (res.ok) {
      setInterviewSlots((prev) => prev.filter((s) => s.id !== slotId));
      toast.success("Créneau supprimé");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
    }
  }

  async function fetchCalendlySlots() {
    setCalendlyImportError(null);
    setCalendlyImportLoading(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/slots/import-calendly?days=14`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.slots)) {
        setCalendlyImportedSlots(data.slots);
        if (data.slots.length === 0) toast.info("Aucun créneau disponible sur Calendly pour les 14 prochains jours");
        else toast.success(`${data.slots.length} créneau(x) récupéré(s) depuis Calendly`);
      } else {
        setCalendlyImportedSlots([]);
        setCalendlyImportError(data.error ?? "Impossible de récupérer les créneaux Calendly");
        toast.error(data.error ?? "Erreur import Calendly");
      }
    } catch {
      setCalendlyImportedSlots([]);
      setCalendlyImportError("Erreur réseau");
      toast.error("Erreur import Calendly");
    } finally {
      setCalendlyImportLoading(false);
    }
  }

  async function createCalendlySlots() {
    if (calendlyImportedSlots.length === 0) return;
    setAddingSlot(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/slots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slots: calendlyImportedSlots }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCalendlyImportedSlots([]);
        setCalendlyImportError(null);
        await fetchInterviewSlots();
        toast.success("Créneaux créés depuis Calendly");
      } else {
        toast.error(data.error ?? "Erreur création des créneaux");
      }
    } finally {
      setAddingSlot(false);
    }
  }

  async function addScorecardCriterion() {
    if (!newCriterionName.trim()) return;
    setAddingCriterion(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/scorecard-criteria`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCriterionName.trim(), description: newCriterionDesc.trim() || undefined }),
      });
      if (res.ok) {
        const c = await res.json();
        setScorecardCriteria((prev) => [...prev, c]);
        setNewCriterionName("");
        setNewCriterionDesc("");
        toast.success("Critère ajouté");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingCriterion(false);
    }
  }

  async function removeScorecardCriterion(criterionId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/scorecard-criteria/${criterionId}`, { method: "DELETE" });
    if (res.ok) {
      setScorecardCriteria((prev) => prev.filter((c) => c.id !== criterionId));
      toast.success("Critère supprimé");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  const stageOptions = pipelineStages.length > 0 ? pipelineStages : DEFAULT_PIPELINE_STAGES;
  const templateLabels: Record<string, string> = {
    stage_change: "Mise à jour d'étape (générique)",
    application_received: "Accusé de réception",
    rejection: "Refus",
  };

  async function addAutomation() {
    const sourceStage = newAutoStage || stageOptions[0]?.value || "viewed";
    setAddingAutomation(true);
    try {
      const isSlack = newAutoAction === "notify_slack";
      const isSms = newAutoAction === "send_sms";
      const isWhatsApp = newAutoAction === "send_whatsapp";
      if (isSlack) {
        const url = newAutoSlackWebhook.trim();
        if (!url || !url.startsWith("https://")) {
          toast.error("L'URL du webhook Slack doit commencer par https://");
          setAddingAutomation(false);
          return;
        }
      }
      const config = isSlack
        ? { webhookUrl: newAutoSlackWebhook.trim() }
        : isSms || isWhatsApp
          ? { body: newAutoSmsBody.trim() || undefined }
          : { templateKey: newAutoTemplate };
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/automations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          triggerType: "stage_entered",
          sourceStage,
          action: newAutoAction,
          config,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setAutomations((prev) => [...prev, created]);
        setNewAutoStage("");
        if (isSlack) setNewAutoSlackWebhook("");
        if (isSms || isWhatsApp) setNewAutoSmsBody("");
        toast.success("Automatisation ajoutée");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingAutomation(false);
    }
  }

  async function addStaleAutomation() {
    const sourceStage = newStaleStage || stageOptions.find((s) => s.value !== "hired" && s.value !== "rejected")?.value || "viewed";
    const days = Math.min(365, Math.max(1, parseInt(newStaleDays, 10) || 5));
    const isSlack = newStaleAction === "notify_slack";
    if (isSlack) {
      const url = newStaleSlackWebhook.trim();
      if (!url || !url.startsWith("https://")) {
        toast.error("L'URL du webhook Slack doit commencer par https://");
        return;
      }
    }
    setAddingStaleAutomation(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/automations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          triggerType: "stage_stale",
          sourceStage,
          action: newStaleAction,
          config: isSlack ? { daysThreshold: days, webhookUrl: newStaleSlackWebhook.trim() } : { daysThreshold: days },
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setAutomations((prev) => [...prev, created]);
        setNewStaleDays("5");
        if (isSlack) setNewStaleSlackWebhook("");
        toast.success("Alerte délai ajoutée");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingStaleAutomation(false);
    }
  }

  async function removeRecruitmentCost(costId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/recruitment-costs/${costId}`, { method: "DELETE" });
    if (res.ok) {
      setRecruitmentCosts((prev) => prev.filter((c) => c.id !== costId));
      toast.success("Coût supprimé");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  function copyOfferLinkToBoard(boardSlug: string) {
    const base = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${base}/offres/${offer.id}?utm_source=${encodeURIComponent(boardSlug)}&utm_medium=job_board`;
    navigator.clipboard.writeText(url).then(() => toast.success("Lien copié dans le presse-papier")).catch(() => toast.error("Copie impossible"));
  }

  async function markPostingAsPublished(boardId: string) {
    setPostingUpdating(boardId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/job-postings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobBoardId: boardId, status: "published" }),
      });
      if (res.ok) {
        const updated = await res.json();
        setBoardsWithPostings((prev) =>
          prev.map((b) =>
            b.board.id === boardId
              ? { ...b, posting: { id: updated.id, status: "published", postedAt: updated.postedAt ?? new Date().toISOString(), costCents: updated.costCents, externalId: updated.externalId, note: updated.note } }
              : b
          )
        );
        toast.success("Marqué comme publié");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setPostingUpdating(null);
    }
  }

  async function submitForApproval() {
    if (selectedApproverIds.length === 0) {
      toast.error("Sélectionnez au moins un approbateur");
      return;
    }
    setSubmittingApproval(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/submit-for-approval`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approverRecruiterIds: selectedApproverIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setApproval(data.approval ?? null);
        setSelectedApproverIds([]);
        toast.success("Demande d'approbation envoyée");
      } else {
        toast.error(data.error ?? "Erreur lors de l'envoi");
      }
    } finally {
      setSubmittingApproval(false);
    }
  }

  async function respondToApproval(approved: boolean) {
    if (!pendingApprovalStepId) return;
    setApprovalResponding(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/approval/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId: pendingApprovalStepId, approved, comment: approvalRespondComment.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(approved ? "Offre approuvée" : "Offre refusée");
        router.refresh();
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setApprovalResponding(false);
    }
  }

  async function addInterviewGuide() {
    if (!newGuideName.trim()) return;
    setAddingGuide(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/interview-guides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newGuideName.trim() }),
      });
      if (res.ok) {
        const g = await res.json();
        setInterviewGuides((prev) => [...prev, g]);
        setNewGuideName("");
        setExpandedGuideId(g.id);
        toast.success("Guide ajouté");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingGuide(false);
    }
  }

  async function removeInterviewGuide(guideId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/interview-guides/${guideId}`, { method: "DELETE" });
    if (res.ok) {
      setInterviewGuides((prev) => prev.filter((g) => g.id !== guideId));
      if (expandedGuideId === guideId) setExpandedGuideId(null);
      toast.success("Guide supprimé");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function addAssessment() {
    if (!newAssessmentName.trim()) return;
    setAddingAssessment(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/assessments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAssessmentName.trim(), type: newAssessmentType, displayOrder: assessments.length }),
      });
      if (res.ok) {
        const a = await res.json();
        setAssessments((prev) => [...prev, a]);
        setNewAssessmentName("");
        toast.success("Test ajouté");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingAssessment(false);
    }
  }

  async function removeAssessment(assessmentId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/assessments/${assessmentId}`, { method: "DELETE" });
    if (res.ok) {
      setAssessments((prev) => prev.filter((a) => a.id !== assessmentId));
      toast.success("Test supprimé");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function addAsyncVideoQuestion() {
    if (!newAsyncVideoQuestionText.trim()) return;
    setAddingAsyncVideoQuestion(true);
    try {
      const body: { questionText: string; maxDurationSeconds?: number } = { questionText: newAsyncVideoQuestionText.trim() };
      const sec = parseInt(newAsyncVideoQuestionMaxSec, 10);
      if (!isNaN(sec) && sec > 0) body.maxDurationSeconds = sec;
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/async-video-questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const q = await res.json();
        setAsyncVideoQuestions((prev) => [...prev, q]);
        setNewAsyncVideoQuestionText("");
        setNewAsyncVideoQuestionMaxSec("");
        toast.success("Question vidéo ajoutée");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingAsyncVideoQuestion(false);
    }
  }

  async function removeAsyncVideoQuestion(questionId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/async-video-questions/${questionId}`, { method: "DELETE" });
    if (res.ok) {
      setAsyncVideoQuestions((prev) => prev.filter((q) => q.id !== questionId));
      toast.success("Question vidéo supprimée");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function addGuideQuestion(guideId: string) {
    if (!newQuestionText.trim()) return;
    setAddingQuestionToGuideId(guideId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/interview-guides/${guideId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: newQuestionText.trim(),
          criterionId: newQuestionCriterionId.trim() || null,
          starHint: newQuestionStarHint.trim() || null,
        }),
      });
      if (res.ok) {
        const q = await res.json();
        setInterviewGuides((prev) => prev.map((g) => (g.id === guideId ? { ...g, questions: [...g.questions, q] } : g)));
        setNewQuestionText("");
        setNewQuestionCriterionId("");
        setNewQuestionStarHint("");
        toast.success("Question ajoutée");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingQuestionToGuideId(null);
    }
  }

  async function removeGuideQuestion(guideId: string, questionId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/interview-guides/${guideId}/questions/${questionId}`, { method: "DELETE" });
    if (res.ok) {
      setInterviewGuides((prev) => prev.map((g) => (g.id === guideId ? { ...g, questions: g.questions.filter((q) => q.id !== questionId) } : g)));
      toast.success("Question supprimée");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function removeAutomation(automationId: string) {
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/automations/${automationId}`, { method: "DELETE" });
    if (res.ok) {
      setAutomations((prev) => prev.filter((a) => a.id !== automationId));
      toast.success("Automatisation supprimée");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function addRecruitmentCost() {
    const euros = newCostEuros.replace(",", ".");
    const parsed = parseFloat(euros);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Montant invalide");
      return;
    }
    const amountCents = Math.round(parsed * 100);
    setAddingCost(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/recruitment-costs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          type: newCostType,
          source: newCostSource.trim() || undefined,
        }),
      });
      if (res.ok) {
        const cost = await res.json();
        setRecruitmentCosts((prev) => [cost, ...prev]);
        setNewCostEuros("");
        setNewCostSource("");
        toast.success("Coût ajouté");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setAddingCost(false);
    }
  }

  async function handleSubmit(e: React.FormEvent, publish: boolean) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Titre et description requis");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          location: location.trim() || null,
          employmentType: employmentType.trim() || null,
          seniority: seniority.trim() || null,
          workMode: workMode || null,
          timezone: timezone.trim() || null,
          skillsKeywords: skillsKeywords.trim() || null,
          salaryMin: salaryMin ? parseInt(salaryMin, 10) : null,
          salaryMax: salaryMax ? parseInt(salaryMax, 10) : null,
          benefits: benefits.trim() || null,
          teamTenureSummary: teamTenureSummary.trim() || null,
          teamLastDeparture: teamLastDeparture.trim() || null,
          workStyle: workStyle || null,
          workEnvironment: workEnvironment || null,
          autonomyNeed: autonomyNeed || null,
          workPace: workPace || null,
          scout,
          screeningQuestions: screeningQuestions.length > 0 ? screeningQuestions : null,
          pipelineStages: pipelineStages.length > 0 ? pipelineStages.map((s, i) => ({ value: s.value, label: s.label, displayOrder: i })) : null,
          anonymousUntilStage: anonymousUntilStage.trim() || null,
          schedulingLinkUrl: schedulingLinkUrl.trim() || null,
          openToAgencies,
          ...(publish ? { status: "published" as const } : {}),
        }),
      });
      if (!res.ok) {
        toast.error("Erreur lors de l'enregistrement");
        return;
      }
      toast.success(publish ? "Offre publiée" : "Offre enregistrée");
      router.push("/dashboard/offers");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Supprimer cette offre ?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Offre supprimée");
        router.push("/dashboard/offers");
        router.refresh();
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  const autoSaveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAutoSaveToastRef = useRef<number>(0);
  const AUTO_SAVE_INTERVAL_MS = 60_000;
  const AUTO_SAVE_TOAST_COOLDOWN_MS = 120_000;

  async function saveDraft() {
    if (!title.trim() || !description.trim()) return;
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          location: location.trim() || null,
          employmentType: employmentType.trim() || null,
          seniority: seniority.trim() || null,
          workMode: workMode || null,
          timezone: timezone.trim() || null,
          skillsKeywords: skillsKeywords.trim() || null,
          salaryMin: salaryMin ? parseInt(salaryMin, 10) : null,
          salaryMax: salaryMax ? parseInt(salaryMax, 10) : null,
          benefits: benefits.trim() || null,
          teamTenureSummary: teamTenureSummary.trim() || null,
          teamLastDeparture: teamLastDeparture.trim() || null,
          workStyle: workStyle || null,
          workEnvironment: workEnvironment || null,
          autonomyNeed: autonomyNeed || null,
          workPace: workPace || null,
          scout,
          screeningQuestions: screeningQuestions.length > 0 ? screeningQuestions : null,
          pipelineStages: pipelineStages.length > 0 ? pipelineStages.map((s, i) => ({ value: s.value, label: s.label, displayOrder: i })) : null,
          anonymousUntilStage: anonymousUntilStage.trim() || null,
          schedulingLinkUrl: schedulingLinkUrl.trim() || null,
          openToAgencies,
          agencyBrief: agencyBrief.trim() || null,
          agencyBriefDeadline: agencyBriefDeadline.trim() ? agencyBriefDeadline.trim().slice(0, 10) : null,
        }),
      });
      if (res.ok && Date.now() - lastAutoSaveToastRef.current > AUTO_SAVE_TOAST_COOLDOWN_MS) {
        lastAutoSaveToastRef.current = Date.now();
        toast.success("Brouillon enregistré automatiquement");
      }
    } catch {
      // ignore network errors for auto-save
    }
  }

  useEffect(() => {
    if (!isDirty || saving) {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
        autoSaveIntervalRef.current = null;
      }
      return;
    }
    const id = setInterval(() => saveDraft(), AUTO_SAVE_INTERVAL_MS);
    autoSaveIntervalRef.current = id;
    return () => {
      clearInterval(id);
      autoSaveIntervalRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- interval depends only on isDirty/saving; saveDraft uses current state via closure
  }, [isDirty, saving]);

  async function addTeamMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.role.trim()) {
      toast.error("Nom et rôle requis");
      return;
    }
    setAddingMember(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/team-members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newMember.name.trim(),
          role: newMember.role.trim(),
          bio: newMember.bio.trim() || undefined,
          isManager: newMember.isManager,
        }),
      });
      if (res.ok) {
        const member = await res.json();
        setTeamMembers((prev) => [...prev, member]);
        setNewMember({ name: "", role: "", bio: "", isManager: false });
        toast.success("Membre ajouté");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingMember(false);
    }
  }

  async function removeTeamMember(memberId: string) {
    if (!confirm("Retirer ce membre de l'équipe ?")) return;
    const res = await fetch(`/api/recruiters/job-offers/${offer.id}/team-members/${memberId}`, { method: "DELETE" });
    if (res.ok) {
      setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
      toast.success("Membre retiré");
    } else toast.error("Une erreur s'est produite. Réessayez.");
  }

  async function addMission(e: React.FormEvent) {
    e.preventDefault();
    if (!newMission.title.trim() || !newMission.description.trim() || !newMission.deadline) {
      toast.error("Titre, description et date limite requis");
      return;
    }
    const rewardCents = parseInt(String(newMission.rewardCents).replace(/\D/g, ""), 10) || 5000;
    if (rewardCents < 500 || rewardCents > 50000) {
      toast.error("Rémunération entre 5 € et 500 €");
      return;
    }
    setAddingMission(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}/missions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newMission.title.trim(),
          description: newMission.description.trim(),
          type: newMission.type,
          estimatedHours: parseInt(newMission.estimatedHours, 10) || 2,
          rewardCents,
          deadline: newMission.deadline,
        }),
      });
      if (res.ok) {
        const mission = await res.json();
        setMissions((prev) => [mission, ...prev]);
        setNewMission({ title: "", description: "", type: "other", estimatedHours: "2", rewardCents: "8000", deadline: "" });
        toast.success("Mini-mission créée et ouverte aux candidats");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingMission(false);
    }
  }

  async function closeOrDeleteMission(missionId: string, action: "close" | "delete") {
    if (action === "delete" && !confirm("Supprimer cette mission ? Les rendus seront perdus.")) return;
    if (action === "close" && !confirm("Fermer cette mission ? Les candidats ne pourront plus soumettre.")) return;
    try {
      if (action === "delete") {
        const res = await fetch(`/api/recruiters/job-offers/${offer.id}/missions/${missionId}`, { method: "DELETE" });
        if (res.ok) {
          setMissions((prev) => prev.filter((m) => m.id !== missionId));
          toast.success("Mission supprimée");
        } else toast.error("Une erreur s'est produite. Réessayez.");
      } else {
        const res = await fetch(`/api/recruiters/job-offers/${offer.id}/missions/${missionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "closed" }),
        });
        if (res.ok) {
          setMissions((prev) => prev.map((m) => (m.id === missionId ? { ...m, status: "closed" } : m)));
          toast.success("Mission fermée");
        } else toast.error("Une erreur s'est produite. Réessayez.");
      }
    } catch {
      toast.error("Une erreur s'est produite. Réessayez.");
    }
  }

  return (
    <>
    <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
      <CardContent className="pt-6">
        {pendingApprovalStepId && (
          <div className="mb-6 rounded-lg border-2 border-[var(--primary)]/50 bg-[var(--primary)]/5 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <CheckCircle2 className="h-4 w-4" />
              Demande d&apos;approbation
            </h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Vous êtes sollicité pour approuver ou refuser cette offre avant publication.
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Label className="text-xs">Commentaire (optionnel, notamment en cas de refus)</Label>
                <Input
                  value={approvalRespondComment}
                  onChange={(e) => setApprovalRespondComment(e.target.value)}
                  placeholder="Ex. : précisez les modifications à apporter"
                  className="mt-1"
                  maxLength={2000}
                />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="default" onClick={() => respondToApproval(true)} disabled={approvalResponding}>
                  {approvalResponding ? "Envoi…" : "Approuver"}
                </Button>
                <Button type="button" variant="destructive" onClick={() => respondToApproval(false)} disabled={approvalResponding}>
                  Refuser
                </Button>
              </div>
            </div>
          </div>
        )}
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
          <div>
            <Label>Titre du poste *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. : Développeur Full Stack"
              className="mt-1"
              required
            />
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              {title.length}/60 caractères
              {title.length > 60 && (
                <span className="ml-1 text-amber-600 dark:text-amber-500">— raccourcir pour Google Jobs</span>
              )}
              {title.length > 0 && title.length <= 60 && (
                <span className="ml-1">(recommandé pour Google Jobs)</span>
              )}
            </p>
          </div>
          <div>
            <Label>Description *</Label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez le poste, les missions, le profil recherché…"
              className="mt-1 w-full min-h-[120px] rounded-md border border-input bg-background px-3 py-2 "
              required
            />
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="text-sm font-semibold text-[var(--foreground)]">Score inclusivité</span>
                <span
                  className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${
                    inclusivityResult.score >= 80
                      ? "bg-green-500/20 text-green-700 dark:text-green-400"
                      : inclusivityResult.score >= 60
                        ? "bg-amber-500/20 text-amber-700 dark:text-amber-400"
                        : "bg-amber-600/20 text-amber-800 dark:text-amber-500"
                  }`}
                >
                  {inclusivityResult.score}/100
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{inclusivityResult.message}</p>
              {inclusivityResult.detected.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs">
                  {inclusivityResult.detected.map((d, i) => (
                    <li key={i} className="flex flex-wrap items-baseline gap-1">
                      <span className="text-[var(--foreground)]">&laquo;{d.term}&raquo;</span>
                      <span className="text-[var(--muted-foreground)]">→ {d.suggestion}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="text-sm font-semibold text-[var(--foreground)]">Aperçu annonce</span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              Comment votre annonce peut apparaître sur les job boards (titre, entreprise, lieu, type).
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <div className="min-w-[200px] max-w-[280px] rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">Style LinkedIn</p>
                <p className="mt-1 font-semibold text-[var(--foreground)] line-clamp-2">{title || "Titre du poste"}</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{offer.company?.companyName ?? "Entreprise"}</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {[location, employmentType ? EMPLOYMENT_LABELS[employmentType] ?? employmentType : null, workMode ? WORK_MODE_LABELS[workMode] ?? workMode : null].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="min-w-[200px] max-w-[280px] rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted-foreground)]">Style Indeed</p>
                <p className="mt-1 font-semibold text-[var(--foreground)] line-clamp-2">{title || "Titre du poste"}</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{offer.company?.companyName ?? "Entreprise"}</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {[location, employmentType ? EMPLOYMENT_LABELS[employmentType] ?? employmentType : null].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Lieu</Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Paris, télétravail…"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Type de contrat</Label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 "
              >
                <option value="">—</option>
                <option value="full_time">CDI</option>
                <option value="part_time">Temps partiel</option>
                <option value="contract">CDD / Mission</option>
                <option value="internship">Stage</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Séniorité</Label>
              <select
                value={seniority}
                onChange={(e) => setSeniority(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 "
              >
                <option value="">—</option>
                <option value="internship">Stage</option>
                <option value="entry">Débutant</option>
                <option value="associate">Associé</option>
                <option value="mid_senior">Confirmé / Senior</option>
                <option value="director">Directeur</option>
                <option value="executive">Direction</option>
              </select>
            </div>
            <div>
              <Label>Mode de travail</Label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 "
              >
                <option value="">—</option>
                <option value="remote">Télétravail</option>
                <option value="hybrid">Hybride</option>
                <option value="onsite">Sur site</option>
                <option value="flexible">Flexible</option>
              </select>
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Améliore le ciblage des candidats</p>
            </div>
            <div>
              <Label>Fuseau horaire ciblé</Label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 "
              >
                <option value="">Aucun (tous fuseaux)</option>
                {TIMEZONE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Optionnel. Les candidats filtrant par ce fuseau verront l&apos;offre</p>
            </div>
          </div>
          <div>
            <Label>Compétences clés recherchées</Label>
            <Input
              value={skillsKeywords}
              onChange={(e) => setSkillsKeywords(e.target.value)}
              placeholder="Ex. : React, TypeScript, Node.js (séparées par des virgules)"
              className="mt-1"
            />
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Permet de mieux matcher avec les profils candidats</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Salaire min (K€ brut annuel)</Label>
              <Input
                type="number"
                min={0}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="Ex. 40"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Salaire max (K€ brut annuel)</Label>
              <Input
                type="number"
                min={0}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="Ex. 55"
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <Label>Avantages</Label>
            <textarea
              value={benefits}
              onChange={(e) => setBenefits(e.target.value)}
              placeholder="CE, télétravail, mutuelle, tickets restau…"
              className="mt-1 w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Contexte du poste (Match Réel)</h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Optionnel. Améliore le score de réussite prévisionnelle candidat / poste.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Travail seul ou en équipe</Label>
                <select value={workStyle} onChange={(e) => setWorkStyle(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">—</option>
                  <option value="solo">Plutôt seul</option>
                  <option value="team">Plutôt en équipe</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Environnement</Label>
                <select value={workEnvironment} onChange={(e) => setWorkEnvironment(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">—</option>
                  <option value="startup">Startup / agilité</option>
                  <option value="structured">Structuré, processus</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Autonomie attendue</Label>
                <select value={autonomyNeed} onChange={(e) => setAutonomyNeed(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">—</option>
                  <option value="high">Forte autonomie</option>
                  <option value="low">Cadre encadré</option>
                  <option value="balanced">Équilibré</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Rythme</Label>
                <select value={workPace} onChange={(e) => setWorkPace(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">—</option>
                  <option value="deep">Lent, en profondeur</option>
                  <option value="fast">Fast-paced, multitâche</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--accent-teal-bg)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Binoculars className="h-4 w-4 text-[var(--accent-teal)]" />
              Badge Scout
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Si activé, l&apos;offre affichera un badge « Scout » côté candidats (offre repérée par l&apos;équipe — profil particulièrement recherché).
            </p>
            <label className="mt-3 flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={scout}
                onChange={(e) => setScout(e.target.checked)}
                className="rounded border-[var(--input)]"
              />
              <span className="text-sm font-medium text-[var(--foreground)]">Marquer cette offre comme Scout</span>
            </label>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <HelpCircle className="h-4 w-4" />
              Questions de présélection
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Questions éliminatoires posées au candidat lors de la candidature. Si sa réponse fait partie des « réponses éliminatoires », la candidature est automatiquement refusée (avec notification au candidat).
            </p>
            <div className="mt-3 space-y-3">
              {screeningQuestions.map((q) => (
                <div key={q.id} className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <Input
                      value={q.text}
                      onChange={(e) =>
                        setScreeningQuestions((prev) =>
                          prev.map((x) => (x.id === q.id ? { ...x, text: e.target.value } : x))
                        )
                      }
                      placeholder="Ex. : Avez-vous le droit de travailler en France ?"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                      onClick={() => setScreeningQuestions((prev) => prev.filter((x) => x.id !== q.id))}
                      aria-label="Supprimer la question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={q.type}
                      onChange={(e) =>
                        setScreeningQuestions((prev) =>
                          prev.map((x) =>
                            x.id === q.id
                              ? { ...x, type: e.target.value as "yes_no" | "multiple_choice", options: e.target.value === "multiple_choice" ? x.options ?? [] : undefined }
                              : x
                          )
                        )
                      }
                      className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                    >
                      <option value="yes_no">Oui / Non</option>
                      <option value="multiple_choice">Choix multiples</option>
                    </select>
                    <Label className="text-xs text-[var(--muted-foreground)]">Réponses éliminatoires (séparées par des virgules) :</Label>
                    <Input
                      value={q.knockoutValues.join(", ")}
                      onChange={(e) =>
                        setScreeningQuestions((prev) =>
                          prev.map((x) =>
                            x.id === q.id
                              ? { ...x, knockoutValues: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                              : x
                          )
                        )
                      }
                      placeholder="Ex. : Non, Non pas encore"
                      className="max-w-[220px]"
                    />
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() =>
                  setScreeningQuestions((prev) => [
                    ...prev,
                    { id: crypto.randomUUID(), text: "", type: "yes_no" as const, knockoutValues: ["Non"] },
                  ])
                }
              >
                <Plus className="h-4 w-4" /> Ajouter une question
              </Button>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Columns3 className="h-4 w-4" />
              Étapes du pipeline
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Personnalisez les étapes affichées dans la vue Kanban et le sélecteur d&apos;étape. Valeur = identifiant technique (sans espaces).
            </p>
            <div className="mt-3 space-y-2">
              {pipelineStages.map((s, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--border)]/50 bg-background px-2 py-1.5">
                  <GripVertical className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                  <Input
                    value={s.value}
                    onChange={(e) =>
                      setPipelineStages((prev) =>
                        prev.map((x, j) => (j === i ? { ...x, value: e.target.value.replace(/\s/g, "_").toLowerCase() } : x))
                      )
                    }
                    placeholder="valeur"
                    className="h-8 w-24 font-mono text-xs"
                  />
                  <Input
                    value={s.label}
                    onChange={(e) =>
                      setPipelineStages((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
                    }
                    placeholder="Libellé affiché"
                    className="h-8 min-w-[140px] flex-1 text-sm"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 shrink-0 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                    onClick={() =>
                      setPipelineStages((prev) => prev.filter((_, j) => j !== i).map((x, j) => ({ ...x, displayOrder: j })))
                    }
                    aria-label="Supprimer l'étape"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() =>
                  setPipelineStages((prev) => [
                    ...prev,
                    { value: `etape_${prev.length}`, label: "Nouvelle étape", displayOrder: prev.length },
                  ])
                }
              >
                <Plus className="h-4 w-4" /> Ajouter une étape
              </Button>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Présélection anonyme</h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Masquer le nom et la photo du candidat jusqu&apos;à l&apos;étape choisie (révélation manuelle possible).
            </p>
            <div className="mt-3">
              <select
                value={anonymousUntilStage}
                onChange={(e) => setAnonymousUntilStage(e.target.value)}
                className="h-9 w-full max-w-xs rounded-md border border-[var(--border)] bg-background px-3 py-1 text-sm"
              >
                <option value="">Désactivé</option>
                <option value="viewed">Vue</option>
                <option value="shortlisted">Présélection</option>
                <option value="interview">Entretien</option>
                <option value="offer">Offre</option>
              </select>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Lien de planification d&apos;entretien</h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Lien Calendly, Cal.com ou autre pour que le candidat choisisse un créneau. Affiché dans la fiche candidat.
            </p>
            <div className="mt-3">
              <input
                type="url"
                value={schedulingLinkUrl}
                onChange={(e) => setSchedulingLinkUrl(e.target.value)}
                placeholder="https://calendly.com/..."
                className="h-9 w-full max-w-md rounded-md border border-[var(--border)] bg-background px-3 py-1 text-sm"
              />
              {schedulingLinkUrl.trim() && /calendly|cal\.com/.test(schedulingLinkUrl.trim().toLowerCase()) && (
                <p className="mt-1.5 text-xs text-[var(--status-success)]">
                  Lien Calendly ou Cal.com détecté.
                </p>
              )}
            </div>
          </div>
          {offer.companyId && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Portail agences</h3>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Les agences de recrutement de votre entreprise pourront voir cette offre et soumettre des candidats (une fois publiée).
              </p>
              <label className="mt-3 flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={openToAgencies}
                  onChange={(e) => setOpenToAgencies(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border)]"
                />
                <span className="text-sm text-[var(--foreground)]">Ouverte aux agences</span>
              </label>
              {openToAgencies && (
                <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
                  <div>
                    <Label htmlFor="agencyBrief" className="text-xs font-medium text-[var(--foreground)]">
                      Brief de mission (visible par les agences)
                    </Label>
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      Contexte, critères, conditions et timeline pour que les agences ciblent sans appel de briefing.
                    </p>
                    <textarea
                      id="agencyBrief"
                      value={agencyBrief}
                      onChange={(e) => setAgencyBrief(e.target.value)}
                      placeholder="Ex. Contexte : renfort équipe produit. Profil : 5 ans d’expérience, stack React/Node. Conditions : honoraires 20 % du brut annuel, paiement à l’embauche. Timeline : clôture des candidatures le 15/04."
                      rows={4}
                      className="mt-1.5 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="agencyBriefDeadline" className="text-xs font-medium text-[var(--foreground)]">
                      Date limite de soumission (optionnel)
                    </Label>
                    <Input
                      id="agencyBriefDeadline"
                      type="date"
                      value={agencyBriefDeadline}
                      onChange={(e) => setAgencyBriefDeadline(e.target.value)}
                      className="mt-1.5"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Calendar className="h-4 w-4" />
              Créneaux d&apos;entretien (agenda interne)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Définissez des créneaux disponibles pour que les candidats choisissent un horaire sans outil externe. Les créneaux réservés ne peuvent pas être supprimés.
            </p>
            {interviewSlotsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <div>
                    <Label className="text-xs">Début</Label>
                    <Input
                      type="datetime-local"
                      value={newSlotStart}
                      onChange={(e) => setNewSlotStart(e.target.value)}
                      className="h-9 min-w-[180px]"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Fin</Label>
                    <Input
                      type="datetime-local"
                      value={newSlotEnd}
                      onChange={(e) => setNewSlotEnd(e.target.value)}
                      className="h-9 min-w-[180px]"
                    />
                  </div>
                  <Button type="button" size="sm" onClick={addInterviewSlot} disabled={addingSlot || !newSlotStart || !newSlotEnd}>
                    {addingSlot ? "Ajout…" : "Ajouter un créneau"}
                  </Button>
                </div>
                {schedulingLinkUrl.trim().toLowerCase().includes("calendly.com") && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={fetchCalendlySlots}
                      disabled={calendlyImportLoading}
                    >
                      {calendlyImportLoading ? "Import…" : "Importer depuis Calendly"}
                    </Button>
                    {calendlyImportError && (
                      <span className="text-xs text-destructive">{calendlyImportError}</span>
                    )}
                  </div>
                )}
                {calendlyImportedSlots.length > 0 && (
                  <div className="mt-3 rounded-md border border-[var(--border)]/50 bg-background p-3">
                    <p className="text-xs text-[var(--muted-foreground)] mb-2">
                      {calendlyImportedSlots.length} créneau(x) récupéré(s) — cliquez pour les ajouter à l&apos;agenda interne.
                    </p>
                    <ul className="mb-2 max-h-40 overflow-y-auto space-y-1 text-sm">
                      {calendlyImportedSlots.slice(0, 20).map((s, i) => (
                        <li key={i}>
                          {new Date(s.startAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} → {new Date(s.endAt).toLocaleString("fr-FR", { timeStyle: "short" })}
                        </li>
                      ))}
                      {calendlyImportedSlots.length > 20 && <li className="text-[var(--muted-foreground)]">… et {calendlyImportedSlots.length - 20} autres</li>}
                    </ul>
                    <Button type="button" size="sm" onClick={createCalendlySlots} disabled={addingSlot}>
                      {addingSlot ? "Création…" : "Créer ces créneaux"}
                    </Button>
                  </div>
                )}
                {interviewSlots.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {interviewSlots.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        <span className="text-[var(--foreground)]">
                          {new Date(s.startAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} → {new Date(s.endAt).toLocaleString("fr-FR", { timeStyle: "short" })}
                        </span>
                        {s.booked ? (
                          <span className="text-xs text-[var(--status-success)]">Réservé</span>
                        ) : (
                          <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive h-7" onClick={() => removeInterviewSlot(s.id)} aria-label="Supprimer le créneau">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Zap className="h-4 w-4" />
              Automatisations (email, Slack, SMS ou WhatsApp à l&apos;entrée en étape)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Quand un candidat entre dans une étape, envoyer un email, un SMS, un WhatsApp et/ou notifier un canal Slack (sinon l&apos;email par défaut « Mise à jour de votre candidature » est envoyé au candidat). SMS/WhatsApp : numéro du candidat (fiche profil) ; Twilio (TWILIO_* ; WhatsApp : TWILIO_WHATSAPP_FROM).
            </p>
            {automationsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {automations.map((a) => {
                  const stageLabel = stageOptions.find((s) => s.value === a.sourceStage)?.label ?? a.sourceStage;
                  if (a.triggerType === "stage_stale") {
                    const days = a.config?.daysThreshold ?? 5;
                    const isStaleSlack = a.action === "notify_slack";
                    return (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        <span className="text-[var(--muted-foreground)]">Alerte après</span>
                        <span className="font-medium">{days} jour(s)</span>
                        <span className="text-[var(--muted-foreground)]">en étape</span>
                        <span className="font-medium">{stageLabel}</span>
                        <span className="text-[var(--muted-foreground)]">→</span>
                        <span>{isStaleSlack ? "Slack" : "Notification in-app"}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeAutomation(a.id)}
                          aria-label="Supprimer l'alerte"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  }
                  const templateLabel = templateLabels[a.config?.templateKey ?? ""] ?? a.config?.templateKey ?? "Email";
                  const isSlack = a.action === "notify_slack";
                  const isSms = a.action === "send_sms";
                  const isWhatsApp = a.action === "send_whatsapp";
                  const actionLabel = isSlack ? "Slack" : isSms ? "SMS" : isWhatsApp ? "WhatsApp" : templateLabel;
                  const slackHint = isSlack && a.config?.webhookUrl ? (a.config.webhookUrl.length > 40 ? `${a.config.webhookUrl.slice(0, 37)}…` : a.config.webhookUrl) : "";
                  const smsHint = (isSms || isWhatsApp) && a.config?.body ? (a.config.body.length > 30 ? `${a.config.body.slice(0, 27)}…` : a.config.body) : "";
                  return (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                      <span className="text-[var(--muted-foreground)]">Entrée en</span>
                      <span className="font-medium">{stageLabel}</span>
                      <span className="text-[var(--muted-foreground)]">→</span>
                      <span title={slackHint || smsHint}>{actionLabel}{slackHint ? ` (${slackHint})` : ""}{smsHint ? ` — ${smsHint}` : ""}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeAutomation(a.id)}
                        aria-label="Supprimer l'automatisation"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
                <div className="flex flex-wrap items-end gap-2">
                  <select
                    value={newAutoStage || (stageOptions[0]?.value ?? "")}
                    onChange={(e) => setNewAutoStage(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {stageOptions.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <span className="text-sm text-[var(--muted-foreground)]">→</span>
                  <select
                    value={newAutoAction}
                    onChange={(e) => setNewAutoAction(e.target.value as "send_email" | "notify_slack" | "send_sms" | "send_whatsapp")}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="send_email">Email</option>
                    <option value="notify_slack">Slack</option>
                    <option value="send_sms">SMS</option>
                    <option value="send_whatsapp">WhatsApp</option>
                  </select>
                  {newAutoAction === "send_email" ? (
                    <select
                      value={newAutoTemplate}
                      onChange={(e) => setNewAutoTemplate(e.target.value as "stage_change" | "application_received" | "rejection")}
                      className="h-9 rounded-md border border-input bg-background px-2 text-sm min-w-[200px]"
                    >
                      <option value="stage_change">{templateLabels.stage_change}</option>
                      <option value="application_received">{templateLabels.application_received}</option>
                      <option value="rejection">{templateLabels.rejection}</option>
                    </select>
                  ) : newAutoAction === "send_sms" || newAutoAction === "send_whatsapp" ? (
                    <input
                      type="text"
                      placeholder="Message (optionnel). Vars: {{firstName}}, {{jobTitle}}, {{stageLabel}}"
                      value={newAutoSmsBody}
                      onChange={(e) => setNewAutoSmsBody(e.target.value)}
                      className="h-9 min-w-[280px] flex-1 max-w-md rounded-md border border-input bg-background px-2 text-sm"
                    />
                  ) : (
                    <Input
                      type="url"
                      placeholder="https://hooks.slack.com/services/..."
                      value={newAutoSlackWebhook}
                      onChange={(e) => setNewAutoSlackWebhook(e.target.value)}
                      className="h-9 min-w-[280px]"
                    />
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={addAutomation} disabled={addingAutomation || (newAutoAction === "notify_slack" && !newAutoSlackWebhook.trim().startsWith("https://"))}>
                    {addingAutomation ? "Ajout…" : "Ajouter"}
                  </Button>
                </div>
                <p className="mt-3 text-xs font-medium text-[var(--muted-foreground)]">Alerte délai (sans action)</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Recevoir une notification (in-app ou Slack) si un candidat reste dans une étape sans mise à jour pendant X jours.
                </p>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <select
                    value={newStaleStage || (stageOptions.find((s) => s.value !== "hired" && s.value !== "rejected")?.value ?? "viewed")}
                    onChange={(e) => setNewStaleStage(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {stageOptions.filter((s) => s.value !== "hired" && s.value !== "rejected").map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <span className="text-sm text-[var(--muted-foreground)]">→ alerter après</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={newStaleDays}
                    onChange={(e) => setNewStaleDays(e.target.value)}
                    className="h-9 w-16 rounded-md border border-input bg-background px-2 text-sm"
                  />
                  <span className="text-sm text-[var(--muted-foreground)]">jour(s)</span>
                  <select
                    value={newStaleAction}
                    onChange={(e) => setNewStaleAction(e.target.value as "notify_recruiter" | "notify_slack")}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="notify_recruiter">Notification in-app</option>
                    <option value="notify_slack">Slack</option>
                  </select>
                  {newStaleAction === "notify_slack" && (
                    <Input
                      type="url"
                      placeholder="https://hooks.slack.com/services/..."
                      value={newStaleSlackWebhook}
                      onChange={(e) => setNewStaleSlackWebhook(e.target.value)}
                      className="h-9 min-w-[240px]"
                    />
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={addStaleAutomation} disabled={addingStaleAutomation || (newStaleAction === "notify_slack" && !newStaleSlackWebhook.trim().startsWith("https://"))}>
                    {addingStaleAutomation ? "Ajout…" : "Ajouter alerte"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Share2 className="h-4 w-4" />
              Publier sur les job boards
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Copiez le lien de l&apos;offre ou marquez comme publié sur chaque board pour suivre le multiposting.
            </p>
            {jobPostingsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {boardsWithPostings.map(({ board, posting }) => (
                  <li key={board.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                    <span className="font-medium">{board.name}</span>
                    <span className="text-[var(--muted-foreground)]">
                      {posting?.status === "published" ? (
                        <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                          <CheckCircle className="h-4 w-4" /> Publié
                          {posting.postedAt && ` le ${new Date(posting.postedAt).toLocaleDateString("fr-FR")}`}
                        </span>
                      ) : (
                        "Non publié"
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => copyOfferLinkToBoard(board.slug)}>
                        Copier le lien
                      </Button>
                      {posting?.status !== "published" && (
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          onClick={() => markPostingAsPublished(board.id)}
                          disabled={postingUpdating === board.id}
                        >
                          {postingUpdating === board.id ? "Mise à jour…" : "Marquer comme publié"}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Banknote className="h-4 w-4" />
              Coûts recrutement (cost-per-hire)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Saisissez les coûts (job boards, agences, temps interne) pour suivre le coût par recrutement sur le dashboard.
            </p>
            {recruitmentCostsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {recruitmentCosts.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                    <span className="font-medium">{(c.amountCents / 100).toLocaleString("fr-FR")} €</span>
                    <span className="text-[var(--muted-foreground)]">{c.type === "board" ? "Job board" : c.type === "agency" ? "Agence" : "Interne"}{c.source ? ` — ${c.source}` : ""}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeRecruitmentCost(c.id)}
                      aria-label="Supprimer le coût"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-end gap-2">
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Montant (€)"
                    value={newCostEuros}
                    onChange={(e) => setNewCostEuros(e.target.value)}
                    className="h-9 w-24"
                  />
                  <select
                    value={newCostType}
                    onChange={(e) => setNewCostType(e.target.value as "board" | "agency" | "internal")}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="board">Job board</option>
                    <option value="agency">Agence</option>
                    <option value="internal">Interne</option>
                  </select>
                  <Input
                    placeholder="Source (ex. LinkedIn)"
                    value={newCostSource}
                    onChange={(e) => setNewCostSource(e.target.value)}
                    className="h-9 min-w-[120px]"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addRecruitmentCost} disabled={addingCost || !newCostEuros.trim()}>
                    {addingCost ? "Ajout…" : "Ajouter"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          {showApprovalSection && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                <CheckCircle2 className="h-4 w-4" />
                Approbation du poste
              </h3>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Soumettez l&apos;offre pour validation avant publication. Une fois approuvée, vous pourrez publier l&apos;offre.
              </p>
              {approvalLoading ? (
                <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
              ) : !approval || approval.status === "rejected" ? (
                <div className="mt-3 space-y-3">
                  {approval?.status === "rejected" && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">
                      <XCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
                      <div>
                        <span className="font-medium text-destructive">Refusée</span>
                        {approval.steps.find((s) => s.status === "rejected")?.comment && (
                          <p className="mt-1 text-[var(--muted-foreground)]">{approval.steps.find((s) => s.status === "rejected")?.comment}</p>
                        )}
                      </div>
                    </div>
                  )}
                  <div>
                    <Label className="text-xs">Approbateurs (ordre de validation)</Label>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {companyRecruiters.map((r) => {
                        const name = [r.firstName, r.lastName].filter(Boolean).join(" ") || "Recruteur";
                        const selected = selectedApproverIds.includes(r.id);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedApproverIds((prev) => (selected ? prev.filter((id) => id !== r.id) : [...prev, r.id]))}
                            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${selected ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]" : "border-[var(--border)] bg-background hover:bg-[var(--muted)]"}`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                    {companyRecruiters.length === 0 && !approvalLoading && (
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Aucun autre recruteur dans votre entreprise.</p>
                    )}
                  </div>
                  <Button type="button" onClick={submitForApproval} disabled={submittingApproval || selectedApproverIds.length === 0}>
                    {submittingApproval ? "Envoi…" : approval?.status === "rejected" ? "Soumettre à nouveau" : "Soumettre pour approbation"}
                  </Button>
                </div>
              ) : approval.status === "pending_approval" ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                    <Clock className="h-4 w-4" />
                    En attente — soumis le {new Date(approval.submittedAt).toLocaleDateString("fr-FR")} par {approval.submittedBy.firstName} {approval.submittedBy.lastName}
                  </div>
                  <ul className="space-y-1.5">
                    {[...approval.steps].sort((a, b) => a.stepOrder - b.stepOrder).map((step) => (
                      <li key={step.id} className="flex items-center gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        {step.status === "approved" && <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />}
                        {step.status === "rejected" && <XCircle className="h-4 w-4 text-destructive shrink-0" />}
                        {step.status === "pending" && <Clock className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />}
                        <span className="font-medium">{step.approver.firstName} {step.approver.lastName}</span>
                        <span className="text-[var(--muted-foreground)]">
                          {step.status === "approved" && "Approuvé"}
                          {step.status === "rejected" && (step.comment ? `Refusé — ${step.comment}` : "Refusé")}
                          {step.status === "pending" && "En attente"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2 rounded-md border border-green-500/50 bg-green-500/10 px-3 py-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  <span className="font-medium text-green-700 dark:text-green-400">Approuvée — vous pouvez publier l&apos;offre.</span>
                </div>
              )}
            </div>
          )}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <FileText className="h-4 w-4" />
              Grille d&apos;évaluation (scorecard)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Critères pour évaluer les candidats (Strong Yes / Yes / No / Strong No). Remplis dans la fiche candidat.
            </p>
            {scorecardLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {scorecardCriteria.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                    <span className="font-medium">{c.name}{c.description ? ` — ${c.description}` : ""}</span>
                    <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeScorecardCriterion(c.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-end gap-2">
                  <Input value={newCriterionName} onChange={(e) => setNewCriterionName(e.target.value)} placeholder="Nom du critère" className="max-w-[200px]" />
                  <Input value={newCriterionDesc} onChange={(e) => setNewCriterionDesc(e.target.value)} placeholder="Description (optionnel)" className="max-w-[220px]" />
                  <Button type="button" variant="outline" size="sm" onClick={addScorecardCriterion} disabled={addingCriterion || !newCriterionName.trim()}>
                    {addingCriterion ? "Ajout…" : "Ajouter"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Code2 className="h-4 w-4" />
              Tests / Assessments
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Tests techniques, cas pratiques ou personnalité. Les résultats sont saisis dans la fiche candidat.
            </p>
            {assessmentsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {assessments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                    <span className="font-medium">{a.name}</span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {a.type === "technical" ? "Technique" : a.type === "case_study" ? "Cas pratique" : "Personnalité"}
                    </span>
                    <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive shrink-0" onClick={() => removeAssessment(a.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2">
                  <Input placeholder="Nom du test (ex. Test technique)" value={newAssessmentName} onChange={(e) => setNewAssessmentName(e.target.value)} className="max-w-[220px]" />
                  <select value={newAssessmentType} onChange={(e) => setNewAssessmentType(e.target.value as "technical" | "case_study" | "personality")} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm">
                    <option value="technical">Technique</option>
                    <option value="case_study">Cas pratique</option>
                    <option value="personality">Personnalité</option>
                  </select>
                  <Button type="button" variant="outline" size="sm" onClick={addAssessment} disabled={addingAssessment || !newAssessmentName.trim()}>
                    {addingAssessment ? "…" : "Ajouter"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Video className="h-4 w-4" />
              Questions vidéo asynchrones
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Le candidat enregistre une courte vidéo par question. Les réponses sont visibles dans la fiche candidat.
            </p>
            {asyncVideoQuestionsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {asyncVideoQuestions.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 font-medium">{q.questionText}</span>
                    {q.maxDurationSeconds != null && (
                      <span className="text-xs text-[var(--muted-foreground)] shrink-0">max {q.maxDurationSeconds}s</span>
                    )}
                    <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive shrink-0" onClick={() => removeAsyncVideoQuestion(q.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2">
                  <Input placeholder="Question (ex. Présentez-vous en 2 min)" value={newAsyncVideoQuestionText} onChange={(e) => setNewAsyncVideoQuestionText(e.target.value)} className="max-w-[280px]" />
                  <Input type="number" min={30} max={600} placeholder="Max sec (opt.)" value={newAsyncVideoQuestionMaxSec} onChange={(e) => setNewAsyncVideoQuestionMaxSec(e.target.value)} className="w-24" />
                  <Button type="button" variant="outline" size="sm" onClick={addAsyncVideoQuestion} disabled={addingAsyncVideoQuestion || !newAsyncVideoQuestionText.trim()}>
                    {addingAsyncVideoQuestion ? "…" : "Ajouter"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <ClipboardList className="h-4 w-4" />
              Guides d&apos;entretien
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Questions structurées par guide (liées optionnellement à un critère scorecard). Visibles dans la fiche candidat pendant l&apos;entretien.
            </p>
            {interviewGuidesLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <div className="mt-3 space-y-2">
                {interviewGuides.map((guide) => (
                  <div key={guide.id} className="rounded-md border border-[var(--border)]/50 bg-background overflow-hidden">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium hover:bg-[var(--muted)]/30"
                      onClick={() => setExpandedGuideId((id) => (id === guide.id ? null : guide.id))}
                    >
                      <span className="flex items-center gap-1.5">
                        {expandedGuideId === guide.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        {guide.name}
                        {guide.questions.length > 0 && (
                          <span className="text-xs text-[var(--muted-foreground)]">({guide.questions.length} question{guide.questions.length > 1 ? "s" : ""})</span>
                        )}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive shrink-0"
                        onClick={(e) => { e.stopPropagation(); removeInterviewGuide(guide.id); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </button>
                    {expandedGuideId === guide.id && (
                      <div className="border-t border-[var(--border)]/50 px-3 py-2 space-y-2">
                        {guide.questions.length === 0 ? (
                          <p className="text-xs text-[var(--muted-foreground)]">Aucune question. Ajoutez-en ci-dessous.</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {guide.questions.map((q) => (
                              <li key={q.id} className="flex items-start gap-2 text-sm">
                                <span className="flex-1 min-w-0">
                                  {q.questionText}
                                  {q.criterionName && <span className="text-xs text-[var(--muted-foreground)] ml-1">(critère: {q.criterionName})</span>}
                                  {q.starHint && <span className="block text-xs text-[var(--muted-foreground)] mt-0.5">STAR: {q.starHint}</span>}
                                </span>
                                <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive shrink-0" onClick={() => removeGuideQuestion(guide.id, q.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="flex flex-wrap items-end gap-2 pt-1">
                          <input
                            type="text"
                            placeholder="Question"
                            value={expandedGuideId === guide.id ? newQuestionText : ""}
                            onChange={(e) => setNewQuestionText(e.target.value)}
                            className="min-w-0 flex-1 max-w-[280px] rounded-md border border-input bg-background px-2 py-1 text-sm"
                          />
                          <select
                            value={newQuestionCriterionId}
                            onChange={(e) => setNewQuestionCriterionId(e.target.value)}
                            className="rounded-md border border-input bg-background px-2 py-1 text-sm w-36"
                          >
                            <option value="">— Critère —</option>
                            {scorecardCriteria.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Indice STAR (opt.)"
                            value={newQuestionStarHint}
                            onChange={(e) => setNewQuestionStarHint(e.target.value)}
                            className="w-32 rounded-md border border-input bg-background px-2 py-1 text-sm"
                          />
                          <Button type="button" variant="outline" size="sm" disabled={addingQuestionToGuideId === guide.id || !newQuestionText.trim()} onClick={() => addGuideQuestion(guide.id)}>
                            {addingQuestionToGuideId === guide.id ? "…" : "Ajouter"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2">
                  <Input placeholder="Nom du guide (ex. Entretien technique)" value={newGuideName} onChange={(e) => setNewGuideName(e.target.value)} className="max-w-[260px]" />
                  <Button type="button" variant="outline" size="sm" onClick={addInterviewGuide} disabled={addingGuide || !newGuideName.trim()}>
                    {addingGuide ? "…" : "Ajouter un guide"}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Users className="h-4 w-4" />
              Équipe qui recrute (Team Preview)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Présentez le manager et les futurs collègues. Visible sur la fiche offre pour les candidats.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">Ancienneté équipe (optionnel)</span>
                <Input
                  placeholder="ex. Ancienneté moyenne 3 ans"
                  value={teamTenureSummary}
                  onChange={(e) => setTeamTenureSummary(e.target.value)}
                  className="text-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">Dernier départ (optionnel)</span>
                <Input
                  placeholder="ex. Dernier départ il y a 18 mois"
                  value={teamLastDeparture}
                  onChange={(e) => setTeamLastDeparture(e.target.value)}
                  className="text-sm"
                />
              </label>
            </div>
            {teamLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <>
                {teamMembers.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {teamMembers.map((m) => (
                      <li key={m.id} className="flex items-center justify-between rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        <span className="font-medium">{m.name} — {m.role}{m.isManager ? " (Manager)" : ""}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeTeamMember(m.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 space-y-2" role="group" aria-label="Ajouter un membre à l’équipe">
                  <div className="flex flex-wrap items-end gap-2">
                    <Input
                      placeholder="Nom"
                      value={newMember.name}
                      onChange={(e) => setNewMember((f) => ({ ...f, name: e.target.value }))}
                      className="w-32"
                    />
                    <Input
                      placeholder="Rôle (ex. Tech Lead)"
                      value={newMember.role}
                      onChange={(e) => setNewMember((f) => ({ ...f, role: e.target.value }))}
                      className="w-36"
                    />
                    <label className="flex items-center gap-1.5 text-sm">
                      <input
                        type="checkbox"
                        checked={newMember.isManager}
                        onChange={(e) => setNewMember((f) => ({ ...f, isManager: e.target.checked }))}
                        className="rounded border-input"
                      />
                      Manager
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      disabled={addingMember}
                      className="gap-1"
                      onClick={() => addTeamMember({ preventDefault: () => {} } as React.FormEvent)}
                    >
                      <Plus className="h-4 w-4" />
                      {addingMember ? "…" : "Ajouter"}
                    </Button>
                  </div>
                  <Input
                    placeholder="Bio courte (optionnel)"
                    value={newMember.bio}
                    onChange={(e) => setNewMember((f) => ({ ...f, bio: e.target.value }))}
                    className="max-w-md text-sm"
                  />
                </div>
              </>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Code2 className="h-4 w-4" />
              Mini-mission Pre-Hire
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Proposez une mini-mission rémunérée (50–150 €) pour que les candidats candidatent en la réalisant. Visible sur la fiche offre.
            </p>
            {missionsLoading ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : (
              <>
                {missions.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {missions.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        <span>
                          <strong>{m.title}</strong> — {(m.rewardCents / 100).toFixed(0)} € · {m.estimatedHours} h · {m.status}
                          {m._count != null && <span className="ml-2 text-[var(--muted-foreground)]">({m._count.submissions} rendus)</span>}
                        </span>
                        <span className="flex gap-1">
                          {m._count != null && m._count.submissions > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="gap-1"
                              onClick={() => {
                                setSubmissionsMissionId(m.id);
                                setSubmissionsData(null);
                                setSubmissionsLoading(true);
                                fetch(`/api/recruiters/job-offers/${offer.id}/missions/${m.id}/submissions`)
                                  .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed"))))
                                  .then((data) => setSubmissionsData(data))
                                  .catch(() => toast.error("Impossible de charger les rendus"))
                                  .finally(() => setSubmissionsLoading(false));
                              }}
                            >
                              <FileText className="h-4 w-4" />
                              Voir les rendus ({m._count.submissions})
                            </Button>
                          )}
                          {m.status === "open" && (
                            <Button type="button" variant="ghost" size="sm" onClick={() => closeOrDeleteMission(m.id, "close")}>
                              Fermer
                            </Button>
                          )}
                          <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => closeOrDeleteMission(m.id, "delete")}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 space-y-2" role="group" aria-label="Ajouter une mini-mission">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="Titre de la mission"
                      value={newMission.title}
                      onChange={(e) => setNewMission((f) => ({ ...f, title: e.target.value }))}
                    />
                    <select
                      value={newMission.type}
                      onChange={(e) => setNewMission((f) => ({ ...f, type: e.target.value as "code" | "design" | "other" }))}
                      className="flex h-10 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="code">Code</option>
                      <option value="design">Design</option>
                      <option value="other">Autre</option>
                    </select>
                  </div>
                  <textarea
                    placeholder="Description de la mission (consignes, livrables)"
                    value={newMission.description}
                    onChange={(e) => setNewMission((f) => ({ ...f, description: e.target.value }))}
                    className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Input
                      type="number"
                      placeholder="Heures"
                      value={newMission.estimatedHours}
                      onChange={(e) => setNewMission((f) => ({ ...f, estimatedHours: e.target.value }))}
                      min={1}
                      max={24}
                      className="w-20"
                    />
                    <Input
                      placeholder="Rémunération (€)"
                      value={newMission.rewardCents === "8000" ? "80" : String(Number(newMission.rewardCents) / 100)}
                      onChange={(e) => setNewMission((f) => ({ ...f, rewardCents: String(Math.round(parseFloat(e.target.value || "0") * 100)) }))}
                      className="w-24"
                    />
                    <Input
                      type="date"
                      placeholder="Deadline"
                      value={newMission.deadline}
                      onChange={(e) => setNewMission((f) => ({ ...f, deadline: e.target.value }))}
                      className="w-40"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={addingMission}
                      className="gap-1"
                      onClick={() => addMission({ preventDefault: () => {} } as React.FormEvent)}
                    >
                      <Plus className="h-4 w-4" />
                      {addingMission ? "…" : "Ajouter la mission"}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
          {isDirty && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              <span>Vous avez des modifications non enregistrées.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-amber-600 text-amber-700 hover:bg-amber-500/20 dark:border-amber-500 dark:text-amber-400"
                onClick={() => {
                  if (window.confirm("Abandonner les modifications ? Elles ne seront pas enregistrées.")) {
                    router.push("/dashboard/offers");
                  }
                }}
              >
                Abandonner les modifications
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
                aria-label="Rester sur la page et continuer l'édition"
              >
                Annuler
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="outline" disabled={saving}>
              {saving ? "…" : "Enregistrer"}
            </Button>
            {offer.status !== "published" && (
              <Button
                type="button"
                disabled={saving}
                onClick={(e) => handleSubmit(e, true)}
              >
                {saving ? "…" : "Publier l'offre"}
              </Button>
            )}
            {isDirty ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  if (window.confirm("Abandonner les modifications ? Elles ne seront pas enregistrées.")) {
                    router.push("/dashboard/offers");
                  }
                }}
              >
                Annuler
              </Button>
            ) : (
              <Button variant="ghost" asChild>
                <Link href="/dashboard/offers">Annuler</Link>
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              className="ml-auto"
              disabled={saving}
              onClick={handleDelete}
            >
              Supprimer
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    <Dialog
      open={submissionsMissionId != null}
      onOpenChange={(open) => {
        if (!open) {
          setSubmissionsMissionId(null);
          setSubmissionsData(null);
          setSubmissionsViewMode("list");
          setSubmissionFeedbackDraft({});
        }
      }}
      title={submissionsData?.mission?.title ?? "Rendus de la mission"}
      className="max-w-4xl"
    >
      {submissionsLoading ? (
        <p className="text-sm text-[var(--muted-foreground)]">Chargement des rendus…</p>
      ) : submissionsData && submissionsData.submissions.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-[var(--muted-foreground)]">
              {submissionsData.submissions.length} rendu{submissionsData.submissions.length > 1 ? "s" : ""}
            </span>
            <div className="flex rounded-lg border border-[var(--border)] p-0.5">
              <button
                type="button"
                onClick={() => setSubmissionsViewMode("list")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${submissionsViewMode === "list" ? "bg-[var(--primary)] text-primary-foreground" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]"}`}
              >
                Liste
              </button>
              <button
                type="button"
                onClick={() => setSubmissionsViewMode("comparison")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${submissionsViewMode === "comparison" ? "bg-[var(--primary)] text-primary-foreground" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]"}`}
              >
                Comparaison
              </button>
            </div>
          </div>
          {submissionsData.mission.rewardCents != null && (
            <p className="text-xs text-[var(--muted-foreground)]">
              Rémunération : {(submissionsData.mission.rewardCents / 100).toFixed(0)} € au candidat par rendu (virement ou Stripe Connect). La plateforme prélève 15 %.
            </p>
          )}
          {submissionsViewMode === "list" ? (
            <ul className="space-y-4">
              {submissionsData.submissions.map((s) => (
                <li key={s.id} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[var(--foreground)]">
                      {s.candidate.firstName} {s.candidate.lastName}
                      {s.candidate.currentTitle && (
                        <span className="ml-2 text-sm font-normal text-[var(--muted-foreground)]">— {s.candidate.currentTitle}</span>
                      )}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {new Date(s.createdAt).toLocaleString("fr-FR")}
                      {s.paidAt
                        ? ` · Payé le ${new Date(s.paidAt).toLocaleDateString("fr-FR")}`
                        : ` · ${s.status}`}
                    </span>
                    {s.status !== "paid" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        disabled={submissionStatusSaving[s.id]}
                        onClick={async () => {
                          if (!offer?.id || !submissionsMissionId) return;
                          setSubmissionStatusSaving((prev) => ({ ...prev, [s.id]: true }));
                          try {
                            const res = await fetch(
                              `/api/recruiters/job-offers/${offer.id}/missions/${submissionsMissionId}/submissions/${s.id}`,
                              { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "paid" }) }
                            );
                            if (res.ok) {
                              const updated = await res.json();
                              setSubmissionsData((prev) =>
                                prev && prev.mission.id === submissionsMissionId
                                  ? { ...prev, submissions: prev.submissions.map((sub) => (sub.id === s.id ? { ...sub, status: updated.status, paidAt: updated.paidAt } : sub)) }
                                  : prev
                              );
                              toast.success("Rémunération marquée comme versée");
                            } else toast.error("Erreur");
                          } finally {
                            setSubmissionStatusSaving((prev) => ({ ...prev, [s.id]: false }));
                          }
                        }}
                      >
                        {submissionStatusSaving[s.id] ? "…" : "Marquer comme payé"}
                      </Button>
                    )}
                  </div>
                  {s.content && (
                    <div className="mt-3 rounded border border-[var(--border)]/50 bg-background p-3 text-sm whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                      {s.content}
                    </div>
                  )}
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">Notes recruteur</label>
                    <textarea
                      value={submissionFeedbackDraft[s.id] ?? s.recruiterFeedback ?? ""}
                      onChange={(e) => setSubmissionFeedbackDraft((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      placeholder="Points notables, feedback…"
                      className="w-full rounded border border-[var(--input)] bg-background px-2 py-1.5 text-sm min-h-[60px]"
                      maxLength={5000}
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="mt-1"
                      disabled={submissionFeedbackSaving[s.id] || (submissionFeedbackDraft[s.id] ?? s.recruiterFeedback ?? "") === (s.recruiterFeedback ?? "")}
                      onClick={async () => {
                        if (!offer?.id || !submissionsMissionId) return;
                        setSubmissionFeedbackSaving((prev) => ({ ...prev, [s.id]: true }));
                        try {
                          const res = await fetch(
                            `/api/recruiters/job-offers/${offer.id}/missions/${submissionsMissionId}/submissions/${s.id}`,
                            {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ recruiterFeedback: (submissionFeedbackDraft[s.id] ?? s.recruiterFeedback ?? "").trim() || null }),
                            }
                          );
                          if (res.ok) {
                            const updated = await res.json();
                            setSubmissionsData((prev) =>
                              prev && prev.mission.id === submissionsMissionId
                                ? {
                                    ...prev,
                                    submissions: prev.submissions.map((sub) =>
                                      sub.id === s.id ? { ...sub, recruiterFeedback: updated.recruiterFeedback } : sub
                                    ),
                                  }
                                : prev
                            );
                            setSubmissionFeedbackDraft((prev) => {
                              const next = { ...prev };
                              delete next[s.id];
                              return next;
                            });
                            toast.success("Notes enregistrées");
                          } else {
                            toast.error("Erreur lors de l'enregistrement");
                          }
                        } finally {
                          setSubmissionFeedbackSaving((prev) => ({ ...prev, [s.id]: false }));
                        }
                      }}
                    >
                      {submissionFeedbackSaving[s.id] ? "…" : "Enregistrer"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--muted)]/30">
                    <th className="text-left p-2 font-medium text-[var(--foreground)]">Candidat</th>
                    <th className="text-left p-2 font-medium text-[var(--foreground)] max-w-[200px]">Rendu (extrait)</th>
                    <th className="text-left p-2 font-medium text-[var(--foreground)]">Date</th>
                    <th className="text-left p-2 font-medium text-[var(--foreground)]">Statut</th>
                    <th className="text-left p-2 font-medium text-[var(--foreground)]">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionsData.submissions.map((s) => (
                    <tr key={s.id} className="border-b border-[var(--border)]/50 hover:bg-[var(--muted)]/10">
                      <td className="p-2">
                        <span className="font-medium">{s.candidate.firstName} {s.candidate.lastName}</span>
                        {s.candidate.currentTitle && (
                          <span className="block text-xs text-[var(--muted-foreground)]">{s.candidate.currentTitle}</span>
                        )}
                      </td>
                      <td className="p-2 max-w-[200px] text-[var(--muted-foreground)] truncate" title={s.content ?? ""}>
                        {s.content ? (s.content.length > 150 ? s.content.slice(0, 150) + "…" : s.content) : "—"}
                      </td>
                      <td className="p-2 text-[var(--muted-foreground)] whitespace-nowrap">
                        {new Date(s.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className="p-2">
                        {s.paidAt ? (
                          <span className="text-xs text-[var(--muted-foreground)]">Payé le {new Date(s.paidAt).toLocaleDateString("fr-FR")}</span>
                        ) : (
                          <>
                            <span className="text-xs">{s.status}</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-6 px-1.5 mt-0.5 text-xs block"
                              disabled={submissionStatusSaving[s.id]}
                              onClick={async () => {
                                if (!offer?.id || !submissionsMissionId) return;
                                setSubmissionStatusSaving((prev) => ({ ...prev, [s.id]: true }));
                                try {
                                  const res = await fetch(
                                    `/api/recruiters/job-offers/${offer.id}/missions/${submissionsMissionId}/submissions/${s.id}`,
                                    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "paid" }) }
                                  );
                                  if (res.ok) {
                                    const updated = await res.json();
                                    setSubmissionsData((prev) =>
                                      prev && prev.mission.id === submissionsMissionId
                                        ? { ...prev, submissions: prev.submissions.map((sub) => (sub.id === s.id ? { ...sub, status: updated.status, paidAt: updated.paidAt } : sub)) }
                                        : prev
                                    );
                                    toast.success("Rémunération marquée comme versée");
                                  } else toast.error("Erreur");
                                } finally {
                                  setSubmissionStatusSaving((prev) => ({ ...prev, [s.id]: false }));
                                }
                              }}
                            >
                              {submissionStatusSaving[s.id] ? "…" : "Marquer payé"}
                            </Button>
                          </>
                        )}
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={submissionFeedbackDraft[s.id] ?? s.recruiterFeedback ?? ""}
                          onChange={(e) => setSubmissionFeedbackDraft((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="Notes…"
                          className="w-full max-w-[180px] rounded border border-[var(--input)] bg-background px-2 py-1 text-xs"
                          maxLength={5000}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-1.5 mt-0.5 text-xs"
                          disabled={submissionFeedbackSaving[s.id]}
                          onClick={async () => {
                            if (!offer?.id || !submissionsMissionId) return;
                            setSubmissionFeedbackSaving((prev) => ({ ...prev, [s.id]: true }));
                            try {
                              const res = await fetch(
                                `/api/recruiters/job-offers/${offer.id}/missions/${submissionsMissionId}/submissions/${s.id}`,
                                {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ recruiterFeedback: (submissionFeedbackDraft[s.id] ?? s.recruiterFeedback ?? "").trim() || null }),
                                }
                              );
                              if (res.ok) {
                                const updated = await res.json();
                                setSubmissionsData((prev) =>
                                  prev && prev.mission.id === submissionsMissionId
                                    ? { ...prev, submissions: prev.submissions.map((sub) => (sub.id === s.id ? { ...sub, recruiterFeedback: updated.recruiterFeedback } : sub)) }
                                    : prev
                                );
                                setSubmissionFeedbackDraft((prev) => {
                                  const next = { ...prev };
                                  delete next[s.id];
                                  return next;
                                });
                                toast.success("Notes enregistrées");
                              } else toast.error("Erreur");
                            } finally {
                              setSubmissionFeedbackSaving((prev) => ({ ...prev, [s.id]: false }));
                            }
                          }}
                        >
                          {submissionFeedbackSaving[s.id] ? "…" : "OK"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-[var(--muted-foreground)]">
            Résumé IA (comparaison automatique des points notables) — à venir.
          </p>
        </div>
      ) : submissionsData ? (
        <p className="text-sm text-[var(--muted-foreground)]">Aucun rendu pour cette mission.</p>
      ) : null}
    </Dialog>
  </>
  );
}
