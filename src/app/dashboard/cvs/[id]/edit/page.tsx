"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/dashboard/BackLink";
import { User, Briefcase, GraduationCap, Sparkles, FileText, PencilIcon, Trash2, Plus, ChevronUp, ChevronDown, List, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { getTemplateTheme, getTemplateFont, formatCvDate } from "@/lib/cv-theme";

export type CvSections = {
  identity: {
    firstName: string;
    lastName: string;
    phone: string | null;
    location: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    profilePhotoUrl: string | null;
    currentTitle: string | null;
    yearsOfExperience: number | null;
  };
  summary: { professionalSummary: string | null; bio: string | null };
  experiences: Array<{
    id: string;
    companyName: string;
    position: string;
    location: string | null;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    achievements: string[];
    technologiesUsed: string[];
  }>;
  education: Array<{
    id: string;
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  skills: Array<{ skill: { name: string }; yearsOfExperience?: number | string | null }>;
  certifications: Array<{ id: string; name: string; issuingOrganization: string | null; issueDate: string | null }>;
  projects: Array<{ id: string; name: string; description: string | null; technologiesUsed: string[] }>;
  languages?: Array<{ lang: string; level: string }>;
};

type CvDocument = {
  id: string;
  name: string;
  templateId: string;
  template: { name: string; layout: string; slug?: string };
  sections: CvSections;
  updatedAt: string;
};

type TabId = "identity" | "experiences" | "education" | "skills" | "summary" | "other";

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "identity", label: "Identité", icon: <User className="h-4 w-4" /> },
  { id: "experiences", label: "Expériences", icon: <Briefcase className="h-4 w-4" /> },
  { id: "education", label: "Formation", icon: <GraduationCap className="h-4 w-4" /> },
  { id: "skills", label: "Compétences", icon: <Sparkles className="h-4 w-4" /> },
  { id: "summary", label: "Résumé", icon: <FileText className="h-4 w-4" /> },
  { id: "other", label: "Autres", icon: <List className="h-4 w-4" /> },
];

function generateId(): string {
  return "tmp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
}

