"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Pencil, ChevronDown, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProfileCrudSections } from "./ProfileCrudSections";

type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  profilePhotoUrl?: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  currentTitle: string | null;
  yearsOfExperience: number | null;
  seniority?: string | null;
  availability: string | null;
  workMode: string | null;
  expectedSalaryMin: number | null;
  expectedSalaryMax: number | null;
  dailyRateMin?: number | null;
  dailyRateMax?: number | null;
  openToMissions?: boolean;
  openToMissionsNote?: string | null;
  preferredCurrency?: string | null;
  bio: string | null;
  professionalSummary: string | null;
  cvFileUrl: string | null;
  cvFileName: string | null;
  cvParsingStatus: string | null;
  profileCompleteness: number;
  status?: string | null;
  workContextCompletedAt?: string | null;
  workStyle?: string | null;
  workEnvironment?: string | null;
  autonomyNeed?: string | null;
  workPace?: string | null;
  profileViewsCount?: number;
  experiences?: unknown[];
  education?: unknown[];
  skills?: unknown[];
  certifications?: unknown[];
  projects?: unknown[];
  languages?: unknown[];
  updatedAt?: string;
};

const VALIDATION_SUGGESTIONS: { key: string; label: string; check: (p: Profile) => boolean }[] = [
  { key: "phone", label: "Téléphone", check: (p) => !!p.phone?.trim() },
  { key: "location", label: "Localisation", check: (p) => !!p.location?.trim() },
  { key: "currentTitle", label: "Titre actuel", check: (p) => !!p.currentTitle?.trim() },
  { key: "years", label: "Années d'expérience", check: (p) => p.yearsOfExperience != null },
  { key: "seniority", label: "Niveau d'expérience", check: (p) => !!p.seniority },
  { key: "summary", label: "Résumé professionnel", check: (p) => !!p.professionalSummary?.trim() },
  { key: "availability", label: "Disponibilité", check: (p) => !!p.availability },
  { key: "workMode", label: "Mode de travail", check: (p) => !!p.workMode },
  { key: "linkedin", label: "Lien LinkedIn", check: (p) => !!p.linkedinUrl?.trim() },
  { key: "github", label: "Lien GitHub", check: (p) => !!p.githubUrl?.trim() },
  { key: "portfolio", label: "Portfolio", check: (p) => !!p.portfolioUrl?.trim() },
  { key: "cv", label: "CV déposé", check: (p) => !!p.cvFileUrl },
  { key: "experiences", label: "Au moins une expérience", check: (p) => (p.experiences?.length ?? 0) > 0 },
  { key: "education", label: "Formation", check: (p) => (p.education?.length ?? 0) > 0 },
  { key: "skills", label: "Compétences", check: (p) => (p.skills?.length ?? 0) > 0 },
  { key: "languages", label: "Langues", check: (p) => (p.languages?.length ?? 0) > 0 },
];

function ProfileValidationSuggestions({ profile }: { profile: Profile }) {
  const missing = VALIDATION_SUGGESTIONS.filter((s) => !s.check(profile)).map((s) => s.label);
  if (missing.length === 0) return null;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--muted)]/20 p-4 shadow-sm">
      <h3 className="font-semibold text-[var(--foreground)]">À compléter</h3>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ces éléments améliorent votre profil et votre visibilité.</p>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted-foreground)]">
        {missing.slice(0, 8).map((label) => (
          <li key={label}>• {label}</li>
        ))}
        {missing.length > 8 && <li className="text-[var(--muted-foreground)]">+{missing.length - 8} autres</li>}
      </ul>
    </div>
  );
}

const CV_PARSING_LABELS: Record<string, string> = {
  pending: "En attente",
  processing: "En cours",
  completed: "Analysé",
  failed: "Échec",
};

const AVAILABILITY_OPTIONS = [
  { value: "immediate", label: "Immédiate" },
  { value: "one_month", label: "1 mois" },
  { value: "two_months", label: "2 mois" },
  { value: "three_months", label: "3 mois" },
  { value: "not_available", label: "Non disponible" },
];

const WORK_MODE_OPTIONS = [
  { value: "remote", label: "Télétravail" },
  { value: "hybrid", label: "Hybride" },
  { value: "onsite", label: "Sur site" },
  { value: "flexible", label: "Flexible" },
];

const SENIORITY_OPTIONS = [
  { value: "internship", label: "Stage" },
  { value: "entry", label: "Débutant" },
  { value: "associate", label: "Associé" },
  { value: "mid_senior", label: "Confirmé / Senior" },
  { value: "director", label: "Directeur" },
  { value: "executive", label: "Direction" },
];

// Match Réel — Contexte de travail préféré
const WORK_STYLE_OPTIONS = [
  { value: "solo", label: "Je travaille mieux seul" },
  { value: "team", label: "Je travaille mieux en équipe" },
  { value: "balanced", label: "Les deux selon le contexte" },
];
const WORK_ENVIRONMENT_OPTIONS = [
  { value: "startup", label: "Startup / agilité, chaos créatif" },
  { value: "structured", label: "Environnement structuré, processus clairs" },
  { value: "balanced", label: "Les deux" },
];
const AUTONOMY_OPTIONS = [
  { value: "high", label: "Forte autonomie" },
  { value: "low", label: "J'ai besoin d'un cadre" },
  { value: "balanced", label: "Équilibré" },
];
const WORK_PACE_OPTIONS = [
  { value: "deep", label: "Rythme lent, travail en profondeur" },
  { value: "fast", label: "Fast-paced, multitâche" },
  { value: "balanced", label: "Les deux" },
];

