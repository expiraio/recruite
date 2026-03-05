"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/dashboard/BackLink";
import { Printer, Phone, MapPin, Linkedin, Github, Globe, PencilIcon, CheckIcon, FileText, History, FileDown, Copy, Sparkles } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

type CvSections = {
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
  customizations?: Record<string, unknown> | null;
  updatedAt: string;
};

function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

/** Template colors from docs/features/gen/color (CV Color & Design Guide) */
function getTemplateTheme(slug: string | undefined): { accent: string; sidebarBg?: string; sidebarLight?: boolean; ink?: string; paper?: string; rule?: string } {
  switch (slug) {
    case "classique-elegant":
      return { accent: "#1a1a2e", ink: "#1a1a2e", paper: "#ffffff", rule: "#e0dbd0" };
    case "moderne-bicolonne":
      return { accent: "#4a90d9", sidebarBg: "#2d3748" };
    case "minimaliste-light":
      return { accent: "#444", ink: "#111", paper: "#fafafa", rule: "#e8e8e8" };
    case "tech-stack":
      return { accent: "#52b788", sidebarBg: "#2d6a4f" };
    case "creative-sidebar":
      return { accent: "#c9a84c", sidebarBg: "#f5f0e8", sidebarLight: true };
    default:
      return { accent: "var(--primary)" };
  }
}