export default function CvEditPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<string | null>(null);
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sections, setSections] = useState<CvSections | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("identity");
  const [saving, setSaving] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expDraft, setExpDraft] = useState<{
    position: string;
    companyName: string;
    location: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description: string;
    achievements: string;
    technologiesUsed: string;
  } | null>(null);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduDraft, setEduDraft] = useState<{
    institutionName: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description: string;
  } | null>(null);
  const [newSkillName, setNewSkillName] = useState("");
  const [draggedExpId, setDraggedExpId] = useState<string | null>(null);
  const [dragOverExpIndex, setDragOverExpIndex] = useState<number | null>(null);
  const [draggedEduId, setDraggedEduId] = useState<string | null>(null);
  const [dragOverEduIndex, setDragOverEduIndex] = useState<number | null>(null);
  const [generatingSummaryWithAi, setGeneratingSummaryWithAi] = useState(false);

  useEffect(() => {
    params.then((p) => setId(p.id));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/candidates/cvs/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("CV introuvable");
        return r.json();
      })
      .then((data: CvDocument) => {
        setCv(data);
        setSections(JSON.parse(JSON.stringify(data.sections)));
      })
      .catch(() => setError("Impossible de charger ce CV."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!cv?.template?.slug) return;
    const font = getTemplateFont(cv.template.slug);
    if (!font?.href) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = font.href;
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, [cv?.template?.slug]);

  const updateSections = (updater: (prev: CvSections) => CvSections) => {
    setSections((prev) => (prev ? updater(prev) : null));
  };

  const saveSections = async () => {
    if (!id || !sections) return;
    if (saving) return;
    setSaving(true);
    try {
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv(updated);
      setSections(JSON.parse(JSON.stringify(updated.sections)));
      toast.success("Modifications enregistrées");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  function startAddExperience() {
    setExpDraft({
      position: "",
      companyName: "",
      location: "",
      startDate: "",
      endDate: "",
      isCurrent: false,
      description: "",
      achievements: "",
      technologiesUsed: "",
    });
    setEditingExpId("new");
  }

  function startEditExperience(exp: CvSections["experiences"][number]) {
    setExpDraft({
      position: exp.position,
      companyName: exp.companyName,
      location: exp.location ?? "",
      startDate: exp.startDate?.slice(0, 7) ?? "",
      endDate: exp.endDate?.slice(0, 7) ?? "",
      isCurrent: exp.isCurrent,
      description: exp.description ?? "",
      achievements: (exp.achievements ?? []).join("\n"),
      technologiesUsed: (exp.technologiesUsed ?? []).join(", "),
    });
    setEditingExpId(exp.id);
  }

  function saveExperience() {
    if (!sections || !expDraft) return;
    const achievements = expDraft.achievements.split(/\n/).map((s) => s.trim()).filter(Boolean);
    const technologiesUsed = expDraft.technologiesUsed.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    if (editingExpId === "new") {
      const newExp = {
        id: generateId(),
        position: expDraft.position.trim() || "Poste",
        companyName: expDraft.companyName.trim() || "Entreprise",
        location: expDraft.location.trim() || null,
        startDate: expDraft.startDate ? expDraft.startDate + "-01" : "",
        endDate: expDraft.isCurrent ? null : (expDraft.endDate ? expDraft.endDate + "-01" : null),
        isCurrent: expDraft.isCurrent,
        description: expDraft.description.trim() || null,
        achievements,
        technologiesUsed,
      };
      updateSections((s) => ({ ...s, experiences: [...s.experiences, newExp] }));
    } else {
      updateSections((s) => ({
        ...s,
        experiences: s.experiences.map((exp) =>
          exp.id === editingExpId
            ? {
                ...exp,
                position: expDraft.position.trim() || exp.position,
                companyName: expDraft.companyName.trim() || exp.companyName,
                location: expDraft.location.trim() || null,
                startDate: expDraft.startDate ? expDraft.startDate + "-01" : exp.startDate,
                endDate: expDraft.isCurrent ? null : (expDraft.endDate ? expDraft.endDate + "-01" : exp.endDate),
                isCurrent: expDraft.isCurrent,
                description: expDraft.description.trim() || null,
                achievements,
                technologiesUsed,
              }
            : exp
        ),
      }));
    }
    setEditingExpId(null);
    setExpDraft(null);
  }

  function cancelExperience() {
    setEditingExpId(null);
    setExpDraft(null);
  }

  function deleteExperience(expId: string) {
    if (!sections || !confirm("Supprimer cette expérience ?")) return;
    updateSections((s) => ({ ...s, experiences: s.experiences.filter((e) => e.id !== expId) }));
    if (editingExpId === expId) { setEditingExpId(null); setExpDraft(null); }
  }

  function moveExperience(fromIndex: number, direction: "up" | "down") {
    if (!sections) return;
    const len = sections.experiences.length;
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= len) return;
    const next = [...sections.experiences];
    [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
    updateSections((s) => ({ ...s, experiences: next }));
  }

  function moveExperienceTo(fromIndex: number, toIndex: number) {
    if (!sections || fromIndex === toIndex) return;
    const next = [...sections.experiences];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex > fromIndex ? toIndex - 1 : toIndex, 0, item);
    updateSections((s) => ({ ...s, experiences: next }));
  }

  function moveEducationTo(fromIndex: number, toIndex: number) {
    if (!sections || fromIndex === toIndex) return;
    const next = [...sections.education];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex > fromIndex ? toIndex - 1 : toIndex, 0, item);
    updateSections((s) => ({ ...s, education: next }));
  }

  function handleExpDragStart(e: React.DragEvent, id: string) {
    setDraggedExpId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  }
  function handleExpDragEnd() { setDraggedExpId(null); setDragOverExpIndex(null); }
  function handleExpDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverExpIndex(index);
  }
  function handleExpDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    setDragOverExpIndex(null);
    const id = draggedExpId ?? e.dataTransfer.getData("text/plain");
    if (!id || !sections) return;
    const fromIdx = sections.experiences.findIndex((x) => x.id === id);
    if (fromIdx === -1 || fromIdx === dropIndex) { setDraggedExpId(null); return; }
    moveExperienceTo(fromIdx, dropIndex);
    setDraggedExpId(null);
  }

  function handleEduDragStart(e: React.DragEvent, id: string) {
    setDraggedEduId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  }
  function handleEduDragEnd() { setDraggedEduId(null); setDragOverEduIndex(null); }
  function handleEduDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverEduIndex(index);
  }
  function handleEduDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    setDragOverEduIndex(null);
    const id = draggedEduId ?? e.dataTransfer.getData("text/plain");
    if (!id || !sections) return;
    const fromIdx = sections.education.findIndex((x) => x.id === id);
    if (fromIdx === -1 || fromIdx === dropIndex) { setDraggedEduId(null); return; }
    moveEducationTo(fromIdx, dropIndex);
    setDraggedEduId(null);
  }

  function moveEducation(fromIndex: number, direction: "up" | "down") {
    if (!sections) return;
    const len = sections.education.length;
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= len) return;
    const next = [...sections.education];
    [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
    updateSections((s) => ({ ...s, education: next }));
  }

  function startAddEducation() {
    setEduDraft({
      institutionName: "",
      degree: "",
      fieldOfStudy: "",
      startDate: "",
      endDate: "",
      isCurrent: false,
      description: "",
    });
    setEditingEduId("new");
  }

  function startEditEducation(edu: CvSections["education"][number]) {
    setEduDraft({
      institutionName: edu.institutionName,
      degree: edu.degree ?? "",
      fieldOfStudy: edu.fieldOfStudy ?? "",
      startDate: edu.startDate?.slice(0, 7) ?? "",
      endDate: edu.endDate?.slice(0, 7) ?? "",
      isCurrent: edu.isCurrent,
      description: edu.description ?? "",
    });
    setEditingEduId(edu.id);
  }

  function saveEducation() {
    if (!sections || !eduDraft) return;
    if (editingEduId === "new") {
      const newEdu = {
        id: generateId(),
        institutionName: eduDraft.institutionName.trim() || "Établissement",
        degree: eduDraft.degree.trim() || null,
        fieldOfStudy: eduDraft.fieldOfStudy.trim() || null,
        startDate: eduDraft.startDate ? eduDraft.startDate + "-01" : null,
        endDate: eduDraft.isCurrent ? null : (eduDraft.endDate ? eduDraft.endDate + "-01" : null),
        isCurrent: eduDraft.isCurrent,
        description: eduDraft.description.trim() || null,
      };
      updateSections((s) => ({ ...s, education: [...s.education, newEdu] }));
    } else {
      updateSections((s) => ({
        ...s,
        education: s.education.map((edu) =>
          edu.id === editingEduId
            ? {
                ...edu,
                institutionName: eduDraft.institutionName.trim() || edu.institutionName,
                degree: eduDraft.degree.trim() || null,
                fieldOfStudy: eduDraft.fieldOfStudy.trim() || null,
                startDate: eduDraft.startDate ? eduDraft.startDate + "-01" : edu.startDate,
                endDate: eduDraft.isCurrent ? null : (eduDraft.endDate ? eduDraft.endDate + "-01" : edu.endDate),
                isCurrent: eduDraft.isCurrent,
                description: eduDraft.description.trim() || null,
              }
            : edu
        ),
      }));
    }
    setEditingEduId(null);
    setEduDraft(null);
  }

  function cancelEducation() {
    setEditingEduId(null);
    setEduDraft(null);
  }

  function deleteEducation(eduId: string) {
    if (!sections || !confirm("Supprimer cette formation ?")) return;
    updateSections((s) => ({ ...s, education: s.education.filter((e) => e.id !== eduId) }));
    if (editingEduId === eduId) { setEditingEduId(null); setEduDraft(null); }
  }

  function addSkill() {
    const name = newSkillName.trim();
    if (!name || !sections) return;
    if (sections.skills.some((s) => (s.skill?.name ?? "").toLowerCase() === name.toLowerCase())) {
      toast.error("Cette compétence est déjà dans la liste");
      return;
    }
    updateSections((s) => ({ ...s, skills: [...s.skills, { skill: { name }, yearsOfExperience: null }] }));
    setNewSkillName("");
  }

  function removeSkill(index: number) {
    if (!sections) return;
    updateSections((s) => ({ ...s, skills: s.skills.filter((_, i) => i !== index) }));
  }

  function moveSkill(fromIndex: number, direction: "up" | "down") {
    if (!sections) return;
    const len = sections.skills.length;
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= len) return;
    const next = [...sections.skills];
    [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
    updateSections((s) => ({ ...s, skills: next }));
  }

  function setSkillYears(index: number, value: number | "") {
    if (!sections) return;
    const next = sections.skills.map((s, i) =>
      i === index ? { ...s, yearsOfExperience: value === "" ? null : value } : s
    );
    updateSections((s) => ({ ...s, skills: next }));
  }

  function buildCvContextText(s: CvSections): string {
    const parts: string[] = [];
    const { identity, experiences, education, skills, summary } = s;
    parts.push([identity.firstName, identity.lastName, identity.currentTitle].filter(Boolean).join(" "));
    if (summary.professionalSummary || summary.bio) parts.push(String(summary.professionalSummary || summary.bio).slice(0, 500));
    experiences.forEach((e) => parts.push(`${e.position} chez ${e.companyName}: ${(e.description || "").slice(0, 300)}`));
    education.forEach((e) => parts.push(`${e.institutionName} — ${e.degree || ""} ${e.fieldOfStudy || ""}: ${(e.description || "").slice(0, 200)}`));
    if (skills.length) parts.push(skills.map((x) => x.skill?.name ?? "").filter(Boolean).join(", "));
    return parts.join("\n\n").slice(0, 8000);
  }

  async function generateSummaryWithAi() {
    if (!sections) return;
    setGeneratingSummaryWithAi(true);
    try {
      const text = buildCvContextText(sections);
      const res = await fetch("/api/candidates/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "summary", text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible. Configurez Ollama pour activer l'assistant IA.");
        return;
      }
      if (data.summary) {
        updateSections((s) => ({
          ...s,
          summary: { ...s.summary, professionalSummary: data.summary, bio: s.summary.bio },
        }));
        toast.success("Résumé suggéré par l'IA. Modifiez si besoin puis enregistrez.");
      } else {
        toast.error("Aucun résumé généré.");
      }
    } catch {
      toast.error("Erreur lors de la génération.");
    } finally {
      setGeneratingSummaryWithAi(false);
    }
  }

  if (loading || !id) {
    return (
      <div className="flex min-h-0 flex-1 flex-col animate-fade-in p-4 sm:p-6" role="status" aria-live="polite">
        <div className="h-9 w-48 animate-pulse rounded bg-[var(--muted)]" />
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-[var(--muted)]/50" />
        <p className="sr-only">Chargement de l’éditeur…</p>
      </div>
    );
  }

  if (error || !cv || !sections) {
    return (
      <div className="flex min-h-0 flex-1 flex-col animate-fade-in p-4 sm:p-6">
        <p className="text-[var(--muted-foreground)]">{error || "Données manquantes."}</p>
        <Button variant="outline" asChild className="mt-4">
          <Link href="/dashboard/cvs">Retour aux CV</Link>
        </Button>
      </div>
    );
  }

  const theme = getTemplateTheme(cv.template.slug);
  const templateFont = getTemplateFont(cv.template.slug);
  const fullName = [sections.identity.firstName, sections.identity.lastName].filter(Boolean).join(" ") || "Candidat";

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--muted)]/15 to-[var(--content-bg)] p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <BackLink href="/dashboard/cvs" label="Mes CV" />
        <span className="text-[var(--muted-foreground)]">/</span>
        <Link href={`/dashboard/cvs/${id}`} className="truncate max-w-[140px] hover:text-[var(--foreground)]">
          {cv.name}
        </Link>
        <span className="text-[var(--muted-foreground)]">/</span>
        <span className="font-medium text-[var(--foreground)]" aria-current="page">
          Éditer
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Éditeur de CV</h1>
        <div className="flex flex-col items-end gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="default" className="rounded-full gap-2" asChild>
              <Link href={`/dashboard/cvs/${id}`}>Voir le CV</Link>
            </Button>
            <Button onClick={saveSections} disabled={saving} className="rounded-full gap-2" aria-busy={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Chaque enregistrement crée une version. Utilisez Historique sur la page CV pour restaurer.</p>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[1fr,380px]">
        {/* Tabs + form */}
        <Card className="flex flex-col overflow-hidden rounded-2xl border-[var(--border)]">
          <div className="flex border-b border-[var(--border)] bg-[var(--muted)]/30" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`panel-${tab.id}`}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-2 px-3 py-3 text-sm font-medium transition-colors sm:flex-initial ${
                  activeTab === tab.id
                    ? "border-b-2 border-[var(--primary)] bg-[var(--background)] text-[var(--foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {activeTab === "identity" && (
              <div id="panel-identity" role="tabpanel" aria-labelledby="tab-identity" className="space-y-4">
                <h2 className="text-sm font-semibold">Identité</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Prénom</label>
                    <Input
                      className="mt-1"
                      value={sections.identity.firstName}
                      onChange={(e) =>
                        updateSections((s) => ({
                          ...s,
                          identity: { ...s.identity, firstName: e.target.value },
                        }))
                      }
                      placeholder="Prénom"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Nom</label>
                    <Input
                      className="mt-1"
                      value={sections.identity.lastName}
                      onChange={(e) =>
                        updateSections((s) => ({
                          ...s,
                          identity: { ...s.identity, lastName: e.target.value },
                        }))
                      }
                      placeholder="Nom"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Titre actuel</label>
                  <Input
                    className="mt-1"
                    value={sections.identity.currentTitle ?? ""}
                    onChange={(e) =>
                      updateSections((s) => ({
                        ...s,
                        identity: { ...s.identity, currentTitle: e.target.value.trim() || null },
                      }))
                    }
                    placeholder="Ex. Développeur full-stack"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Années d&apos;expérience</label>
                  <Input
                    type="number"
                    min={0}
                    className="mt-1"
                    value={sections.identity.yearsOfExperience ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      const n = v === "" ? null : parseInt(v, 10);
                      updateSections((s) => ({
                        ...s,
                        identity: { ...s.identity, yearsOfExperience: n !== null && !Number.isNaN(n) ? n : null },
                      }));
                    }}
                    placeholder="Optionnel"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Téléphone</label>
                    <Input
                      className="mt-1"
                      value={sections.identity.phone ?? ""}
                      onChange={(e) =>
                        updateSections((s) => ({
                          ...s,
                          identity: { ...s.identity, phone: e.target.value.trim() || null },
                        }))
                      }
                      placeholder="+33 6 12 34 56 78"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Lieu</label>
                    <Input
                      className="mt-1"
                      value={sections.identity.location ?? ""}
                      onChange={(e) =>
                        updateSections((s) => ({
                          ...s,
                          identity: { ...s.identity, location: e.target.value.trim() || null },
                        }))
                      }
                      placeholder="Ville, pays"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">LinkedIn</label>
                  <Input
                    className="mt-1"
                    value={sections.identity.linkedinUrl ?? ""}
                    onChange={(e) =>
                      updateSections((s) => ({
                        ...s,
                        identity: { ...s.identity, linkedinUrl: e.target.value.trim() || null },
                      }))
                    }
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">GitHub</label>
                  <Input
                    className="mt-1"
                    value={sections.identity.githubUrl ?? ""}
                    onChange={(e) =>
                      updateSections((s) => ({
                        ...s,
                        identity: { ...s.identity, githubUrl: e.target.value.trim() || null },
                      }))
                    }
                    placeholder="https://github.com/..."
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Portfolio</label>
                  <Input
                    className="mt-1"
                    value={sections.identity.portfolioUrl ?? ""}
                    onChange={(e) =>
                      updateSections((s) => ({
                        ...s,
                        identity: { ...s.identity, portfolioUrl: e.target.value.trim() || null },
                      }))
                    }
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}

            {activeTab === "summary" && (
              <div id="panel-summary" role="tabpanel" aria-labelledby="tab-summary" className="space-y-4">
                <h2 className="text-sm font-semibold">Résumé professionnel</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-full text-xs" onClick={generateSummaryWithAi} disabled={generatingSummaryWithAi} aria-label="Générer le résumé avec l'IA">
                    <Sparkles className="h-3.5 w-3.5" />
                    {generatingSummaryWithAi ? "Génération…" : "Générer avec l'IA"}
                  </Button>
                </div>
                <textarea
                  className="min-h-[200px] w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                  value={sections.summary.professionalSummary ?? sections.summary.bio ?? ""}
                  onChange={(e) =>
                    updateSections((s) => ({
                      ...s,
                      summary: { ...s.summary, professionalSummary: e.target.value.trim() || null, bio: s.summary.bio },
                    }))
                  }
                  placeholder="Résumé en quelques lignes…"
                />
              </div>
            )}

            {activeTab === "experiences" && (
              <div id="panel-experiences" role="tabpanel" aria-labelledby="tab-experiences" className="space-y-4">
                <h2 className="text-sm font-semibold">Expériences</h2>
                {editingExpId && expDraft ? (
                  <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Poste</label>
                        <Input className="mt-0.5" value={expDraft.position} onChange={(e) => setExpDraft({ ...expDraft, position: e.target.value })} placeholder="Ex. Développeur" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Entreprise</label>
                        <Input className="mt-0.5" value={expDraft.companyName} onChange={(e) => setExpDraft({ ...expDraft, companyName: e.target.value })} placeholder="Nom de l'entreprise" />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Lieu</label>
                      <Input className="mt-0.5" value={expDraft.location} onChange={(e) => setExpDraft({ ...expDraft, location: e.target.value })} placeholder="Ville, pays" />
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                        <Input type="month" className="mt-0.5" value={expDraft.startDate} onChange={(e) => setExpDraft({ ...expDraft, startDate: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                        <Input type="month" className="mt-0.5" value={expDraft.endDate} onChange={(e) => setExpDraft({ ...expDraft, endDate: e.target.value })} disabled={expDraft.isCurrent} />
                      </div>
                      <label className="mt-4 flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={expDraft.isCurrent} onChange={(e) => setExpDraft({ ...expDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                        En poste
                      </label>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                      <textarea className="mt-0.5 min-h-[80px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={expDraft.description} onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })} placeholder="Résumé du poste…" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Réalisations (une par ligne)</label>
                      <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={expDraft.achievements} onChange={(e) => setExpDraft({ ...expDraft, achievements: e.target.value })} placeholder="Une réalisation par ligne" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Technologies (virgules)</label>
                      <Input className="mt-0.5" value={expDraft.technologiesUsed} onChange={(e) => setExpDraft({ ...expDraft, technologiesUsed: e.target.value })} placeholder="React, Node.js" />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveExperience} className="rounded-full">Enregistrer</Button>
                      <Button size="sm" variant="outline" onClick={cancelExperience} className="rounded-full">Annuler</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {sections.experiences.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/10 p-6 text-center">
                        <Briefcase className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" aria-hidden />
                        <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Aucune expérience</p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Ajoutez une expérience professionnelle pour l’afficher sur votre CV.</p>
                        <Button variant="outline" size="sm" className="mt-4 gap-2 rounded-full" onClick={startAddExperience} aria-label="Ajouter une expérience">
                          <Plus className="h-4 w-4" />
                          Ajouter une expérience
                        </Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-[var(--muted-foreground)]">Glissez-déposez ou utilisez les flèches pour réorganiser.</p>
                        <ul className="space-y-2">
                      {sections.experiences.map((exp, index) => (
                        <li key={exp.id}>
                          <div
                            draggable
                            onDragStart={(e) => handleExpDragStart(e, exp.id)}
                            onDragEnd={handleExpDragEnd}
                            onDragOver={(e) => handleExpDragOver(e, index)}
                            onDragLeave={() => setDragOverExpIndex(null)}
                            onDrop={(e) => handleExpDrop(e, index)}
                            className={`flex cursor-grab items-start justify-between gap-2 rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 active:cursor-grabbing ${draggedExpId === exp.id ? "opacity-60" : ""} ${dragOverExpIndex === index ? "ring-2 ring-[var(--primary)]/50" : ""}`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-2">
                              <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-sm">{exp.position}</p>
                                <p className="text-xs text-[var(--muted-foreground)]">{exp.companyName}</p>
                                <p className="text-xs text-[var(--muted-foreground)]">
                                  {formatCvDate(exp.startDate)}
                                  {exp.isCurrent ? " – En poste" : exp.endDate ? " – " + formatCvDate(exp.endDate) : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveExperience(index, "up")} disabled={index === 0} aria-label="Monter">
                                <ChevronUp className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveExperience(index, "down")} disabled={index === sections.experiences.length - 1} aria-label="Descendre">
                                <ChevronDown className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEditExperience(exp)} aria-label="Modifier">
                                <PencilIcon className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-[var(--destructive)]" onClick={() => deleteExperience(exp.id)} aria-label="Supprimer">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <Button variant="outline" size="sm" className="gap-2 rounded-full" onClick={startAddExperience} aria-label="Ajouter une expérience">
                      <Plus className="h-4 w-4" />
                      Ajouter une expérience
                    </Button>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "education" && (
              <div id="panel-education" role="tabpanel" aria-labelledby="tab-education" className="space-y-4">
                <h2 className="text-sm font-semibold">Formation</h2>
                {editingEduId && eduDraft ? (
                  <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Établissement</label>
                      <Input className="mt-0.5" value={eduDraft.institutionName} onChange={(e) => setEduDraft({ ...eduDraft, institutionName: e.target.value })} placeholder="Nom de l'établissement" />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Diplôme</label>
                        <Input className="mt-0.5" value={eduDraft.degree} onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })} placeholder="Ex. Master, Licence" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Domaine</label>
                        <Input className="mt-0.5" value={eduDraft.fieldOfStudy} onChange={(e) => setEduDraft({ ...eduDraft, fieldOfStudy: e.target.value })} placeholder="Ex. Informatique" />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                        <Input type="month" className="mt-0.5" value={eduDraft.startDate} onChange={(e) => setEduDraft({ ...eduDraft, startDate: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                        <Input type="month" className="mt-0.5" value={eduDraft.endDate} onChange={(e) => setEduDraft({ ...eduDraft, endDate: e.target.value })} disabled={eduDraft.isCurrent} />
                      </div>
                      <label className="mt-4 flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={eduDraft.isCurrent} onChange={(e) => setEduDraft({ ...eduDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                        En cours
                      </label>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                      <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={eduDraft.description} onChange={(e) => setEduDraft({ ...eduDraft, description: e.target.value })} placeholder="Optionnel" />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveEducation} className="rounded-full">Enregistrer</Button>
                      <Button size="sm" variant="outline" onClick={cancelEducation} className="rounded-full">Annuler</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {sections.education.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/10 p-6 text-center">
                        <GraduationCap className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" aria-hidden />
                        <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Aucune formation</p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Ajoutez un diplôme ou une formation pour l’afficher sur votre CV.</p>
                        <Button variant="outline" size="sm" className="mt-4 gap-2 rounded-full" onClick={startAddEducation} aria-label="Ajouter une formation">
                          <Plus className="h-4 w-4" />
                          Ajouter une formation
                        </Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-[var(--muted-foreground)]">Glissez-déposez ou utilisez les flèches pour réorganiser.</p>
                        <ul className="space-y-2">
                      {sections.education.map((edu, index) => (
                        <li key={edu.id}>
                          <div
                            draggable
                            onDragStart={(e) => handleEduDragStart(e, edu.id)}
                            onDragEnd={handleEduDragEnd}
                            onDragOver={(e) => handleEduDragOver(e, index)}
                            onDragLeave={() => setDragOverEduIndex(null)}
                            onDrop={(e) => handleEduDrop(e, index)}
                            className={`flex cursor-grab items-start justify-between gap-2 rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 active:cursor-grabbing ${draggedEduId === edu.id ? "opacity-60" : ""} ${dragOverEduIndex === index ? "ring-2 ring-[var(--primary)]/50" : ""}`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-2">
                              <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-sm">{edu.institutionName}</p>
                                <p className="text-xs text-[var(--muted-foreground)]">{[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}</p>
                                <p className="text-xs text-[var(--muted-foreground)]">
                                  {edu.startDate && formatCvDate(edu.startDate)}
                                  {edu.endDate && " – " + formatCvDate(edu.endDate)}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveEducation(index, "up")} disabled={index === 0} aria-label="Monter">
                                <ChevronUp className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveEducation(index, "down")} disabled={index === sections.education.length - 1} aria-label="Descendre">
                                <ChevronDown className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEditEducation(edu)} aria-label="Modifier">
                                <PencilIcon className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-[var(--destructive)]" onClick={() => deleteEducation(edu.id)} aria-label="Supprimer">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <Button variant="outline" size="sm" className="gap-2 rounded-full" onClick={startAddEducation} aria-label="Ajouter une formation">
                      <Plus className="h-4 w-4" />
                      Ajouter une formation
                    </Button>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "skills" && (
              <div id="panel-skills" role="tabpanel" aria-labelledby="tab-skills" className="space-y-4">
                <h2 className="text-sm font-semibold">Compétences</h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Ajoutez ou supprimez des compétences pour ce CV. Les modifications sont enregistrées avec le bouton Enregistrer en haut de page.
                </p>
                <ul className="space-y-2">
                  {sections.skills.map((s, index) => (
                    <li key={index} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 px-3 py-2">
                      <span className="min-w-0 flex-1 text-sm font-medium">{s.skill?.name ?? ""}</span>
                      <div className="flex items-center gap-1.5">
                        <label className="sr-only" htmlFor={`skill-years-${index}`}>Années d&apos;expérience</label>
                        <Input
                          id={`skill-years-${index}`}
                          type="number"
                          min={0}
                          max={99}
                          placeholder="Ans"
                          className="h-8 w-16 text-center text-xs"
                          value={s.yearsOfExperience != null && s.yearsOfExperience !== "" ? String(s.yearsOfExperience) : ""}
                          onChange={(e) => {
                            const v = e.target.value;
                            setSkillYears(index, v === "" ? "" : Math.max(0, Math.min(99, parseInt(v, 10) || 0)));
                          }}
                        />
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveSkill(index, "up")} disabled={index === 0} aria-label="Monter">
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveSkill(index, "down")} disabled={index === sections.skills.length - 1} aria-label="Descendre">
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-[var(--destructive)]" onClick={() => removeSkill(index)} aria-label="Supprimer cette compétence">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Input
                    className="flex-1"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                    placeholder="Ex. React, Management..."
                  />
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-full shrink-0" onClick={addSkill} disabled={!newSkillName.trim()} aria-label="Ajouter la compétence">
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </Button>
                </div>
                <Button variant="ghost" size="sm" asChild className="text-xs text-[var(--muted-foreground)]">
                  <Link href="/dashboard/profile">Gérer toutes les compétences dans Mon profil</Link>
                </Button>
              </div>
            )}

            {activeTab === "other" && (
              <div id="panel-other" role="tabpanel" aria-labelledby="tab-other" className="space-y-4">
                <h2 className="text-sm font-semibold">Certifications, Projets, Langues</h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Ces sections sont alimentées depuis votre profil. Modifiez-les dans Mon profil pour les mettre à jour sur ce CV.
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Pour un CV mission ou freelance, ajoutez les centres d&apos;intérêt &quot;Freelance&quot; ou &quot;Portage salarial&quot; dans Mon profil.
                </p>
                {sections.certifications.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-[var(--muted-foreground)]">Certifications</h3>
                    <ul className="mt-1 list-inside list-disc text-sm">
                      {sections.certifications.map((c) => (
                        <li key={c.id}>{c.name}{c.issuingOrganization ? ` (${c.issuingOrganization})` : ""}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {sections.projects.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-[var(--muted-foreground)]">Projets</h3>
                    <ul className="mt-1 space-y-1 text-sm">
                      {sections.projects.map((p) => (
                        <li key={p.id}><span className="font-medium">{p.name}</span>{p.description && ` — ${p.description.slice(0, 60)}${p.description.length > 60 ? "…" : ""}`}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {(sections.languages?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-[var(--muted-foreground)]">Langues</h3>
                    <p className="mt-1 text-sm">{sections.languages!.map((l) => `${l.lang}${l.level ? ` — ${l.level}` : ""}`).join(" · ")}</p>
                  </div>
                )}
                {sections.certifications.length === 0 && sections.projects.length === 0 && (!sections.languages || sections.languages.length === 0) && (
                  <p className="text-sm text-[var(--muted-foreground)]">Aucune certification, projet ou langue renseigné dans votre profil.</p>
                )}
                <Button variant="outline" size="sm" asChild className="rounded-full">
                  <Link href="/dashboard/profile">Ouvrir Mon profil</Link>
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* Preview */}
        <div className="hidden lg:block">
          <div className="sticky top-4">
            <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">Aperçu</p>
            <Card
              className="overflow-hidden rounded-2xl border shadow-lg"
              style={templateFont ? { fontFamily: templateFont.fontFamily } : undefined}
            >
              <CardContent
                className="max-h-[calc(100vh-8rem)] overflow-y-auto p-4"
                style={theme.paper ? { background: theme.paper } : undefined}
              >
                <div style={{ borderLeftColor: theme.accent }} className="border-l-4 pl-3">
                  <h3 className="text-lg font-bold">{fullName}</h3>
                  {sections.identity.currentTitle && (
                    <p className="text-sm text-[var(--muted-foreground)]">{sections.identity.currentTitle}</p>
                  )}
                  {sections.identity.yearsOfExperience != null && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {sections.identity.yearsOfExperience} an
                      {sections.identity.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
                    </p>
                  )}
                </div>
                {(sections.summary.professionalSummary || sections.summary.bio) && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Résumé
                    </h4>
                    <p className="mt-1 whitespace-pre-wrap text-sm">
                      {(sections.summary.professionalSummary || sections.summary.bio || "").trim()}
                    </p>
                  </section>
                )}
                {sections.experiences.length > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Expériences
                    </h4>
                    <ul className="mt-2 space-y-2">
                      {sections.experiences.slice(0, 3).map((exp) => (
                        <li key={exp.id}>
                          <span className="font-semibold text-sm">{exp.position}</span>
                          <p className="text-xs text-[var(--muted-foreground)]">{exp.companyName}</p>
                          <p className="text-xs text-[var(--muted-foreground)]">
                            {formatCvDate(exp.startDate)}
                            {exp.isCurrent ? " – En poste" : exp.endDate ? " – " + formatCvDate(exp.endDate) : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {sections.education.length > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Formation
                    </h4>
                    <ul className="mt-2 space-y-1 text-sm">
                      {sections.education.slice(0, 2).map((edu) => (
                        <li key={edu.id}>
                          <span className="font-semibold">{edu.institutionName}</span>
                          {(edu.degree || edu.fieldOfStudy) && (
                            <span className="text-[var(--muted-foreground)]">
                              {" · "}
                              {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {sections.skills.length > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Compétences
                    </h4>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {sections.skills
                        .map((s) => {
                          const name = s.skill?.name ?? "";
                          const years = s.yearsOfExperience != null && s.yearsOfExperience !== "";
                          return years ? name + " (" + s.yearsOfExperience + " an" + (Number(s.yearsOfExperience) > 1 ? "s" : "") + ")" : name;
                        })
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </section>
                )}
                {sections.certifications.length > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Certifications
                    </h4>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {sections.certifications.map((c) => c.name + (c.issuingOrganization ? ` (${c.issuingOrganization})` : "")).join(" · ")}
                    </p>
                  </section>
                )}
                {sections.projects.length > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Projets
                    </h4>
                    <ul className="mt-1 space-y-0.5 text-sm text-[var(--muted-foreground)]">
                      {sections.projects.slice(0, 2).map((p) => (
                        <li key={p.id}><span className="font-medium text-[var(--foreground)]">{p.name}</span>{p.description ? ` — ${p.description.slice(0, 40)}${p.description.length > 40 ? "…" : ""}` : ""}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {(sections.languages?.length ?? 0) > 0 && (
                  <section className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                      Langues
                    </h4>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {sections.languages!.map((l) => `${l.lang}${l.level ? ` — ${l.level}` : ""}`).join(" · ")}
                    </p>
                  </section>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