export function ProfileCandidateBlock({ className = "" }: { className?: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingCv, setDeletingCv] = useState(false);
  const [form, setForm] = useState<Partial<Profile>>({});
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [showEmbedCode, setShowEmbedCode] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<"" | "link" | "embed">("");
  const [duplicateCheck, setDuplicateCheck] = useState<{ hasPotentialDuplicate: boolean; count?: number } | null>(null);
  const [syncingGitHub, setSyncingGitHub] = useState(false);
  const [syncingLinkedIn, setSyncingLinkedIn] = useState(false);
  const [applyingCvSuggestions, setApplyingCvSuggestions] = useState(false);
  const [modalAbout, setModalAbout] = useState(false);
  const [modalPersonalInfo, setModalPersonalInfo] = useState(false);
  const [modalVisibility, setModalVisibility] = useState(false);
  const [modalProfessional, setModalProfessional] = useState(false);
  const [modalWorkContext, setModalWorkContext] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [headerMoreOpen, setHeaderMoreOpen] = useState(false);
  const [enhanceSummaryLoading, setEnhanceSummaryLoading] = useState(false);
  const [skillSuggestionsList, setSkillSuggestionsList] = useState<string[]>([]);
  const [skillSuggestionsLoading, setSkillSuggestionsLoading] = useState(false);
  const [skillTargetRole, setSkillTargetRole] = useState("");
  const [gapTargetRole, setGapTargetRole] = useState("");
  const [gapLoading, setGapLoading] = useState(false);
  const [gapResult, setGapResult] = useState<{ missing: string[]; level: string; comment?: string } | null>(null);
  const [addingSkills, setAddingSkills] = useState(false);
  const initialLoadDone = useRef(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/candidates/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setProfile(data);
          setForm({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone ?? "",
            location: data.location ?? "",
            linkedinUrl: data.linkedinUrl ?? "",
            githubUrl: data.githubUrl ?? "",
            portfolioUrl: data.portfolioUrl ?? "",
            currentTitle: data.currentTitle ?? "",
            yearsOfExperience: data.yearsOfExperience ?? undefined,
            seniority: data.seniority ?? "",
            availability: data.availability ?? "",
            workMode: data.workMode ?? "",
            expectedSalaryMin: data.expectedSalaryMin ?? undefined,
            expectedSalaryMax: data.expectedSalaryMax ?? undefined,
            dailyRateMin: data.dailyRateMin ?? undefined,
            dailyRateMax: data.dailyRateMax ?? undefined,
            openToMissions: data.openToMissions ?? false,
            openToMissionsNote: data.openToMissionsNote ?? "",
            bio: data.bio ?? "",
            professionalSummary: data.professionalSummary ?? "",
            status: data.status ?? "active",
            workStyle: data.workStyle ?? null,
            workEnvironment: data.workEnvironment ?? null,
            autonomyNeed: data.autonomyNeed ?? null,
            workPace: data.workPace ?? null,
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    fetch("/api/candidates/duplicate-check")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setDuplicateCheck({ hasPotentialDuplicate: data.hasPotentialDuplicate, count: data.count }));
  }, [profile?.id]);

  useEffect(() => {
    if (!loading && profile) {
      const t = setTimeout(() => { initialLoadDone.current = true; }, 500);
      return () => clearTimeout(t);
    }
  }, [loading, profile]);

  useEffect(() => {
    if (!initialLoadDone.current || !profile || saving) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      setAutoSaveStatus("saving");
      try {
        const res = await fetch("/api/candidates/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            phone: form.phone || null,
            location: form.location || null,
            linkedinUrl: form.linkedinUrl || null,
            githubUrl: form.githubUrl || null,
            portfolioUrl: form.portfolioUrl || null,
            currentTitle: form.currentTitle || null,
            yearsOfExperience: form.yearsOfExperience != null ? form.yearsOfExperience : null,
            seniority: form.seniority || null,
            availability: form.availability || null,
            workMode: form.workMode || null,
            expectedSalaryMin: form.expectedSalaryMin != null ? form.expectedSalaryMin : null,
            expectedSalaryMax: form.expectedSalaryMax != null ? form.expectedSalaryMax : null,
            bio: form.bio || null,
            professionalSummary: form.professionalSummary || null,
            status: form.status === "hidden" ? "hidden" : "active",
            workStyle: form.workStyle || null,
            workEnvironment: form.workEnvironment || null,
            autonomyNeed: form.autonomyNeed || null,
            workPace: form.workPace || null,
          }),
        });
        if (res.ok) {
          const updated = await res.json();
          setProfile(updated);
          setAutoSaveStatus("saved");
          setTimeout(() => setAutoSaveStatus("idle"), 2000);
        } else setAutoSaveStatus("idle");
      } catch {
        setAutoSaveStatus("idle");
      }
    }, 2000);
    return () => {
      const t = autoSaveTimer.current;
      if (t) clearTimeout(t);
    };
  }, [form, profile, saving]);

  function buildPatchPayload() {
    return {
      ...form,
      phone: form.phone || null,
      location: form.location || null,
      linkedinUrl: form.linkedinUrl || null,
      githubUrl: form.githubUrl || null,
      portfolioUrl: form.portfolioUrl || null,
      currentTitle: form.currentTitle || null,
      yearsOfExperience: form.yearsOfExperience != null ? form.yearsOfExperience : null,
      seniority: form.seniority || null,
      availability: form.availability || null,
      workMode: form.workMode || null,
      expectedSalaryMin: form.expectedSalaryMin != null ? form.expectedSalaryMin : null,
      expectedSalaryMax: form.expectedSalaryMax != null ? form.expectedSalaryMax : null,
      dailyRateMin: form.dailyRateMin != null ? form.dailyRateMin : null,
      dailyRateMax: form.dailyRateMax != null ? form.dailyRateMax : null,
      openToMissions: form.openToMissions ?? false,
      openToMissionsNote: form.openToMissionsNote || null,
      preferredCurrency: form.preferredCurrency?.trim() || null,
      bio: form.bio || null,
      professionalSummary: form.professionalSummary || null,
      status: form.status === "hidden" ? "hidden" : "active",
    };
  }

  async function saveProfile(): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/candidates/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPatchPayload()),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error ?? "Erreur lors de l’enregistrement");
        return false;
      }
      const updated = await res.json();
      setProfile(updated);
      toast.success("Profil enregistré.");
      return true;
    } finally {
      setSaving(false);
    }
  }

  function extractGitHubUsername(url: string | null | undefined): string | null {
    if (!url?.trim()) return null;
    const m = url.trim().match(/github\.com\/([^/?#]+)/i);
    return m ? m[1] : null;
  }

  async function handleSyncLinkedIn() {
    setSyncingLinkedIn(true);
    try {
      const res = await fetch("/api/candidates/sync/linkedin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 501) {
        toast.info(data.message ?? "Import LinkedIn à venir.");
        return;
      }
      if (res.status === 400 && data.connectUrl) {
        window.location.href = data.connectUrl;
        return;
      }
      if (!res.ok) {
        toast.error(data.message ?? data.error ?? "Une erreur s'est produite. Réessayez.");
        return;
      }
      if (data.profile) {
        setProfile((p) => (p ? { ...p, ...data.profile } : p));
        setForm((f) => ({
          ...f,
          firstName: data.profile.firstName ?? f.firstName,
          lastName: data.profile.lastName ?? f.lastName,
          profilePhotoUrl: data.profile.profilePhotoUrl ?? f.profilePhotoUrl,
          currentTitle: data.profile.currentTitle ?? f.currentTitle,
          linkedinUrl: data.profile.linkedinUrl ?? f.linkedinUrl,
        }));
        toast.success(data.message ?? "Profil LinkedIn importé.");
      }
    } finally {
      setSyncingLinkedIn(false);
    }
  }

  async function handleApplyCvSuggestions() {
    setApplyingCvSuggestions(true);
    try {
      const getRes = await fetch("/api/candidates/cv-suggestions");
      if (!getRes.ok) {
        toast.error("Aucune suggestion disponible.");
        return;
      }
      const suggestions = await getRes.json();
      const body: { professionalSummary?: string | null; currentTitle?: string | null; skillNames?: string[] } = {};
      if (suggestions.professionalSummary != null) body.professionalSummary = suggestions.professionalSummary;
      if (suggestions.currentTitle != null) body.currentTitle = suggestions.currentTitle;
      if (Array.isArray(suggestions.skills) && suggestions.skills.length > 0) body.skillNames = suggestions.skills;
      const postRes = await fetch("/api/candidates/cv-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!postRes.ok) {
        toast.error("Erreur lors de l'application des suggestions.");
        return;
      }
      const data = await postRes.json();
      if (data.profile) {
        setProfile(data.profile);
        setForm((f) => ({
          ...f,
          professionalSummary: data.profile.professionalSummary ?? f.professionalSummary,
          currentTitle: data.profile.currentTitle ?? f.currentTitle,
        }));
      }
      toast.success("Profil complété à partir du CV.");
    } finally {
      setApplyingCvSuggestions(false);
    }
  }

  async function handleEnhanceSummaryWithAi() {
    const text = form.professionalSummary ?? profile?.professionalSummary ?? "";
    if (!text.trim()) {
      toast.error("Rédigez d'abord un résumé pour l'améliorer.");
      return;
    }
    setEnhanceSummaryLoading(true);
    try {
      const res = await fetch("/api/candidates/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "enhanceDescription", text: text.trim(), kind: "experience", title: "Résumé professionnel" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible.");
        return;
      }
      if (data.enhanced) {
        setForm((f) => ({ ...f, professionalSummary: data.enhanced }));
        toast.success("Résumé amélioré. Enregistrez pour appliquer.");
      } else {
        toast.error("Aucun résultat.");
      }
    } finally {
      setEnhanceSummaryLoading(false);
    }
  }

  async function handleSkillSuggestions() {
    setSkillSuggestionsLoading(true);
    setSkillSuggestionsList([]);
    try {
      const res = await fetch("/api/candidates/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "skillSuggestions", targetRole: skillTargetRole.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible.");
        return;
      }
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        setSkillSuggestionsList(data.suggestions);
      } else {
        toast.info("Aucune suggestion pour le moment. Complétez votre profil.");
      }
    } finally {
      setSkillSuggestionsLoading(false);
    }
  }

  async function handleAddSuggestedSkills() {
    if (skillSuggestionsList.length === 0) return;
    setAddingSkills(true);
    try {
      const res = await fetch("/api/candidates/cv-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillNames: skillSuggestionsList }),
      });
      if (!res.ok) {
        toast.error("Erreur lors de l'ajout.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.profile) setProfile(data.profile);
      setSkillSuggestionsList([]);
      toast.success("Compétences ajoutées au profil.");
    } finally {
      setAddingSkills(false);
    }
  }

  async function handleGapAnalysis() {
    const target = gapTargetRole.trim();
    if (!target) {
      toast.error("Indiquez un rôle ou des compétences cibles.");
      return;
    }
    setGapLoading(true);
    setGapResult(null);
    try {
      const res = await fetch("/api/candidates/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "gapAnalysis", targetRole: target }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible.");
        return;
      }
      if (data.missing != null) {
        setGapResult({
          missing: Array.isArray(data.missing) ? data.missing : [],
          level: data.level ?? "medium",
          comment: data.comment,
        });
      } else {
        toast.info("Analyse non disponible.");
      }
    } finally {
      setGapLoading(false);
    }
  }

  async function handleSyncGitHub() {
    let username = extractGitHubUsername(form.githubUrl ?? "");
    if (!username) {
      const entered = window.prompt("Entrez votre nom d’utilisateur GitHub :");
      username = entered?.trim().replace(/^@/, "") ?? null;
    }
    if (!username) return;
    setSyncingGitHub(true);
    try {
      const res = await fetch("/api/candidates/sync/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de l’import");
        return;
      }
      const updated = data.profile;
      if (updated) {
        setProfile(updated);
        setForm((f) => ({
          ...f,
          firstName: updated.firstName ?? f.firstName,
          lastName: updated.lastName ?? f.lastName,
          githubUrl: updated.githubUrl ?? f.githubUrl,
          portfolioUrl: updated.portfolioUrl ?? f.portfolioUrl,
          currentTitle: updated.currentTitle ?? f.currentTitle,
          professionalSummary: updated.professionalSummary ?? f.professionalSummary,
        }));
      }
      toast.success(data.message ?? "Profil GitHub importé.");
    } finally {
      setSyncingGitHub(false);
    }
  }

  async function uploadCvFile(file: File) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/candidates/upload-cv", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur upload");
        return;
      }
      toast.success("CV déposé. Analyse en cours.");
      setProfile((p) => (p ? { ...p, cvFileUrl: data.cvFileUrl, cvFileName: data.cvFileName, cvParsingStatus: data.status } : null));
    } finally {
      setUploading(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) await uploadCvFile(file);
    e.target.value = "";
  }

  const [cvDragOver, setCvDragOver] = useState(false);
  function handleCvDrop(e: React.DragEvent) {
    e.preventDefault();
    setCvDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf" && ext !== "docx") {
      toast.error("Format accepté : PDF ou DOCX.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Fichier trop volumineux (max 5 Mo).");
      return;
    }
    void uploadCvFile(file);
  }

  async function handleDeleteCv() {
    if (!profile?.cvFileUrl || !confirm("Supprimer le CV du profil ?")) return;
    setDeletingCv(true);
    try {
      const res = await fetch("/api/candidates/cv", { method: "DELETE" });
      if (!res.ok) {
        toast.error("Impossible de supprimer le CV.");
        return;
      }
      toast.success("CV supprimé.");
      setProfile((p) => (p ? { ...p, cvFileUrl: null, cvFileName: null, cvParsingStatus: null } : null));
    } finally {
      setDeletingCv(false);
    }
  }

  if (loading) return <div className="flex items-center gap-2 text-[var(--muted-foreground)]"><div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" /> Chargement…</div>;
  if (!profile) return <p className="text-[var(--muted-foreground)]">Profil introuvable.</p>;

  const aboutText = (form.professionalSummary ?? profile.professionalSummary ?? "") || (form.bio ?? profile.bio ?? "") || "";

  return (
    <div className={className}>
      {autoSaveStatus !== "idle" && (
        <p className="mb-4 text-xs text-[var(--muted-foreground)]">{autoSaveStatus === "saving" ? "Sauvegarde automatique…" : "Brouillon enregistré"}</p>
      )}

      {duplicateCheck?.hasPotentialDuplicate && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3  text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          Un ou plusieurs autres profils portent le même nom. Vérifiez qu&apos;il s&apos;agit bien du vôtre pour éviter toute confusion.
        </div>
      )}
      <div className="mb-4">
        <ProfileValidationSuggestions profile={profile} />
      </div>

      {/* 1. PROFILE HEADER (Hero) — doc: cover 220px cliquable, avatar 152x152, buttons [Open to] [Add section] [More] */}
      <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mb-6 overflow-hidden p-0">
        <button
          type="button"
          className="block h-[220px] w-full bg-[var(--primary)] text-left transition-opacity hover:opacity-95"
          style={{ background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)" }}
          aria-label="Changer la photo de couverture"
          title="Changer la photo de couverture (à venir)"
        >
          <span className="sr-only">Photo de couverture</span>
        </button>
        <div className="px-6 pb-6 pt-0">
          <div className="-mt-[76px] flex flex-wrap items-end gap-4">
            <div className="relative flex h-[152px] w-[152px] shrink-0 overflow-hidden rounded-full border-4 border-white bg-[var(--muted)] shadow-lg dark:border-[var(--card)]">
              {profile.profilePhotoUrl ? (
                <Image src={profile.profilePhotoUrl} alt="" fill className="object-cover" sizes="152px" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--muted-foreground)]">
                  {[form.firstName ?? profile.firstName, form.lastName ?? profile.lastName].filter(Boolean).join(" ").slice(0, 1).toUpperCase() || "?"}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              {(form.availability ?? profile.availability) && (form.availability ?? profile.availability) !== "not_available" && (
                <span className="mb-2 inline-flex items-center rounded-full border-2 border-green-500/60 bg-green-50 px-3 py-1 text-xs font-medium text-green-800 dark:bg-green-950/40 dark:text-green-300">
                  Open to work
                </span>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-medium text-[var(--foreground)]">
                  {[form.firstName ?? profile.firstName, form.lastName ?? profile.lastName].filter(Boolean).join(" ") || "Votre nom"}
                </h1>
                <Button variant="outline" size="sm" onClick={() => setModalAbout(true)} className="shrink-0 rounded-full px-4">
                  <Pencil className="mr-1.5 h-4 w-4" /> Modifier
                </Button>
              </div>
              {(form.currentTitle ?? profile.currentTitle) && (
                <p className="mt-0.5 text-base text-[var(--muted-foreground)]">{form.currentTitle ?? profile.currentTitle}</p>
              )}
              <p className="mt-0.5  text-[var(--muted-foreground)]">
                {(form.location ?? profile.location) || "Localisation non renseignée"}
                {typeof profile.profileViewsCount === "number" && profile.profileViewsCount > 0 && (
                  <span> · {profile.profileViewsCount} vue{profile.profileViewsCount > 1 ? "s" : ""} du profil</span>
                )}
              </p>
              {(form.linkedinUrl ?? profile.linkedinUrl) && (
                <a href={form.linkedinUrl ?? profile.linkedinUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-block  font-medium text-[var(--primary)] hover:underline">
                  LinkedIn
                </a>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={`/p/${profile.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full bg-[var(--primary)] px-4 py-2  font-medium text-white hover:bg-[var(--primary-hover)]">
                  Voir mon profil public
                </a>
                <a href="/dashboard/profile/print" target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full border border-[var(--border)] bg-transparent px-4 py-2  font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]">
                  Imprimer / PDF
                </a>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setHeaderMoreOpen((o) => !o)}
                    className="inline-flex items-center rounded-full border border-[var(--border)] bg-transparent px-4 py-2  font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
                    aria-expanded={headerMoreOpen}
                    aria-haspopup="true"
                  >
                    Plus <ChevronDown className={`ml-1 h-4 w-4 transition-transform ${headerMoreOpen ? "rotate-180" : ""}`} />
                  </button>
                  {headerMoreOpen && (
                    <>
                      <div className="fixed inset-0 z-10" aria-hidden onClick={() => setHeaderMoreOpen(false)} />
                      <div className="absolute left-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                        <button type="button" onClick={() => { setModalPersonalInfo(true); setHeaderMoreOpen(false); }} className="block w-full px-4 py-2 text-left  text-[var(--foreground)] hover:bg-[var(--muted)]">
                          Informations personnelles
                        </button>
                        <button type="button" onClick={() => { setModalVisibility(true); setHeaderMoreOpen(false); }} className="block w-full px-4 py-2 text-left  text-[var(--foreground)] hover:bg-[var(--muted)]">
                          Visibilité et partage
                        </button>
                        <button type="button" onClick={() => { setModalProfessional(true); setHeaderMoreOpen(false); }} className="block w-full px-4 py-2 text-left  text-[var(--foreground)] hover:bg-[var(--muted)]">
                          Profil professionnel
                        </button>
                        <button type="button" onClick={() => { setModalWorkContext(true); setHeaderMoreOpen(false); }} className="block w-full px-4 py-2 text-left  text-[var(--foreground)] hover:bg-[var(--muted)]">
                          Contexte de travail (Match Réel)
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ABOUT — line-clamp 3, "Voir plus" expand, padding 24px */}
      <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mb-6 rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 w-full">
            <h2 className="section-title text-[var(--foreground)]">À propos</h2>
            <div className="mt-2  leading-relaxed text-[var(--foreground)]">
              {aboutText ? (
                <>
                  <p className={aboutExpanded ? "whitespace-pre-wrap" : "line-clamp-3"}>{aboutText}</p>
                  {aboutText.length > 180 && (
                    <button type="button" onClick={() => setAboutExpanded((e) => !e)} className="mt-1 font-medium text-[var(--primary)] hover:underline">
                      {aboutExpanded ? "Voir moins" : "Voir plus"}
                    </button>
                  )}
                </>
              ) : (
                <p className="text-[var(--muted-foreground)]">Aucun résumé. Cliquez sur Modifier pour compléter.</p>
              )}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setModalAbout(true)} className="shrink-0">
            <Pencil className="mr-1.5 h-4 w-4" /> Modifier
          </Button>
        </div>
      </div>

      {/* CV block — keep for upload/download */}
      <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mb-6 rounded-2xl p-5 md:mb-8">
        <h2 className="section-title text-[var(--foreground)]">CV</h2>
        {profile.cvFileUrl && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className=" text-[var(--muted)]">{profile.cvFileName ?? "CV"} — Statut : {CV_PARSING_LABELS[profile.cvParsingStatus ?? "pending"] ?? profile.cvParsingStatus ?? "En attente"}</p>
            <a href={profile.cvFileUrl} target="_blank" rel="noopener noreferrer" className="ui-btn-secondary rounded-xl px-3 py-1.5 ">
              Télécharger mon CV
            </a>
            {profile.cvParsingStatus === "completed" && (
              <button
                type="button"
                onClick={() => void handleApplyCvSuggestions()}
                disabled={applyingCvSuggestions}
                className="rounded-xl border border-[var(--border)] bg-[var(--secondary)] px-3 py-1.5  font-medium text-[var(--primary)] hover:bg-[var(--secondary)]/80 disabled:opacity-50"
              >
                {applyingCvSuggestions ? "Application…" : "Remplir depuis le CV"}
              </button>
            )}
            <button
              type="button"
              onClick={handleDeleteCv}
              disabled={deletingCv}
              className="rounded-xl border border-red-200 px-3 py-1.5  text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:hover:bg-red-900/20"
            >
              {deletingCv ? "Suppression…" : "Supprimer le CV"}
            </button>
          </div>
        )}
        <div
          className={`mt-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            cvDragOver ? "border-[var(--primary)] bg-[var(--primary)]/10" : "border-[var(--border)] bg-[var(--muted)]"
          }`}
          onDragOver={(e) => { e.preventDefault(); setCvDragOver(true); }}
          onDragLeave={() => setCvDragOver(false)}
          onDrop={handleCvDrop}
        >
          <label className="inline-flex cursor-pointer items-center  font-medium text-[var(--foreground)] hover:opacity-90">
            {uploading ? "Envoi…" : profile.cvFileUrl ? "Remplacer le CV" : "Glissez un fichier ici ou cliquez pour choisir (PDF/DOCX, max 5 Mo)"}
            <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleFileChange} disabled={uploading} />
          </label>
        </div>
      </div>

      {/* Conseils IA */}
      <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mb-6 rounded-2xl p-5 md:p-6">
        <h2 className="section-title flex items-center gap-2 text-[var(--foreground)]">
          <Sparkles className="h-5 w-5 text-[var(--primary)]" />
          Conseils IA
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Suggérez des compétences à ajouter ou analysez les écarts avec un rôle cible.
        </p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)]/50 bg-[var(--background)]/30 p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Suggérer des compétences</h3>
            <input
              type="text"
              value={skillTargetRole}
              onChange={(e) => setSkillTargetRole(e.target.value)}
              placeholder="Ex. Développeur Senior React (optionnel)"
              className="mt-2 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleSkillSuggestions()}
              disabled={skillSuggestionsLoading}
              className="mt-2 gap-1.5 rounded-full"
            >
              {skillSuggestionsLoading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Suggérer
            </Button>
            {skillSuggestionsList.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">Suggestions :</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {skillSuggestionsList.map((s) => (
                    <span key={s} className="rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]">
                      {s}
                    </span>
                  ))}
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAddSuggestedSkills()}
                  disabled={addingSkills}
                  className="mt-2 rounded-full"
                >
                  {addingSkills ? "Ajout…" : "Ajouter au profil"}
                </Button>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-[var(--border)]/50 bg-[var(--background)]/30 p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Analyse d&apos;écart</h3>
            <input
              type="text"
              value={gapTargetRole}
              onChange={(e) => setGapTargetRole(e.target.value)}
              placeholder="Ex. Lead Developer Full Stack"
              className="mt-2 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleGapAnalysis()}
              disabled={gapLoading}
              className="mt-2 gap-1.5 rounded-full"
            >
              {gapLoading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Analyser
            </Button>
            {gapResult && (
              <div className="mt-3 space-y-1.5 text-sm">
                {gapResult.comment && <p className="text-[var(--foreground)]">{gapResult.comment}</p>}
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Écart : {gapResult.level === "low" ? "Faible" : gapResult.level === "high" ? "Élevé" : "Moyen"}
                </p>
                {gapResult.missing.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {gapResult.missing.map((m) => (
                      <span key={m} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <Dialog open={modalAbout} onOpenChange={setModalAbout} title="À propos">
          <form onSubmit={async (e) => { e.preventDefault(); const ok = await saveProfile(); if (ok) setModalAbout(false); }} className="space-y-4">
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Résumé professionnel</label>
              <textarea
                rows={4}
                value={form.professionalSummary ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, professionalSummary: e.target.value }))}
                className="ui-input min-h-[100px] w-full"
                placeholder="Décrivez votre parcours, vos compétences et ce que vous recherchez…"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleEnhanceSummaryWithAi()}
                disabled={enhanceSummaryLoading}
                className="mt-2 gap-1.5 rounded-full"
              >
                {enhanceSummaryLoading ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                )}
                Améliorer avec l&apos;IA
              </Button>
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Bio (optionnel)</label>
              <textarea
                rows={2}
                value={form.bio ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                className="ui-input w-full"
                placeholder="Une courte phrase ou deux sur vous."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalAbout(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </Dialog>

        {/* Informations personnelles — lecture seule + modale */}
        <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] rounded-2xl p-5 shadow-[var(--shadow-sm)] md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2 ">
              <h2 className="section-title text-[var(--foreground)]">Informations personnelles</h2>
              <p className="text-[var(--foreground)]"><span className="font-medium">Nom :</span> {[form.firstName, form.lastName].filter(Boolean).join(" ") || "—"}</p>
              {form.phone && <p className="text-[var(--foreground)]"><span className="font-medium">Téléphone :</span> {form.phone}</p>}
              {form.location && <p className="text-[var(--foreground)]"><span className="font-medium">Localisation :</span> {form.location}</p>}
              {form.linkedinUrl && <p className="text-[var(--foreground)]"><span className="font-medium">LinkedIn :</span> <a href={form.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">{form.linkedinUrl}</a></p>}
              {form.githubUrl && <p className="text-[var(--foreground)]"><span className="font-medium">GitHub :</span> <a href={form.githubUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">{form.githubUrl}</a></p>}
              {form.portfolioUrl && <p className="text-[var(--foreground)]"><span className="font-medium">Portfolio :</span> <a href={form.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">{form.portfolioUrl}</a></p>}
              {!form.phone && !form.location && !form.linkedinUrl && !form.githubUrl && !form.portfolioUrl && (form.firstName || form.lastName) && <p className="text-[var(--muted-foreground)]">Aucun autre contact renseigné.</p>}
            </div>
            <Button variant="outline" size="sm" onClick={() => setModalPersonalInfo(true)} className="shrink-0">
              <Pencil className="mr-1.5 h-4 w-4" /> Modifier
            </Button>
          </div>
        </div>

        <Dialog open={modalPersonalInfo} onOpenChange={setModalPersonalInfo} title="Informations personnelles">
          <form onSubmit={async (e) => { e.preventDefault(); const ok = await saveProfile(); if (ok) setModalPersonalInfo(false); }} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Prénom <span className="text-red-500">*</span></label>
                <input type="text" value={form.firstName ?? ""} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className="ui-input w-full" required />
              </div>
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Nom <span className="text-red-500">*</span></label>
                <input type="text" value={form.lastName ?? ""} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className="ui-input w-full" required />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Téléphone</label>
              <input type="text" value={form.phone ?? ""} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="ui-input w-full" />
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Localisation</label>
              <input type="text" value={form.location ?? ""} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="ui-input w-full" />
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">LinkedIn</label>
              <div className="flex flex-wrap items-center gap-2">
                <input type="url" value={form.linkedinUrl ?? ""} onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/..." className="ui-input min-w-0 flex-1" />
                <button type="button" onClick={() => void handleSyncLinkedIn()} disabled={syncingLinkedIn} className="shrink-0 rounded-lg border border-border/50 bg-[var(--secondary)] px-3 py-2  font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]/80 disabled:opacity-50">{syncingLinkedIn ? "Import…" : "Importer depuis LinkedIn"}</button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">GitHub</label>
              <div className="flex flex-wrap items-center gap-2">
                <input type="url" value={form.githubUrl ?? ""} onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))} placeholder="https://github.com/..." className="ui-input min-w-0 flex-1" />
                <button type="button" onClick={() => void handleSyncGitHub()} disabled={syncingGitHub} className="shrink-0 rounded-lg border border-border/50 bg-[var(--secondary)] px-3 py-2  font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]/80 disabled:opacity-50">{syncingGitHub ? "Import…" : "Importer depuis GitHub"}</button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Portfolio</label>
              <input type="url" value={form.portfolioUrl ?? ""} onChange={(e) => setForm((f) => ({ ...f, portfolioUrl: e.target.value }))} placeholder="https://..." className="ui-input w-full" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalPersonalInfo(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </Dialog>

        {/* Visibilité & partage — lecture seule + modale */}
        <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] rounded-2xl p-5 shadow-[var(--shadow-sm)] md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="section-title text-[var(--foreground)]">Visibilité & partage</h2>
              <p className="mt-2  text-[var(--foreground)]">
                Profil <strong>{(form.status ?? "active") === "active" ? "visible" : "masqué"}</strong> par les recruteurs.
              </p>
              {profile.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a href={`/p/${profile.id}`} target="_blank" rel="noopener noreferrer" className=" font-medium text-[var(--primary)] hover:underline">Voir mon profil public (aperçu)</a>
                  <button type="button" onClick={() => { const url = typeof window !== "undefined" ? `${window.location.origin}/p/${profile.id}` : ""; void navigator.clipboard?.writeText(url).then(() => { setCopyFeedback("link"); setTimeout(() => setCopyFeedback(""), 2000); }); }} className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]">{copyFeedback === "link" ? "Lien copié" : "Copier le lien"}</button>
                </div>
              )}
              {profile.id && (
                <div className="mt-3">
                  <button type="button" onClick={() => setShowEmbedCode((v) => !v)} className=" font-medium text-[var(--primary)] hover:underline">
                    {showEmbedCode ? "Masquer le code d'intégration" : "Code d'intégration (iframe)"}
                  </button>
                  {showEmbedCode && (
                    <div className="mt-2 rounded-lg border border-border/50 bg-[var(--muted)]/50 p-3">
                      <pre className="overflow-x-auto text-xs text-[var(--muted)]">{`<iframe src="${typeof window !== "undefined" ? window.location.origin : ""}/p/${profile.id}" width="600" height="400" title="Profil" />`}</pre>
                      <button type="button" onClick={() => { const snippet = `<iframe src="${typeof window !== "undefined" ? window.location.origin : ""}/p/${profile.id}" width="600" height="400" title="Profil" />`; void navigator.clipboard?.writeText(snippet).then(() => { setCopyFeedback("embed"); setTimeout(() => setCopyFeedback(""), 2000); }); }} className="mt-2 rounded border border-border/50 px-2 py-1 text-xs hover:bg-[var(--secondary)]">{copyFeedback === "embed" ? "Copié" : "Copier le code"}</button>
                    </div>
                  )}
                </div>
              )}
              {typeof profile.profileViewsCount === "number" && profile.profileViewsCount > 0 && (
                <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">Vues du profil : <span className="tabular-nums font-medium text-[var(--foreground)]">{profile.profileViewsCount}</span></p>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => setModalVisibility(true)} className="shrink-0">
              <Pencil className="mr-1.5 h-4 w-4" /> Modifier
            </Button>
          </div>
        </div>

        <Dialog open={modalVisibility} onOpenChange={setModalVisibility} title="Visibilité & partage">
          <form onSubmit={async (e) => { e.preventDefault(); const ok = await saveProfile(); if (ok) setModalVisibility(false); }} className="space-y-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={(form.status ?? "active") === "active"} onChange={(e) => setForm((f) => ({ ...f, status: e.target.checked ? "active" : "hidden" }))} className="h-4 w-4 rounded border-[var(--border)]" />
              <span className=" text-[var(--foreground)]">Profil visible par les recruteurs</span>
            </label>
            <p className=" text-[var(--muted-foreground)]">Quand activé, votre profil apparaît dans les recherches et peut être consulté via le lien sur la page.</p>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalVisibility(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </Dialog>

        {/* Profil professionnel — lecture seule + modale */}
        <div id="freelance" className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] rounded-2xl p-5 shadow-[var(--shadow-sm)] md:p-6 scroll-mt-24">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2 ">
              <h2 className="section-title text-[var(--foreground)]">Profil professionnel</h2>
              {form.currentTitle && <p className="text-[var(--foreground)]"><span className="font-medium">Titre actuel :</span> {form.currentTitle}</p>}
              {form.yearsOfExperience != null && <p className="text-[var(--foreground)]"><span className="font-medium">Années d&apos;expérience :</span> {form.yearsOfExperience}</p>}
              {form.seniority && <p className="text-[var(--foreground)]"><span className="font-medium">Niveau :</span> {SENIORITY_OPTIONS.find((o) => o.value === form.seniority)?.label ?? form.seniority}</p>}
              {form.availability && <p className="text-[var(--foreground)]"><span className="font-medium">Disponibilité :</span> {AVAILABILITY_OPTIONS.find((o) => o.value === form.availability)?.label ?? form.availability}</p>}
              {form.workMode && <p className="text-[var(--foreground)]"><span className="font-medium">Mode de travail :</span> {WORK_MODE_OPTIONS.find((o) => o.value === form.workMode)?.label ?? form.workMode}</p>}
              {(form.expectedSalaryMin != null || form.expectedSalaryMax != null) && <p className="text-[var(--foreground)]"><span className="font-medium">Salaire :</span> {[form.expectedSalaryMin != null ? `${form.expectedSalaryMin} k€` : "", form.expectedSalaryMax != null ? `${form.expectedSalaryMax} k€` : ""].filter(Boolean).join(" – ") || "—"}</p>}
              {(form.dailyRateMin != null || form.dailyRateMax != null) && <p className="text-[var(--foreground)]"><span className="font-medium">TJM :</span> {[form.dailyRateMin != null ? `${form.dailyRateMin} €/j` : "", form.dailyRateMax != null ? `${form.dailyRateMax} €/j` : ""].filter(Boolean).join(" – ") || "—"}</p>}
              {form.openToMissions && <p className="text-[var(--foreground)]"><span className="font-medium">Ouvert aux missions</span>{form.openToMissionsNote ? ` — ${form.openToMissionsNote}` : ""}</p>}
              {form.preferredCurrency && <p className="text-[var(--foreground)]"><span className="font-medium">Devise préférée :</span> {form.preferredCurrency}</p>}
              {!form.currentTitle && form.yearsOfExperience == null && !form.seniority && !form.availability && !form.workMode && form.expectedSalaryMin == null && form.expectedSalaryMax == null && (form.dailyRateMin == null && form.dailyRateMax == null) && !form.openToMissions && !form.preferredCurrency && <p className="text-[var(--muted-foreground)]">Aucune information professionnelle renseignée.</p>}
            </div>
            <Button variant="outline" size="sm" onClick={() => setModalProfessional(true)} className="shrink-0">
              <Pencil className="mr-1.5 h-4 w-4" /> Modifier
            </Button>
          </div>
          {form.openToMissions && (
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Freelance ou en mission ?{" "}
              <Link href="/dashboard/freelance" className="font-medium text-[var(--primary)] hover:underline">
                Gérez votre activité freelance
              </Link>
            </p>
          )}
        </div>

        <Dialog open={modalProfessional} onOpenChange={setModalProfessional} title="Profil professionnel">
          <form onSubmit={async (e) => { e.preventDefault(); const ok = await saveProfile(); if (ok) setModalProfessional(false); }} className="space-y-4">
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Titre actuel</label>
              <input type="text" value={form.currentTitle ?? ""} onChange={(e) => setForm((f) => ({ ...f, currentTitle: e.target.value }))} className="ui-input w-full" />
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Années d&apos;expérience</label>
              <input type="number" min={0} value={form.yearsOfExperience ?? ""} onChange={(e) => setForm((f) => ({ ...f, yearsOfExperience: e.target.value ? parseInt(e.target.value, 10) : undefined }))} className="ui-input w-full" />
            </div>
            <div>
              <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Niveau d&apos;expérience</label>
              <select value={form.seniority ?? ""} onChange={(e) => setForm((f) => ({ ...f, seniority: e.target.value || null }))} className="ui-input w-full">
                <option value="">—</option>
                {SENIORITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Disponibilité</label>
                <select value={form.availability ?? ""} onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value || null }))} className="ui-input w-full">
                  <option value="">—</option>
                  {AVAILABILITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Mode de travail</label>
                <select value={form.workMode ?? ""} onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value || null }))} className="ui-input w-full">
                  <option value="">—</option>
                  {WORK_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Salaire min (k€)</label>
                <input type="number" min={0} value={form.expectedSalaryMin ?? ""} onChange={(e) => setForm((f) => ({ ...f, expectedSalaryMin: e.target.value ? parseInt(e.target.value, 10) : undefined }))} className="ui-input w-full" />
              </div>
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">Salaire max. (k€)</label>
                <input type="number" min={0} value={form.expectedSalaryMax ?? ""} onChange={(e) => setForm((f) => ({ ...f, expectedSalaryMax: e.target.value ? parseInt(e.target.value, 10) : undefined }))} className="ui-input w-full" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">TJM min (€/jour)</label>
                <input type="number" min={0} value={form.dailyRateMin ?? ""} onChange={(e) => setForm((f) => ({ ...f, dailyRateMin: e.target.value ? parseInt(e.target.value, 10) : undefined }))} className="ui-input w-full" placeholder="Freelance" />
              </div>
              <div>
                <label className="mb-1.5 block  font-medium text-[var(--foreground)]">TJM max. (€/jour)</label>
                <input type="number" min={0} value={form.dailyRateMax ?? ""} onChange={(e) => setForm((f) => ({ ...f, dailyRateMax: e.target.value ? parseInt(e.target.value, 10) : undefined }))} className="ui-input w-full" placeholder="Freelance" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={form.openToMissions ?? false} onChange={(e) => setForm((f) => ({ ...f, openToMissions: e.target.checked }))} className="h-4 w-4 rounded border-[var(--input)]" />
                <span className="font-medium text-[var(--foreground)]">Ouvert aux missions (freelance / court terme)</span>
              </label>
            </div>
            {form.openToMissions && (
              <div>
                <label className="mb-1.5 block font-medium text-[var(--foreground)]">Précision (optionnel)</label>
                <input type="text" value={form.openToMissionsNote ?? ""} onChange={(e) => setForm((f) => ({ ...f, openToMissionsNote: e.target.value }))} className="ui-input w-full" placeholder="ex. Missions 3-6 mois, missions courtes" maxLength={255} />
              </div>
            )}
            <div>
              <label className="mb-1.5 block font-medium text-[var(--foreground)]">Devise préférée (optionnel)</label>
              <select value={form.preferredCurrency ?? ""} onChange={(e) => setForm((f) => ({ ...f, preferredCurrency: e.target.value || null }))} className="ui-input w-full">
                <option value="">Aucune</option>
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CHF">CHF</option>
              </select>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Utile pour les profils freelance / international.</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalProfessional(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </Dialog>

        <Dialog open={modalWorkContext} onOpenChange={setModalWorkContext} title="Contexte de travail (Match Réel)">
          <p className="mb-4 text-sm text-[var(--muted-foreground)]">
            Ces préférences permettent de mieux matcher avec les offres et les équipes. Environ 5 minutes.
          </p>
          <form onSubmit={async (e) => { e.preventDefault(); const ok = await saveProfile(); if (ok) setModalWorkContext(false); }} className="space-y-4">
            <div>
              <label className="mb-1.5 block font-medium text-[var(--foreground)]">Travail seul ou en équipe ?</label>
              <select value={form.workStyle ?? ""} onChange={(e) => setForm((f) => ({ ...f, workStyle: e.target.value || null }))} className="ui-input w-full">
                <option value="">—</option>
                {WORK_STYLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-[var(--foreground)]">Environnement préféré</label>
              <select value={form.workEnvironment ?? ""} onChange={(e) => setForm((f) => ({ ...f, workEnvironment: e.target.value || null }))} className="ui-input w-full">
                <option value="">—</option>
                {WORK_ENVIRONMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-[var(--foreground)]">Autonomie ou cadre ?</label>
              <select value={form.autonomyNeed ?? ""} onChange={(e) => setForm((f) => ({ ...f, autonomyNeed: e.target.value || null }))} className="ui-input w-full">
                <option value="">—</option>
                {AUTONOMY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-[var(--foreground)]">Rythme de travail</label>
              <select value={form.workPace ?? ""} onChange={(e) => setForm((f) => ({ ...f, workPace: e.target.value || null }))} className="ui-input w-full">
                <option value="">—</option>
                {WORK_PACE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalWorkContext(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </Dialog>
      </div>

      <ProfileCrudSections />
      <ProfileVersionsSection />
    </div>
  );
}

type DiffChange = { field: string; fieldLabel: string; fromLabel: string; toLabel: string };

function ProfileVersionsSection() {
  const [versions, setVersions] = useState<{ id: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [diffVersionId, setDiffVersionId] = useState<string | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [diffData, setDiffData] = useState<{ changes: DiffChange[] } | null>(null);

  useEffect(() => {
    fetch("/api/candidates/profile/versions")
      .then((r) => (r.ok ? r.json() : []))
      .then(setVersions)
      .finally(() => setLoading(false));
  }, []);

  async function showDiff(id: string) {
    if (diffVersionId === id) { setDiffVersionId(null); setDiffData(null); return; }
    setDiffVersionId(id);
    setDiffData(null);
    setDiffLoading(true);
    try {
      const res = await fetch(`/api/candidates/profile/versions/${id}/diff`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.changes) setDiffData(data);
      else setDiffData({ changes: [] });
    } finally {
      setDiffLoading(false);
    }
  }

  async function handleRestore(id: string) {
    if (!confirm("Restaurer cette version du profil ? Les données actuelles seront remplacées.")) return;
    setRestoring(id);
    try {
      const res = await fetch(`/api/candidates/profile/versions/${id}/restore`, { method: "POST" });
      if (res.ok) window.location.reload();
      else toast.error("Erreur lors de la restauration.");
    } finally {
      setRestoring(null);
    }
  }

  if (loading) {
    return (
      <div className="mt-8 rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] p-5">
        <div className="h-6 w-56 rounded bg-[var(--muted)] animate-pulse" />
        <div className="mt-1 h-4 w-full max-w-md rounded bg-[var(--muted)]/70 animate-pulse" />
        <ul className="mt-3 space-y-2" aria-hidden>
          {[1, 2, 3, 4].map((i) => (
            <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--muted)] px-3 py-2">
              <div className="h-4 w-36 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="flex gap-2">
                <div className="h-5 w-28 rounded bg-[var(--muted)]/50 animate-pulse" />
                <div className="h-5 w-20 rounded bg-[var(--muted)]/50 animate-pulse" />
              </div>
            </li>
          ))}
        </ul>
        <span className="sr-only">Chargement de l’historique des versions…</span>
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] p-5">
        <h2 className="section-title text-[var(--foreground)]">Historique des versions</h2>
        <p className="mt-1 text-[var(--muted-foreground)]">Aucune version enregistrée. Les sauvegardes sont créées à chaque enregistrement du profil.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] p-5">
      <h2 className="section-title text-[var(--foreground)]">Historique des versions</h2>
      <p className="mt-1  text-[var(--muted-foreground)]">Sauvegardes créées à chaque enregistrement. Comparez une version au profil actuel.</p>
      <ul className="mt-3 space-y-2">
        {versions.slice(0, 10).map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--muted)] px-3 py-2 ">
            <span className="text-[var(--muted-foreground)]">
              {new Date(v.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => showDiff(v.id)} className="font-medium text-violet-600 hover:underline">
                {diffVersionId === v.id ? "Masquer changements" : "Voir les changements"}
              </button>
              <button
                type="button"
                onClick={() => handleRestore(v.id)}
                disabled={restoring === v.id}
                className="font-medium text-[var(--primary)] hover:underline disabled:opacity-50"
              >
                {restoring === v.id ? "Restauration…" : "Restaurer"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {diffVersionId && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--muted)] p-3 ">
          <p className="font-medium text-[var(--foreground)]">Changements par rapport au profil actuel</p>
          {diffLoading ? (
            <p className="mt-2 text-[var(--muted-foreground)]">Chargement…</p>
          ) : diffData && diffData.changes.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {diffData.changes.map((c) => (
                <li key={c.field} className="flex flex-wrap gap-x-2 gap-y-0.5">
                  <span className="font-medium text-[var(--foreground)]">{c.fieldLabel}</span>
                  <span className="text-[var(--muted-foreground)]">: {c.fromLabel} → {c.toLabel}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[var(--muted-foreground)]">Aucune différence avec le profil actuel.</p>
          )}
        </div>
      )}
    </div>
  );
}