/** Template fonts from docs/features/gen/template — Google Fonts for visual differentiation */
function getTemplateFont(slug: string | undefined): { fontFamily: string; href: string } | null {
  switch (slug) {
    case "classique-elegant":
      return { fontFamily: "'Playfair Display', 'Cormorant Garamond', serif", href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Cormorant+Garamond:wght@400;600&display=swap" };
    case "moderne-bicolonne":
      return { fontFamily: "'DM Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap" };
    case "minimaliste-light":
      return { fontFamily: "'IBM Plex Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" };
    case "tech-stack":
      return { fontFamily: "'DM Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap" };
    case "creative-sidebar":
      return { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Playfair+Display:wght@400;600&display=swap" };
    default:
      return null;
  }
}

function TwoColumnLayout({
  identity,
  summary,
  experiences,
  education,
  skills,
  certifications,
  projects,
  languages = [],
  contactLines,
  fullName,
  theme,
  editingSummary,
  summaryDraft,
  savingSummary,
  onSummaryDraftChange,
  onSaveSummary,
  onCancelEditSummary,
  onStartEditSummary,
  onImproveSummaryWithAi,
  improvingSummaryWithAi,
  editingExperienceId,
  experienceDraft,
  onExperienceDraftChange,
  onSaveExperience,
  onCancelEditExperience,
  onStartEditExperience,
  savingExperience,
  editingEducationId,
  educationDraft,
  onEducationDraftChange,
  onSaveEducation,
  onCancelEditEducation,
  onStartEditEducation,
  savingEducation,
  editingIdentity,
  identityDraft,
  onIdentityDraftChange,
  onSaveIdentity,
  onCancelEditIdentity,
  onStartEditIdentity,
  savingIdentity,
  editorHref,
}: {
  identity: CvSections["identity"];
  summary: CvSections["summary"];
  experiences: CvSections["experiences"];
  education: CvSections["education"];
  skills: CvSections["skills"];
  certifications: CvSections["certifications"];
  projects: CvSections["projects"];
  languages?: Array<{ lang: string; level: string }>;
  contactLines: string[];
  fullName: string;
  theme: { accent: string; sidebarBg?: string; sidebarLight?: boolean; ink?: string; paper?: string; rule?: string };
  editingSummary?: boolean;
  summaryDraft?: string;
  savingSummary?: boolean;
  onSummaryDraftChange?: (v: string) => void;
  onSaveSummary?: () => void;
  onCancelEditSummary?: () => void;
  onStartEditSummary?: () => void;
  onImproveSummaryWithAi?: () => void;
  improvingSummaryWithAi?: boolean;
  editingExperienceId?: string | null;
  experienceDraft?: { position: string; companyName: string; location: string; startDate: string; endDate: string; isCurrent: boolean; description: string; achievements: string; technologiesUsed: string } | null;
  onExperienceDraftChange?: (draft: { position: string; companyName: string; location: string; startDate: string; endDate: string; isCurrent: boolean; description: string; achievements: string; technologiesUsed: string }) => void;
  onSaveExperience?: () => void;
  onCancelEditExperience?: () => void;
  onStartEditExperience?: (exp: CvSections["experiences"][number]) => void;
  savingExperience?: boolean;
  editingEducationId?: string | null;
  educationDraft?: { institutionName: string; degree: string; fieldOfStudy: string; startDate: string; endDate: string; isCurrent: boolean; description: string } | null;
  onEducationDraftChange?: (draft: { institutionName: string; degree: string; fieldOfStudy: string; startDate: string; endDate: string; isCurrent: boolean; description: string }) => void;
  onSaveEducation?: () => void;
  onCancelEditEducation?: () => void;
  onStartEditEducation?: (edu: CvSections["education"][number]) => void;
  savingEducation?: boolean;
  editingIdentity?: boolean;
  identityDraft?: { firstName: string; lastName: string; currentTitle: string; phone: string; location: string; linkedinUrl: string; githubUrl: string; portfolioUrl: string; yearsOfExperience: string } | null;
  onIdentityDraftChange?: (draft: { firstName: string; lastName: string; currentTitle: string; phone: string; location: string; linkedinUrl: string; githubUrl: string; portfolioUrl: string; yearsOfExperience: string }) => void;
  onSaveIdentity?: () => void;
  onCancelEditIdentity?: () => void;
  onStartEditIdentity?: () => void;
  savingIdentity?: boolean;
  editorHref?: string;
}) {
  const accentStyle = { borderLeftColor: theme.accent };
  const isLightSidebar = theme.sidebarLight === true;
  const sidebarStyle = theme.sidebarBg
    ? isLightSidebar
      ? { background: theme.sidebarBg, color: "#1a1a1a", borderColor: "rgba(0,0,0,0.08)" }
      : { background: theme.sidebarBg, color: "#fff", borderColor: "rgba(255,255,255,0.15)" }
    : {};
  return (
    <div className="flex min-h-0 flex-col sm:flex-row print:flex-row">
      <div className="h-1.5 w-full print:h-0.5 sm:hidden" style={{ background: theme.accent }} aria-hidden />
      <aside
        className="w-full shrink-0 border-b px-5 py-5 sm:w-64 sm:border-b-0 sm:border-r sm:py-6 print:w-52 print:border-b-0 print:border-r"
        style={
          theme.sidebarBg
            ? {
                ...sidebarStyle,
                borderRightColor: isLightSidebar ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.2)",
              }
            : { backgroundColor: "var(--muted)", borderColor: "var(--border)" }
        }
      >
        <div className="h-1.5 w-full print:h-0.5 hidden sm:block" style={{ background: theme.accent }} aria-hidden />
        {editingIdentity && identityDraft ? (
          <div className="space-y-3 print:hidden">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium opacity-80">Prénom</label>
                <Input className="mt-0.5 h-9 text-sm" value={identityDraft.firstName} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, firstName: e.target.value })} placeholder="Prénom" />
              </div>
              <div>
                <label className="text-xs font-medium opacity-80">Nom</label>
                <Input className="mt-0.5 h-9 text-sm" value={identityDraft.lastName} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, lastName: e.target.value })} placeholder="Nom" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">Titre</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.currentTitle} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, currentTitle: e.target.value })} placeholder="Ex. Développeur full-stack" />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">Années d&apos;expérience</label>
              <Input type="number" min={0} className="mt-0.5 h-9 text-sm" value={identityDraft.yearsOfExperience} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, yearsOfExperience: e.target.value })} placeholder="Optionnel" />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">Téléphone</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.phone} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, phone: e.target.value })} placeholder="+33 6 12 34 56 78" />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">Lieu</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.location} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, location: e.target.value })} placeholder="Ville, pays" />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">LinkedIn</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.linkedinUrl} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">GitHub</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.githubUrl} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, githubUrl: e.target.value })} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="text-xs font-medium opacity-80">Portfolio</label>
              <Input className="mt-0.5 h-9 text-sm" value={identityDraft.portfolioUrl} onChange={(e) => onIdentityDraftChange?.({ ...identityDraft, portfolioUrl: e.target.value })} placeholder="https://..." />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" onClick={onSaveIdentity} disabled={savingIdentity} className="rounded-full gap-1.5" aria-busy={savingIdentity}>
                {savingIdentity ? "Enregistrement…" : "Enregistrer"}
              </Button>
              <Button size="sm" variant="outline" onClick={onCancelEditIdentity} disabled={savingIdentity} className="rounded-full">
                Annuler
              </Button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{fullName}</h2>
            {identity.currentTitle && <p className="mt-1 text-sm opacity-90">{identity.currentTitle}</p>}
            {identity.yearsOfExperience != null && (
              <p className="text-xs opacity-75">
                {identity.yearsOfExperience} an{identity.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
              </p>
            )}
            {contactLines.length > 0 && (
              <div className="mt-4 space-y-2 text-sm opacity-90">
                {identity.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" />{identity.phone}</p>}
                {identity.location && <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" />{identity.location}</p>}
                {identity.linkedinUrl && <a href={identity.linkedinUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline opacity-90"><Linkedin className="h-3.5 w-3.5 shrink-0" />LinkedIn</a>}
                {identity.githubUrl && <a href={identity.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline opacity-90"><Github className="h-3.5 w-3.5 shrink-0" />GitHub</a>}
                {identity.portfolioUrl && <a href={identity.portfolioUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline opacity-90"><Globe className="h-3.5 w-3.5 shrink-0" />Portfolio</a>}
              </div>
            )}
            {identity.profilePhotoUrl && (
              <div className="relative mt-4 h-20 w-20 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={identity.profilePhotoUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}
            {onStartEditIdentity && (
              <Button variant="ghost" size="sm" className="mt-4 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={onStartEditIdentity} aria-label="Modifier l'identité">
                <PencilIcon className="h-3.5 w-3.5" />
                Modifier l&apos;identité
              </Button>
            )}
          </>
        )}
        {skills.length > 0 && (
          <section className="mt-5">
            <h3 className="border-l-2 pl-2 text-xs font-semibold uppercase tracking-wider opacity-80" style={accentStyle}>Compétences</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span
                  key={s.skill?.name ?? ""}
                  className="rounded px-2 py-0.5 text-xs opacity-90"
                  style={
                    theme.sidebarBg
                      ? isLightSidebar
                        ? { background: "rgba(0,0,0,0.06)", color: "#1a1a1a" }
                        : { background: "rgba(255,255,255,0.15)", color: "#fff" }
                      : { background: "var(--secondary)", color: "var(--secondary-foreground)" }
                  }
                >
                  {s.skill?.name ?? ""}
                  {s.yearsOfExperience != null && s.yearsOfExperience !== "" && (
                    <span className="opacity-80"> ({s.yearsOfExperience} an{Number(s.yearsOfExperience) > 1 ? "s" : ""})</span>
                  )}
                </span>
              ))}
            </div>
          </section>
        )}
        {languages.length > 0 && (
          <section className="mt-5">
            <h3 className="border-l-2 pl-2 text-xs font-semibold uppercase tracking-wider opacity-80" style={accentStyle}>Langues</h3>
            <div className="mt-2 space-y-1 text-xs opacity-90">
              {languages.map((l, i) => (
                <p key={i}><span className="font-medium">{l.lang}</span>{l.level ? ` — ${l.level}` : ""}</p>
              ))}
            </div>
          </section>
        )}
      </aside>
      <div
        className="min-w-0 flex-1 p-5 sm:p-6 print:bg-white print:p-6"
        style={
          theme.paper
            ? { background: theme.paper }
            : { background: "linear-gradient(to bottom, var(--card), var(--card) 95%)" }
        }
      >
        {(summary.professionalSummary || summary.bio || editingSummary) && (
          <section className="mb-5">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Résumé</h3>
            {editingSummary ? (
              <div className="mt-2 space-y-3 print:hidden">
                <textarea
                  value={summaryDraft ?? ""}
                  onChange={(e) => onSummaryDraftChange?.(e.target.value)}
                  className="min-h-[120px] w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm leading-relaxed outline-none transition-colors placeholder:text-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--primary)]/30"
                  placeholder="Résumé professionnel…"
                  aria-label="Résumé professionnel"
                  disabled={savingSummary}
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={onSaveSummary} disabled={savingSummary} className="rounded-full gap-1.5" aria-busy={savingSummary}>
                    {savingSummary ? "Enregistrement…" : "Enregistrer"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={onCancelEditSummary} disabled={savingSummary} className="rounded-full">
                    Annuler
                  </Button>
                </div>
              </div>
              ) : (
              <>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{summary.professionalSummary?.trim() || summary.bio?.trim() || ""}</p>
                <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                  {onStartEditSummary && (
                    <Button variant="ghost" size="sm" className="-ml-1 gap-1.5 rounded-full text-xs" onClick={onStartEditSummary} aria-label="Modifier le résumé">
                      <PencilIcon className="h-3.5 w-3.5" />
                      Modifier le résumé
                    </Button>
                  )}
                  {onImproveSummaryWithAi && (
                    <Button variant="ghost" size="sm" className="gap-1.5 rounded-full text-xs" onClick={onImproveSummaryWithAi} disabled={improvingSummaryWithAi} aria-label="Améliorer le résumé avec l'IA">
                      <Sparkles className="h-3.5 w-3.5" />
                      {improvingSummaryWithAi ? "Génération…" : "Améliorer avec l'IA"}
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>
        )}
        {!(summary.professionalSummary || summary.bio) && !editingSummary && onStartEditSummary && (
          <section className="mb-5 print:hidden">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Résumé</h3>
            <Button variant="outline" size="sm" className="mt-2 gap-1.5 rounded-full text-xs" onClick={onStartEditSummary} aria-label="Ajouter un résumé">
              <PencilIcon className="h-3.5 w-3.5" />
              Ajouter un résumé
            </Button>
          </section>
        )}
        {experiences.length > 0 && (
          <section className="mb-5">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Expériences</h3>
            <ul className="mt-2 space-y-3">
              {experiences.map((exp) => (
                <li key={exp.id} className="rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0">
                  {editingExperienceId === exp.id && experienceDraft ? (
                    <div className="space-y-3 print:hidden">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Poste</label>
                          <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.position} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, position: e.target.value })} placeholder="Ex. Développeur" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Entreprise</label>
                          <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.companyName} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, companyName: e.target.value })} placeholder="Nom de l'entreprise" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Lieu</label>
                        <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.location} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, location: e.target.value })} placeholder="Ville, pays" />
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                          <Input type="month" className="mt-0.5 h-9 text-sm" value={experienceDraft.startDate} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, startDate: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                          <Input type="month" className="mt-0.5 h-9 text-sm" value={experienceDraft.endDate} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, endDate: e.target.value })} disabled={experienceDraft.isCurrent} />
                        </div>
                        <label className="mt-4 flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={experienceDraft.isCurrent} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                          En poste actuellement
                        </label>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                        <textarea className="mt-0.5 min-h-[80px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={experienceDraft.description} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, description: e.target.value })} placeholder="Résumé du poste…" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Réalisations (une par ligne)</label>
                        <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={experienceDraft.achievements} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, achievements: e.target.value })} placeholder="Réalisation 1&#10;Réalisation 2" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Technologies (séparées par des virgules)</label>
                        <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.technologiesUsed} onChange={(e) => onExperienceDraftChange?.({ ...experienceDraft, technologiesUsed: e.target.value })} placeholder="React, Node.js, TypeScript" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={onSaveExperience} disabled={savingExperience} className="rounded-full gap-1.5" aria-busy={savingExperience}>
                          {savingExperience ? "Enregistrement…" : "Enregistrer"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={onCancelEditExperience} disabled={savingExperience} className="rounded-full">
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap justify-between gap-1">
                        <span className="font-semibold text-sm">{exp.position}</span>
                        <span className="text-xs text-[var(--muted-foreground)]">{formatDate(exp.startDate)}{exp.isCurrent ? " – En poste" : exp.endDate ? ` – ${formatDate(exp.endDate)}` : ""}</span>
                      </div>
                      <p className="text-xs font-medium text-[var(--muted-foreground)]">{exp.companyName}</p>
                      {(exp.description || exp.achievements?.length) && (
                        <div className="mt-1 text-xs">
                          {exp.description && <p className="whitespace-pre-wrap">{exp.description}</p>}
                          {exp.achievements?.length > 0 && <ul className="mt-0.5 list-inside list-disc">{exp.achievements.map((a, i) => <li key={i}>{a}</li>)}</ul>}
                        </div>
                      )}
                      {exp.technologiesUsed?.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{exp.technologiesUsed.map((tech) => <span key={tech} className="rounded bg-[var(--secondary)]/80 px-1.5 py-0.5 text-[10px]">{tech}</span>)}</div>}
                      {onStartEditExperience && (
                        <Button variant="ghost" size="sm" className="mt-2 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={() => onStartEditExperience(exp)} aria-label="Modifier cette expérience">
                          <PencilIcon className="h-3.5 w-3.5" />
                          Modifier
                        </Button>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {experiences.length === 0 && editorHref && (
          <section className="mb-5 print:hidden">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Expériences</h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucune expérience renseignée.</p>
            <Button asChild variant="outline" size="sm" className="mt-2 gap-1.5 rounded-full text-xs">
              <Link href={editorHref}>Ouvrir l&apos;éditeur pour ajouter</Link>
            </Button>
          </section>
        )}
        {education.length > 0 && (
          <section className="mb-5">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Formation</h3>
            <ul className="mt-2 space-y-2">
              {education.map((edu) => (
                <li key={edu.id} className="rounded-lg border border-[var(--border)]/50 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0">
                  {editingEducationId === edu.id && educationDraft ? (
                    <div className="space-y-3 print:hidden">
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Établissement</label>
                        <Input className="mt-0.5 h-9 text-sm" value={educationDraft.institutionName} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, institutionName: e.target.value })} placeholder="Nom de l'établissement" />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Diplôme</label>
                          <Input className="mt-0.5 h-9 text-sm" value={educationDraft.degree} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, degree: e.target.value })} placeholder="Ex. Master, Licence" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Domaine</label>
                          <Input className="mt-0.5 h-9 text-sm" value={educationDraft.fieldOfStudy} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, fieldOfStudy: e.target.value })} placeholder="Ex. Informatique" />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                          <Input type="month" className="mt-0.5 h-9 text-sm" value={educationDraft.startDate} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, startDate: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                          <Input type="month" className="mt-0.5 h-9 text-sm" value={educationDraft.endDate} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, endDate: e.target.value })} disabled={educationDraft.isCurrent} />
                        </div>
                        <label className="mt-4 flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={educationDraft.isCurrent} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                          En cours
                        </label>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                        <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={educationDraft.description} onChange={(e) => onEducationDraftChange?.({ ...educationDraft, description: e.target.value })} placeholder="Optionnel" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={onSaveEducation} disabled={savingEducation} className="rounded-full gap-1.5" aria-busy={savingEducation}>
                          {savingEducation ? "Enregistrement…" : "Enregistrer"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={onCancelEditEducation} disabled={savingEducation} className="rounded-full">
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="font-semibold text-sm">{edu.institutionName}</span>
                      {(edu.degree || edu.fieldOfStudy) && <p className="text-xs text-[var(--muted-foreground)]">{[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}</p>}
                      <p className="text-xs text-[var(--muted-foreground)]">{edu.startDate && formatDate(edu.startDate)}{edu.endDate && ` – ${formatDate(edu.endDate)}`}</p>
                      {onStartEditEducation && (
                        <Button variant="ghost" size="sm" className="mt-2 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={() => onStartEditEducation(edu)} aria-label="Modifier cette formation">
                          <PencilIcon className="h-3.5 w-3.5" />
                          Modifier
                        </Button>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {education.length === 0 && editorHref && (
          <section className="mb-5 print:hidden">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Formation</h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucune formation renseignée.</p>
            <Button asChild variant="outline" size="sm" className="mt-2 gap-1.5 rounded-full text-xs">
              <Link href={editorHref}>Ouvrir l&apos;éditeur pour ajouter</Link>
            </Button>
          </section>
        )}
        {certifications.length > 0 && (
          <section className="mb-5">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Certifications</h3>
            <ul className="mt-2 space-y-0.5 text-xs"><li className="list-inside list-disc">{certifications.map((c) => c.name + (c.issuingOrganization ? ` (${c.issuingOrganization})` : "")).join(" · ")}</li></ul>
          </section>
        )}
        {projects.length > 0 && (
          <section className="mb-5">
            <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={accentStyle}>Projets</h3>
            <ul className="mt-2 space-y-2">
              {projects.map((p) => (
                <li key={p.id} className="rounded-lg border border-[var(--border)]/50 p-2 print:border-0 print:p-0">
                  <span className="font-medium text-sm">{p.name}</span>
                  {p.description && <p className="text-xs text-[var(--muted-foreground)]">{p.description}</p>}
                  {p.technologiesUsed?.length > 0 && <p className="text-[10px] text-[var(--muted-foreground)]">{p.technologiesUsed.join(" · ")}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-6 border-t border-[var(--border)]/80 pt-4 text-center text-xs text-[var(--muted-foreground)] print:pt-4">CV créé depuis mon profil CVthèque</p>
      </div>
    </div>
  );
}

export default function CvDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const [cv, setCv] = useState<CvDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [savingSummary, setSavingSummary] = useState(false);
  const [improvingSummaryWithAi, setImprovingSummaryWithAi] = useState(false);
  const [editingExperienceId, setEditingExperienceId] = useState<string | null>(null);
  const [experienceDraft, setExperienceDraft] = useState<{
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
  const [savingExperience, setSavingExperience] = useState(false);
  const [editingEducationId, setEditingEducationId] = useState<string | null>(null);
  const [educationDraft, setEducationDraft] = useState<{
    institutionName: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description: string;
  } | null>(null);
  const [savingEducation, setSavingEducation] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [identityDraft, setIdentityDraft] = useState<{
    firstName: string;
    lastName: string;
    currentTitle: string;
    phone: string;
    location: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    yearsOfExperience: string;
  } | null>(null);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<Array<{ id: string; createdAt: string; snapshot: { sections?: object; customizations?: object | null } }>>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [changeTemplateOpen, setChangeTemplateOpen] = useState(false);
  const [templates, setTemplates] = useState<Array<{ id: string; name: string; slug?: string; layout?: string }>>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [changingTemplateId, setChangingTemplateId] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (cv?.name) document.title = `${cv.name} | Mes CV`;
    return () => { document.title = "Mes CV | CVthèque"; };
  }, [cv?.name]);

  useEffect(() => {
    const slug = cv?.template?.slug;
    const font = slug ? getTemplateFont(slug) : null;
    if (!font?.href) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = font.href;
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, [cv?.template?.slug]);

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
      .then(setCv)
      .catch(() => setError("Impossible de charger ce CV."))
      .finally(() => setLoading(false));
  }, [id]);

  async function saveCvName(newName: string) {
    if (!id || !cv || !newName.trim()) return;
    const trimmed = newName.trim();
    if (trimmed === cv.name) { setEditingName(false); return; }
    try {
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => prev ? { ...prev, name: updated.name } : null);
      setEditNameValue("");
      setEditingName(false);
    } catch {
      setEditingName(false);
      setEditNameValue(cv.name);
    }
  }

  function startEditSummary() {
    const current = (cv?.sections?.summary?.professionalSummary ?? cv?.sections?.summary?.bio ?? "").trim() || "";
    setSummaryDraft(current);
    setEditingSummary(true);
  }

  async function saveSummary() {
    if (!id || !cv) return;
    if (savingSummary) return;
    setSavingSummary(true);
    try {
      const newSections = {
        ...cv.sections,
        summary: {
          ...cv.sections.summary,
          professionalSummary: summaryDraft.trim() || null,
          bio: cv.sections.summary.bio,
        },
      };
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: newSections }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => prev ? { ...prev, sections: updated.sections } : null);
      setEditingSummary(false);
      toast.success("Résumé enregistré");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
      setSavingSummary(false);
    } finally {
      setSavingSummary(false);
    }
  }

  function cancelEditSummary() {
    setEditingSummary(false);
    setSummaryDraft("");
  }

  function buildCvContextText(sections: CvSections): string {
    const parts: string[] = [];
    const { identity, experiences, education, skills, summary } = sections;
    parts.push([identity.firstName, identity.lastName, identity.currentTitle].filter(Boolean).join(" "));
    if (summary.professionalSummary || summary.bio) parts.push(String(summary.professionalSummary || summary.bio).slice(0, 500));
    experiences.forEach((e) => parts.push(`${e.position} chez ${e.companyName}: ${(e.description || "").slice(0, 300)}`));
    education.forEach((e) => parts.push(`${e.institutionName} — ${e.degree || ""} ${e.fieldOfStudy || ""}: ${(e.description || "").slice(0, 200)}`));
    if (skills.length) parts.push(skills.map((s) => s.skill?.name ?? "").filter(Boolean).join(", "));
    return parts.join("\n\n").slice(0, 8000);
  }

  async function improveSummaryWithAi() {
    if (!cv?.sections) return;
    if (improvingSummaryWithAi) return;
    setImprovingSummaryWithAi(true);
    try {
      const text = buildCvContextText(cv.sections);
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
        setSummaryDraft(data.summary);
        setEditingSummary(true);
        toast.success("Résumé suggéré par l'IA. Modifiez si besoin puis enregistrez.");
      } else {
        toast.error("Aucun résumé généré.");
      }
    } catch {
      toast.error("Erreur lors de la génération.");
    } finally {
      setImprovingSummaryWithAi(false);
    }
  }

  function startEditExperience(exp: CvSections["experiences"][number]) {
    setExperienceDraft({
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
    setEditingExperienceId(exp.id);
  }

  async function saveExperience() {
    if (!id || !cv || !experienceDraft || !editingExperienceId) return;
    if (savingExperience) return;
    const experiences = cv.sections.experiences ?? [];
    setSavingExperience(true);
    try {
      const achievements = experienceDraft.achievements.split(/\n/).map((s) => s.trim()).filter(Boolean);
      const technologiesUsed = experienceDraft.technologiesUsed.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
      const newExperiences = experiences.map((exp) =>
        exp.id === editingExperienceId
          ? {
              ...exp,
              position: experienceDraft.position.trim() || exp.position,
              companyName: experienceDraft.companyName.trim() || exp.companyName,
              location: experienceDraft.location.trim() || null,
              startDate: experienceDraft.startDate ? `${experienceDraft.startDate}-01` : exp.startDate,
              endDate: experienceDraft.isCurrent ? null : (experienceDraft.endDate ? `${experienceDraft.endDate}-01` : exp.endDate),
              isCurrent: experienceDraft.isCurrent,
              description: experienceDraft.description.trim() || null,
              achievements,
              technologiesUsed,
            }
          : exp
      );
      const newSections = { ...cv.sections, experiences: newExperiences };
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: newSections }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => (prev ? { ...prev, sections: updated.sections } : null));
      setEditingExperienceId(null);
      setExperienceDraft(null);
      toast.success("Expérience enregistrée");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSavingExperience(false);
    }
  }

  function cancelEditExperience() {
    setEditingExperienceId(null);
    setExperienceDraft(null);
  }

  function startEditEducation(edu: CvSections["education"][number]) {
    setEducationDraft({
      institutionName: edu.institutionName,
      degree: edu.degree ?? "",
      fieldOfStudy: edu.fieldOfStudy ?? "",
      startDate: edu.startDate?.slice(0, 7) ?? "",
      endDate: edu.endDate?.slice(0, 7) ?? "",
      isCurrent: edu.isCurrent,
      description: edu.description ?? "",
    });
    setEditingEducationId(edu.id);
  }

  async function saveEducation() {
    if (!id || !cv || !educationDraft || !editingEducationId) return;
    if (savingEducation) return;
    const educationList = cv.sections.education ?? [];
    setSavingEducation(true);
    try {
      const newEducation = educationList.map((edu) =>
        edu.id === editingEducationId
          ? {
              ...edu,
              institutionName: educationDraft.institutionName.trim() || edu.institutionName,
              degree: educationDraft.degree.trim() || null,
              fieldOfStudy: educationDraft.fieldOfStudy.trim() || null,
              startDate: educationDraft.startDate ? `${educationDraft.startDate}-01` : edu.startDate,
              endDate: educationDraft.isCurrent ? null : (educationDraft.endDate ? `${educationDraft.endDate}-01` : edu.endDate),
              isCurrent: educationDraft.isCurrent,
              description: educationDraft.description.trim() || null,
            }
          : edu
      );
      const newSections = { ...cv.sections, education: newEducation };
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: newSections }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => (prev ? { ...prev, sections: updated.sections } : null));
      setEditingEducationId(null);
      setEducationDraft(null);
      toast.success("Formation enregistrée");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSavingEducation(false);
    }
  }

  function cancelEditEducation() {
    setEditingEducationId(null);
    setEducationDraft(null);
  }

  function startEditIdentity() {
    if (!cv) return;
    const id = cv.sections.identity;
    setIdentityDraft({
      firstName: id.firstName ?? "",
      lastName: id.lastName ?? "",
      currentTitle: id.currentTitle ?? "",
      phone: id.phone ?? "",
      location: id.location ?? "",
      linkedinUrl: id.linkedinUrl ?? "",
      githubUrl: id.githubUrl ?? "",
      portfolioUrl: id.portfolioUrl ?? "",
      yearsOfExperience: id.yearsOfExperience != null ? String(id.yearsOfExperience) : "",
    });
    setEditingIdentity(true);
  }

  async function saveIdentity() {
    if (!id || !cv || !identityDraft) return;
    if (savingIdentity) return;
    setSavingIdentity(true);
    try {
      const years = identityDraft.yearsOfExperience.trim() === "" ? null : parseInt(identityDraft.yearsOfExperience, 10);
      const validYears = years !== null && !Number.isNaN(years) ? years : null;
      const newIdentity = {
        ...cv.sections.identity,
        firstName: identityDraft.firstName.trim() || cv.sections.identity.firstName,
        lastName: identityDraft.lastName.trim() || cv.sections.identity.lastName,
        currentTitle: identityDraft.currentTitle.trim() || null,
        phone: identityDraft.phone.trim() || null,
        location: identityDraft.location.trim() || null,
        linkedinUrl: identityDraft.linkedinUrl.trim() || null,
        githubUrl: identityDraft.githubUrl.trim() || null,
        portfolioUrl: identityDraft.portfolioUrl.trim() || null,
        yearsOfExperience: validYears,
      };
      const newSections = { ...cv.sections, identity: newIdentity };
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: newSections }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => (prev ? { ...prev, sections: updated.sections } : null));
      setEditingIdentity(false);
      setIdentityDraft(null);
      toast.success("Identité enregistrée");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSavingIdentity(false);
    }
  }

  function cancelEditIdentity() {
    setEditingIdentity(false);
    setIdentityDraft(null);
  }

  useEffect(() => {
    if (versionsOpen && id) {
      setLoadingVersions(true);
      fetch(`/api/candidates/cvs/${id}/versions`)
        .then((r) => (r.ok ? r.json() : Promise.resolve([])))
        .then((data) => setVersions(Array.isArray(data) ? data : []))
        .catch(() => setVersions([]))
        .finally(() => setLoadingVersions(false));
    } else {
      setVersions([]);
    }
  }, [versionsOpen, id]);

  useEffect(() => {
    if (changeTemplateOpen) {
      setLoadingTemplates(true);
      fetch("/api/candidates/cv-templates")
        .then((r) => r.ok ? r.json() : [])
        .then(setTemplates)
        .finally(() => setLoadingTemplates(false));
    }
  }, [changeTemplateOpen]);

  async function changeTemplate(newTemplateId: string) {
    if (!id || !cv || newTemplateId === cv.templateId) return;
    if (changingTemplateId !== null) return;
    setChangingTemplateId(newTemplateId);
    try {
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: newTemplateId }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv(updated);
      setChangeTemplateOpen(false);
      toast.success("Modèle mis à jour");
    } catch {
      toast.error("Impossible de changer le modèle");
    } finally {
      setChangingTemplateId(null);
    }
  }

  async function duplicateCv() {
    if (!id || !cv) return;
    if (duplicating) return;
    setDuplicating(true);
    try {
      const r = await fetch("/api/candidates/cvs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: cv.templateId,
          sourceCvId: id,
          name: `${cv.name} (copie)`,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        toast.error(data.error || "Impossible de dupliquer le CV.");
        return;
      }
      toast.success("CV dupliqué");
      router.push(`/dashboard/cvs/${data.id}`);
    } catch {
      toast.error("Impossible de dupliquer le CV.");
    } finally {
      setDuplicating(false);
    }
  }

  async function restoreVersion(version: { id: string; snapshot: { sections?: object; customizations?: object | null } }) {
    if (!id || !cv || !version.snapshot?.sections) return;
    if (restoringVersionId !== null) return;
    if (!confirm("Restaurer cette version ? Le contenu actuel sera remplacé.")) return;
    setRestoringVersionId(version.id);
    try {
      const r = await fetch(`/api/candidates/cvs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: version.snapshot.sections,
          customizations: version.snapshot.customizations ?? null,
        }),
      });
      if (!r.ok) throw new Error("Erreur");
      const updated = await r.json();
      setCv((prev) => (prev ? { ...prev, sections: updated.sections, customizations: updated.customizations } : null));
      setVersionsOpen(false);
      toast.success("Version restaurée");
    } catch {
      toast.error("Impossible de restaurer cette version");
      setRestoringVersionId(null);
    } finally {
      setRestoringVersionId(null);
    }
  }

  function handlePrint() {
    if (!cv) return;
    const prevTitle = document.title;
    const pdfName = String(cv.name.replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "mon-cv");
    document.title = `CV_${pdfName}.pdf`;
    window.print();
    const restore = () => { document.title = prevTitle; window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore);
    setTimeout(restore, 2000);
  }

  async function handleDownloadPdf() {
    if (!id || !cv) return;
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const r = await fetch(`/api/candidates/cvs/${id}/pdf`, { credentials: "include" });
      if (!r.ok) throw new Error("Erreur");
      const blob = await r.blob();
      const disp = r.headers.get("Content-Disposition");
      const filename = disp?.match(/filename="?([^";]+)"?/)?.[1]?.trim() || `CV_${String(cv.name).replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "mon-cv"}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF téléchargé");
    } catch {
      toast.error("Erreur lors du téléchargement du PDF");
    } finally {
      setDownloadingPdf(false);
    }
  }

  const handlePrintStable = useCallback(handlePrint, [cv]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        if (cv) { e.preventDefault(); handlePrintStable(); }
      }
      if (e.key === "e" || e.key === "E") {
        const target = e.target as HTMLElement;
        const isInput = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
        if (!isInput && cv?.id && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          router.push(`/dashboard/cvs/${cv.id}/edit`);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [cv, handlePrintStable, router]);

  if (loading || !id) {
    return (
      <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--muted)]/15 to-[var(--content-bg)] p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="h-5 w-32 animate-pulse rounded bg-[var(--muted)]" />
          <div className="h-9 w-24 animate-pulse rounded-full bg-[var(--muted)]" />
        </div>
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-lg">
          <div className="h-1.5 w-full bg-[var(--muted)]" />
          <CardContent className="p-0">
            <div className="border-b border-[var(--border)] p-6">
              <div className="h-8 w-48 animate-pulse rounded bg-[var(--muted)]" />
              <div className="mt-2 h-5 w-36 animate-pulse rounded bg-[var(--muted)]/70" />
              <div className="mt-4 flex gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-4 w-24 animate-pulse rounded bg-[var(--muted)]/50" />
                ))}
              </div>
            </div>
            <div className="space-y-6 p-6">
              <div className="h-4 w-24 animate-pulse rounded bg-[var(--muted)]" />
              <div className="h-16 w-full animate-pulse rounded-lg bg-[var(--muted)]/40" />
              <div className="h-4 w-28 animate-pulse rounded bg-[var(--muted)]" />
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 animate-pulse rounded-xl bg-[var(--muted)]/30" />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-sm text-[var(--muted-foreground)]" role="status" aria-live="polite">Chargement du CV…</p>
      </div>
    );
  }

  if (error || !cv) {
    return (
      <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--muted)]/15 to-[var(--content-bg)] p-4 sm:p-6">
        <Card className="mx-auto max-w-md overflow-hidden rounded-2xl border-[var(--border)] bg-[var(--card)] shadow-lg">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--destructive)]/10 text-[var(--destructive)]">
              <FileText className="h-7 w-7" strokeWidth={1.5} aria-hidden />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">CV introuvable</h2>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]" role="alert">
              {error ?? "Ce CV n'existe pas ou vous n'avez pas les droits pour y accéder."}
            </p>
            <BackLink href="/dashboard/cvs" label="Retour à Mes CV" className="mt-6 inline-block" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { identity, summary, experiences, education, skills, certifications, projects } = cv.sections;
  const languages = cv.sections.languages ?? [];
  const fullName = [identity.firstName, identity.lastName].filter(Boolean).join(" ") || "Candidat";
  const contactLines: string[] = [];
  if (identity.phone) contactLines.push(identity.phone);
  if (identity.location) contactLines.push(identity.location);
  if (identity.linkedinUrl) contactLines.push(identity.linkedinUrl);
  if (identity.githubUrl) contactLines.push(identity.githubUrl);
  if (identity.portfolioUrl) contactLines.push(identity.portfolioUrl);
  const theme = getTemplateTheme(cv.template.slug);
  const templateFont = getTemplateFont(cv.template.slug);

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--muted)]/15 to-[var(--content-bg)] p-4 sm:p-6">
      <div className="mb-4 print:hidden">
        <BackLink href="/dashboard/cvs" label="Mes CV" />
        <span className="ml-3 text-sm text-[var(--muted-foreground)] truncate max-w-[180px] align-middle" title={cv.name}>{cv.name}</span>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {editingName ? (
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 shadow-sm ring-2 ring-[var(--primary)]/20 focus-within:ring-[var(--primary)]/40">
              <input
                type="text"
                value={editNameValue}
                onChange={(e) => setEditNameValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") saveCvName(editNameValue); if (e.key === "Escape") { setEditingName(false); setEditNameValue(cv.name); } }}
                onBlur={() => saveCvName(editNameValue)}
                className="min-w-[140px] max-w-[220px] bg-transparent text-sm outline-none placeholder:text-[var(--muted-foreground)]"
                placeholder="Nom du CV"
                autoFocus
                aria-label="Nom du CV"
              />
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-lg" onClick={() => saveCvName(editNameValue)} aria-label="Enregistrer">
                <CheckIcon className="h-4 w-4 text-[var(--primary)]" />
              </Button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setEditNameValue(cv.name); setEditingName(true); }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                title="Renommer le CV"
              >
                <span className="max-w-[200px] truncate">{cv.name}</span>
                <PencilIcon className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
              </button>
              <span className="hidden text-[var(--muted-foreground)] sm:inline">·</span>
            </>
          )}
          <span className="text-sm text-[var(--muted-foreground)]">Modèle {cv.template.name}</span>
          <Button variant="ghost" size="sm" className="h-8 rounded-full text-xs text-[var(--muted-foreground)]" onClick={() => setChangeTemplateOpen(true)} aria-label="Changer de modèle">
            Changer de modèle
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="default" className="gap-2 rounded-full" asChild>
            <Link href={`/dashboard/cvs/${id}/edit`} aria-label="Ouvrir l'éditeur de CV">
              <PencilIcon className="h-4 w-4" />
              Éditer
            </Link>
          </Button>
          <Button
            variant="outline"
            size="default"
            className="gap-2 rounded-full"
            onClick={duplicateCv}
            disabled={duplicating}
            aria-label="Dupliquer ce CV"
            aria-busy={duplicating}
          >
            <Copy className="h-4 w-4" />
            {duplicating ? "Duplication…" : "Dupliquer ce CV"}
          </Button>
          <Button variant="outline" size="default" className="gap-2 rounded-full" onClick={() => setVersionsOpen(true)} aria-label="Historique des versions">
            <History className="h-4 w-4" />
            Historique
          </Button>
          <Button
            variant="outline"
            size="default"
            className="gap-2 rounded-full"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            aria-label="Télécharger en PDF"
            aria-busy={downloadingPdf}
          >
            <FileDown className="h-4 w-4" />
            {downloadingPdf ? "Génération…" : "Télécharger en PDF"}
          </Button>
          <Button
            onClick={handlePrint}
            className="gap-2 rounded-full shadow-sm transition-transform active:scale-[0.98]"
            size="default"
            aria-label="Imprimer ou enregistrer en PDF"
          >
            <Printer className="h-4 w-4" />
            Imprimer / PDF
          </Button>
        </div>
      </div>
      <p className="mb-4 text-xs text-[var(--muted-foreground)] print:hidden">
        Télécharger en PDF (génération serveur) ou Imprimer / enregistrer sous « CV_{String(cv.name.replace(/[^\p{L}\p{N}\s_-]/gu, "").trim() || "mon-cv")}.pdf ». Raccourci : Ctrl+P (Cmd+P sur Mac). Touche E pour ouvrir l’éditeur ; pour ajouter une expérience ou une formation, utilisez l’éditeur puis les onglets Expériences ou Formation.
      </p>

      <Card
        className="card-lift overflow-hidden rounded-2xl border-[var(--border)] bg-[var(--card)] shadow-lg print:border print:shadow-none"
        id="cv-print-area"
        style={templateFont ? { fontFamily: templateFont.fontFamily } : undefined}
      >
        <CardContent className="p-0">
          {cv.template.layout === "two_columns" ? (
            <TwoColumnLayout
              identity={identity}
              summary={summary}
              experiences={experiences}
              education={education}
              skills={skills}
              certifications={certifications}
              projects={projects}
              languages={languages}
              contactLines={contactLines}
              fullName={fullName}
              theme={theme}
              editingSummary={editingSummary}
              summaryDraft={summaryDraft}
              savingSummary={savingSummary}
              onSummaryDraftChange={setSummaryDraft}
              onSaveSummary={saveSummary}
              onCancelEditSummary={cancelEditSummary}
              onStartEditSummary={startEditSummary}
              onImproveSummaryWithAi={improveSummaryWithAi}
              improvingSummaryWithAi={improvingSummaryWithAi}
              editingExperienceId={editingExperienceId}
              experienceDraft={experienceDraft}
              onExperienceDraftChange={setExperienceDraft}
              onSaveExperience={saveExperience}
              onCancelEditExperience={cancelEditExperience}
              onStartEditExperience={startEditExperience}
              savingExperience={savingExperience}
              editingEducationId={editingEducationId}
              educationDraft={educationDraft}
              onEducationDraftChange={setEducationDraft}
              onSaveEducation={saveEducation}
              onCancelEditEducation={cancelEditEducation}
              onStartEditEducation={startEditEducation}
              savingEducation={savingEducation}
              editingIdentity={editingIdentity}
              identityDraft={identityDraft}
              onIdentityDraftChange={setIdentityDraft}
              onSaveIdentity={saveIdentity}
              onCancelEditIdentity={cancelEditIdentity}
              onStartEditIdentity={startEditIdentity}
              savingIdentity={savingIdentity}
              editorHref={id ? `/dashboard/cvs/${id}/edit` : undefined}
            />
          ) : (
          <div
            className="p-6 sm:p-8 print:bg-white print:p-6"
            style={{
              ...(theme.paper && { background: theme.paper }),
              ...(theme.ink && { color: theme.ink }),
            }}
          >
            <div className="h-1.5 w-full print:h-0.5" style={{ background: theme.accent }} aria-hidden />
            <header
              className="border-b pb-5 pt-4"
              style={{ borderColor: theme.rule ?? "var(--border)" }}
            >
              {editingIdentity && identityDraft ? (
                <div className="space-y-3 print:hidden">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Prénom</label>
                      <Input className="mt-0.5 h-9 text-sm" value={identityDraft.firstName} onChange={(e) => setIdentityDraft({ ...identityDraft, firstName: e.target.value })} placeholder="Prénom" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Nom</label>
                      <Input className="mt-0.5 h-9 text-sm" value={identityDraft.lastName} onChange={(e) => setIdentityDraft({ ...identityDraft, lastName: e.target.value })} placeholder="Nom" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Titre</label>
                    <Input className="mt-0.5 h-9 text-sm" value={identityDraft.currentTitle} onChange={(e) => setIdentityDraft({ ...identityDraft, currentTitle: e.target.value })} placeholder="Ex. Développeur full-stack" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Années d&apos;expérience</label>
                    <Input type="number" min={0} className="mt-0.5 h-9 text-sm" value={identityDraft.yearsOfExperience} onChange={(e) => setIdentityDraft({ ...identityDraft, yearsOfExperience: e.target.value })} placeholder="Optionnel" />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Téléphone</label>
                      <Input className="mt-0.5 h-9 text-sm" value={identityDraft.phone} onChange={(e) => setIdentityDraft({ ...identityDraft, phone: e.target.value })} placeholder="+33 6 12 34 56 78" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--muted-foreground)]">Lieu</label>
                      <Input className="mt-0.5 h-9 text-sm" value={identityDraft.location} onChange={(e) => setIdentityDraft({ ...identityDraft, location: e.target.value })} placeholder="Ville, pays" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">LinkedIn</label>
                    <Input className="mt-0.5 h-9 text-sm" value={identityDraft.linkedinUrl} onChange={(e) => setIdentityDraft({ ...identityDraft, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">GitHub</label>
                    <Input className="mt-0.5 h-9 text-sm" value={identityDraft.githubUrl} onChange={(e) => setIdentityDraft({ ...identityDraft, githubUrl: e.target.value })} placeholder="https://github.com/..." />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--muted-foreground)]">Portfolio</label>
                    <Input className="mt-0.5 h-9 text-sm" value={identityDraft.portfolioUrl} onChange={(e) => setIdentityDraft({ ...identityDraft, portfolioUrl: e.target.value })} placeholder="https://..." />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" onClick={saveIdentity} disabled={savingIdentity} className="rounded-full gap-1.5" aria-busy={savingIdentity}>
                      {savingIdentity ? "Enregistrement…" : "Enregistrer"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={cancelEditIdentity} disabled={savingIdentity} className="rounded-full">
                      Annuler
                    </Button>
                  </div>
                </div>
              ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{fullName}</h2>
                  {identity.currentTitle && <p className="mt-1 text-lg text-[var(--muted-foreground)]">{identity.currentTitle}</p>}
                  {identity.yearsOfExperience != null && (
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {identity.yearsOfExperience} an{identity.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
                    </p>
                  )}
                  {contactLines.length > 0 && (
                    <>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
                        {identity.phone && (
                          <a href={`tel:${identity.phone}`} className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Phone className="h-4 w-4 shrink-0" aria-hidden />
                            <span>{identity.phone}</span>
                          </a>
                        )}
                        {identity.location && (
                          <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                            <span>{identity.location}</span>
                          </span>
                        )}
                        {identity.linkedinUrl && (
                          <a href={identity.linkedinUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Linkedin className="h-4 w-4 shrink-0" aria-hidden />
                            <span>LinkedIn</span>
                          </a>
                        )}
                        {identity.githubUrl && (
                          <a href={identity.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Github className="h-4 w-4 shrink-0" aria-hidden />
                            <span>GitHub</span>
                          </a>
                        )}
                        {identity.portfolioUrl && (
                          <a href={identity.portfolioUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                            <Globe className="h-4 w-4 shrink-0" aria-hidden />
                            <span>Portfolio</span>
                          </a>
                        )}
                      </div>
                      <p className="mt-2 hidden text-sm text-[var(--muted-foreground)] print:block">{contactLines.join(" · ")}</p>
                    </>
                  )}
                  <Button variant="ghost" size="sm" className="mt-3 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={startEditIdentity} aria-label="Modifier l'identité">
                    <PencilIcon className="h-3.5 w-3.5" />
                    Modifier l&apos;identité
                  </Button>
                </div>
                {identity.profilePhotoUrl && (
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)] print:h-20 print:w-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={identity.profilePhotoUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                )}
              </div>
              )}
            </header>

            {(summary.professionalSummary || summary.bio || editingSummary) && (
              <section className="mt-6">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Résumé</h3>
                {editingSummary ? (
                  <div className="mt-3 space-y-3 print:hidden">
                    <textarea
                      value={summaryDraft ?? ""}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      className="min-h-[120px] w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm leading-relaxed outline-none transition-colors placeholder:text-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--primary)]/30"
                      placeholder="Résumé professionnel…"
                      aria-label="Résumé professionnel"
                      disabled={savingSummary}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={saveSummary} disabled={savingSummary} className="rounded-full gap-1.5" aria-busy={savingSummary}>
                        {savingSummary ? "Enregistrement…" : "Enregistrer"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={cancelEditSummary} disabled={savingSummary} className="rounded-full">
                        Annuler
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
                      {summary.professionalSummary?.trim() || summary.bio?.trim() || ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                      <Button variant="ghost" size="sm" className="-ml-1 gap-1.5 rounded-full text-xs" onClick={startEditSummary} aria-label="Modifier le résumé">
                        <PencilIcon className="h-3.5 w-3.5" />
                        Modifier le résumé
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1.5 rounded-full text-xs" onClick={improveSummaryWithAi} disabled={improvingSummaryWithAi} aria-label="Améliorer le résumé avec l'IA">
                        <Sparkles className="h-3.5 w-3.5" />
                        {improvingSummaryWithAi ? "Génération…" : "Améliorer avec l'IA"}
                      </Button>
                    </div>
                  </>
                )}
              </section>
            )}

            {!(summary.professionalSummary || summary.bio) && !editingSummary && (
              <section className="mt-6 print:hidden">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Résumé</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-full text-xs" onClick={startEditSummary} aria-label="Ajouter un résumé">
                    <PencilIcon className="h-3.5 w-3.5" />
                    Ajouter un résumé
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-full text-xs" onClick={improveSummaryWithAi} disabled={improvingSummaryWithAi} aria-label="Améliorer le résumé avec l'IA">
                    <Sparkles className="h-3.5 w-3.5" />
                    {improvingSummaryWithAi ? "Génération…" : "Améliorer avec l'IA"}
                  </Button>
                </div>
              </section>
            )}

            {experiences.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Expériences</h3>
                <ul className="mt-3 space-y-4">
                  {experiences.map((exp) => (
                    <li key={exp.id} className="rounded-xl border border-[var(--border)]/50 bg-[var(--background)]/60 p-4 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
                      {editingExperienceId === exp.id && experienceDraft ? (
                        <div className="space-y-3 print:hidden">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Poste</label>
                              <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.position} onChange={(e) => setExperienceDraft({ ...experienceDraft, position: e.target.value })} placeholder="Ex. Développeur" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Entreprise</label>
                              <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.companyName} onChange={(e) => setExperienceDraft({ ...experienceDraft, companyName: e.target.value })} placeholder="Nom de l'entreprise" />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Lieu</label>
                            <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.location} onChange={(e) => setExperienceDraft({ ...experienceDraft, location: e.target.value })} placeholder="Ville, pays" />
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                              <Input type="month" className="mt-0.5 h-9 text-sm" value={experienceDraft.startDate} onChange={(e) => setExperienceDraft({ ...experienceDraft, startDate: e.target.value })} />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                              <Input type="month" className="mt-0.5 h-9 text-sm" value={experienceDraft.endDate} onChange={(e) => setExperienceDraft({ ...experienceDraft, endDate: e.target.value })} disabled={experienceDraft.isCurrent} />
                            </div>
                            <label className="mt-4 flex items-center gap-2 text-sm">
                              <input type="checkbox" checked={experienceDraft.isCurrent} onChange={(e) => setExperienceDraft({ ...experienceDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                              En poste actuellement
                            </label>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                            <textarea className="mt-0.5 min-h-[80px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={experienceDraft.description} onChange={(e) => setExperienceDraft({ ...experienceDraft, description: e.target.value })} placeholder="Résumé du poste…" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Réalisations (une par ligne)</label>
                            <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={experienceDraft.achievements} onChange={(e) => setExperienceDraft({ ...experienceDraft, achievements: e.target.value })} placeholder="Réalisation 1&#10;Réalisation 2" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Technologies (séparées par des virgules)</label>
                            <Input className="mt-0.5 h-9 text-sm" value={experienceDraft.technologiesUsed} onChange={(e) => setExperienceDraft({ ...experienceDraft, technologiesUsed: e.target.value })} placeholder="React, Node.js, TypeScript" />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={saveExperience} disabled={savingExperience} className="rounded-full gap-1.5" aria-busy={savingExperience}>
                              {savingExperience ? "Enregistrement…" : "Enregistrer"}
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancelEditExperience} disabled={savingExperience} className="rounded-full">
                              Annuler
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-semibold text-[var(--foreground)]">{exp.position}</span>
                            <span className="text-sm text-[var(--muted-foreground)]">
                              {formatDate(exp.startDate)}
                              {exp.isCurrent ? " – En poste" : exp.endDate ? ` – ${formatDate(exp.endDate)}` : ""}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[var(--muted-foreground)]">{exp.companyName}</p>
                          {exp.location && <p className="text-xs text-[var(--muted-foreground)]">{exp.location}</p>}
                          {(exp.description || exp.achievements?.length) && (
                            <div className="mt-2 text-sm">
                              {exp.description && <p className="whitespace-pre-wrap">{exp.description}</p>}
                              {exp.achievements?.length > 0 && (
                                <ul className="mt-1 list-inside list-disc space-y-0.5">
                                  {exp.achievements.map((a, i) => (
                                    <li key={i}>{a}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          {exp.technologiesUsed?.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {exp.technologiesUsed.map((tech) => (
                                <span key={tech} className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-xs font-medium text-[var(--secondary-foreground)] print:rounded-none print:bg-transparent print:px-0">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                          <Button variant="ghost" size="sm" className="mt-2 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={() => startEditExperience(exp)} aria-label="Modifier cette expérience">
                            <PencilIcon className="h-3.5 w-3.5" />
                            Modifier
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {experiences.length === 0 && id && (
              <section className="mt-7 print:hidden">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Expériences</h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucune expérience renseignée.</p>
                <Button asChild variant="outline" size="sm" className="mt-2 gap-1.5 rounded-full text-xs">
                  <Link href={`/dashboard/cvs/${id}/edit`}>Ouvrir l&apos;éditeur pour ajouter</Link>
                </Button>
              </section>
            )}

            {education.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 border-[var(--primary)] pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Formation</h3>
                <ul className="mt-3 space-y-3">
                  {education.map((edu) => (
                    <li key={edu.id} className="rounded-xl border border-[var(--border)]/50 bg-[var(--background)]/60 p-3 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
                      {editingEducationId === edu.id && educationDraft ? (
                        <div className="space-y-3 print:hidden">
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Établissement</label>
                            <Input className="mt-0.5 h-9 text-sm" value={educationDraft.institutionName} onChange={(e) => setEducationDraft({ ...educationDraft, institutionName: e.target.value })} placeholder="Nom de l'établissement" />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Diplôme</label>
                              <Input className="mt-0.5 h-9 text-sm" value={educationDraft.degree} onChange={(e) => setEducationDraft({ ...educationDraft, degree: e.target.value })} placeholder="Ex. Master, Licence" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Domaine</label>
                              <Input className="mt-0.5 h-9 text-sm" value={educationDraft.fieldOfStudy} onChange={(e) => setEducationDraft({ ...educationDraft, fieldOfStudy: e.target.value })} placeholder="Ex. Informatique" />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Début</label>
                              <Input type="month" className="mt-0.5 h-9 text-sm" value={educationDraft.startDate} onChange={(e) => setEducationDraft({ ...educationDraft, startDate: e.target.value })} />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-[var(--muted-foreground)]">Fin</label>
                              <Input type="month" className="mt-0.5 h-9 text-sm" value={educationDraft.endDate} onChange={(e) => setEducationDraft({ ...educationDraft, endDate: e.target.value })} disabled={educationDraft.isCurrent} />
                            </div>
                            <label className="mt-4 flex items-center gap-2 text-sm">
                              <input type="checkbox" checked={educationDraft.isCurrent} onChange={(e) => setEducationDraft({ ...educationDraft, isCurrent: e.target.checked })} className="rounded border-[var(--border)]" />
                              En cours
                            </label>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-[var(--muted-foreground)]">Description</label>
                            <textarea className="mt-0.5 min-h-[60px] w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm" value={educationDraft.description} onChange={(e) => setEducationDraft({ ...educationDraft, description: e.target.value })} placeholder="Optionnel" />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={saveEducation} disabled={savingEducation} className="rounded-full gap-1.5" aria-busy={savingEducation}>
                              {savingEducation ? "Enregistrement…" : "Enregistrer"}
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancelEditEducation} disabled={savingEducation} className="rounded-full">
                              Annuler
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-semibold text-[var(--foreground)]">{edu.institutionName}</span>
                            <span className="text-sm text-[var(--muted-foreground)]">
                              {edu.startDate && formatDate(edu.startDate)}
                              {edu.endDate && ` – ${formatDate(edu.endDate)}`}
                            </span>
                          </div>
                          {(edu.degree || edu.fieldOfStudy) && (
                            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                              {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                            </p>
                          )}
                          <Button variant="ghost" size="sm" className="mt-2 -ml-1 gap-1.5 rounded-full text-xs print:hidden" onClick={() => startEditEducation(edu)} aria-label="Modifier cette formation">
                            <PencilIcon className="h-3.5 w-3.5" />
                            Modifier
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {education.length === 0 && id && (
              <section className="mt-7 print:hidden">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Formation</h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucune formation renseignée.</p>
                <Button asChild variant="outline" size="sm" className="mt-2 gap-1.5 rounded-full text-xs">
                  <Link href={`/dashboard/cvs/${id}/edit`}>Ouvrir l&apos;éditeur pour ajouter</Link>
                </Button>
              </section>
            )}

            {skills.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Compétences</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span key={s.skill?.name ?? ""} className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-medium text-[var(--secondary-foreground)] print:rounded-none print:bg-transparent print:px-0 print:py-0">
                      {s.skill?.name ?? ""}
                      {s.yearsOfExperience != null && s.yearsOfExperience !== "" && (
                        <span className="text-[var(--muted-foreground)]"> ({s.yearsOfExperience} an{Number(s.yearsOfExperience) > 1 ? "s" : ""})</span>
                      )}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {certifications.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Certifications</h3>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {certifications.map((c) => (
                    <li key={c.id} className="list-inside list-disc pl-1">
                      {c.name}
                      {c.issuingOrganization && <span className="text-[var(--muted-foreground)]"> ({c.issuingOrganization})</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {projects.length > 0 && (
              <section className="mt-7">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Projets</h3>
                <ul className="mt-3 space-y-2">
                  {projects.map((p) => (
                    <li key={p.id} className="rounded-xl border border-[var(--border)]/60 bg-[var(--background)]/50 p-3 print:border-0 print:bg-transparent print:p-0 print:rounded-none">
                      <span className="font-medium text-[var(--foreground)]">{p.name}</span>
                      {p.description && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{p.description}</p>}
                      {p.technologiesUsed?.length > 0 && (
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">{p.technologiesUsed.join(" · ")}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(languages.length > 0) && (
              <section className="mt-7">
                <h3 className="border-l-4 pl-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]" style={{ borderLeftColor: theme.accent }}>Langues</h3>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  {languages.map((l: { lang: string; level: string }, i: number) => (
                    <span key={i}><span className="font-medium text-[var(--foreground)]">{l.lang}</span>{l.level ? ` — ${l.level}` : ""}</span>
                  ))}
                </div>
              </section>
            )}

            <p className="mt-8 border-t pt-5 text-center text-xs text-[var(--muted-foreground)] print:mt-6 print:bg-transparent print:pt-4" style={{ borderColor: theme.rule ?? "var(--border)" }}>CV créé depuis mon profil CVthèque</p>
          </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={versionsOpen} onOpenChange={setVersionsOpen} title="Historique des versions" description="30 dernières versions. Liste des enregistrements précédents de ce CV.">
        {loadingVersions ? (
          <p className="text-sm text-[var(--muted-foreground)]" role="status">Chargement…</p>
        ) : versions.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">Aucune version enregistrée. Les versions sont créées à chaque modification du contenu.</p>
        ) : (
          <>
            <p className="mb-3 text-xs text-[var(--muted-foreground)]">Affichage des 30 dernières versions.</p>
            <ul className="space-y-2">
            {versions.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 px-4 py-3">
                <span className="text-sm text-[var(--foreground)]">
                  {new Date(v.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
                <Button
                  size="sm"
                  variant="default"
                  className="rounded-full"
                  onClick={() => restoreVersion(v)}
                  disabled={!!restoringVersionId}
                  aria-busy={restoringVersionId === v.id}
                >
                  {restoringVersionId === v.id ? "Restauration…" : "Restaurer"}
                </Button>
              </li>
            ))}
          </ul>
          </>
        )}
      </Dialog>

      <Dialog open={changeTemplateOpen} onOpenChange={setChangeTemplateOpen} title="Changer de modèle" description="Choisir un autre modèle de mise en page pour ce CV.">
        {loadingTemplates ? (
          <p className="text-sm text-[var(--muted-foreground)]" role="status">Chargement…</p>
        ) : (
          <ul className="space-y-1.5">
            {templates.map((t) => (
              <li key={t.id}>
                <Button
                  variant={t.id === cv?.templateId ? "secondary" : "outline"}
                  size="sm"
                  className="w-full justify-start rounded-xl"
                  onClick={() => changeTemplate(t.id)}
                  disabled={t.id === cv?.templateId || changingTemplateId !== null}
                  aria-busy={changingTemplateId === t.id}
                >
                  {changingTemplateId === t.id ? "Application…" : t.name}
                  {t.id === cv?.templateId && " (actuel)"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </div>
  );
}
