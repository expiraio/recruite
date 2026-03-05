"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { INTEREST_SUGGESTIONS, normalizeForMatch, findCanonicalInterest } from "@/lib/interests";

type Experience = { id: string; companyName: string; position: string; location: string | null; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null };
type Education = { id: string; institutionName: string; degree: string | null; startDate: string | null; endDate: string | null; isCurrent: boolean; description: string | null };
type CandidateSkill = { id: string; skill: { name: string }; proficiencyLevel: string | null; isPrimary: boolean };
type Certification = { id: string; name: string; issuingOrganization: string | null; credentialUrl: string | null; certificateFileUrl: string | null };
type CandidateLanguage = { id: string; language: { name: string }; proficiencyLevel: string | null };
type Project = { id: string; name: string; description: string | null; projectUrl: string | null; githubUrl: string | null; thumbnailUrl: string | null; imageUrls: string[]; technologiesUsed: string[] };
type CandidateReference = { id: string; name: string; role: string | null; company: string | null; email: string | null; phone: string | null; relationship: string | null; displayOrder: number };

function apiGet<T>(path: string) {
  return fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed")))) as Promise<T>;
}
function apiPost(path: string, body: unknown) {
  return fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
function apiDelete(path: string) {
  return fetch(path, { method: "DELETE" });
}

const PROFICIENCY_LABELS: Record<string, string> = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
  expert: "Expert",
};

function parseTechList(value: string): string[] {
  return (value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

function formatExperienceDuration(startDate: string, endDate: string | null, isCurrent: boolean): string {
  const start = new Date(startDate);
  const end = endDate && !isCurrent ? new Date(endDate) : new Date();
  if (end < start) return "";
  const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (months < 12) return `${months} mois`;
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  return remainder === 0 ? `${years} an${years > 1 ? "s" : ""}` : `${years} an${years > 1 ? "s" : ""} ${remainder} mois`;
}

function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

function ActionIcon({ onClick, title, children, destructive }: { onClick: () => void; title: string; children: React.ReactNode; destructive?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`rounded-md p-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-1 ${
        destructive ? "text-[var(--destructive)] hover:bg-red-100 dark:hover:bg-red-950/30" : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
      }`}
      aria-label={title}
    >
      {children}
    </button>
  );
}

const IconPencil = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
);
const IconTrash = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
);
const IconCheck = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
);
const IconGrip = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
);

export function ProfileCrudSections() {
  return (
    <div className="mt-6 space-y-6">
      <ExperiencesSection />
      <EducationSection />
      <CertificationsSection />
      <SkillsSection />
      <RecommendationsSection />
      <AccomplishmentsSection />
      <InterestsSection />
      <ReferencesSection />
    </div>
  );
}

const RELATIONSHIP_OPTIONS = [
  { value: "", label: "—" },
  { value: "former_manager", label: "Ancien manager" },
  { value: "former_colleague", label: "Ancien collègue" },
  { value: "mentor", label: "Mentor" },
  { value: "client", label: "Client" },
  { value: "teacher", label: "Enseignant / Formateur" },
  { value: "other", label: "Autre" },
];

function ReferencesSection() {
  const [list, setList] = useState<CandidateReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", role: "", company: "", email: "", phone: "", relationship: "" });
  const [editForm, setEditForm] = useState({ name: "", role: "", company: "", email: "", phone: "", relationship: "" });

  const load = () => apiGet<CandidateReference[]>("/api/candidates/references").then(setList).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openEdit(ref: CandidateReference) {
    setEditingId(ref.id);
    setEditForm({
      name: ref.name,
      role: ref.role ?? "",
      company: ref.company ?? "",
      email: ref.email ?? "",
      phone: ref.phone ?? "",
      relationship: ref.relationship ?? "",
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette référence ?")) return;
    const res = await apiDelete(`/api/candidates/references/${id}`);
    if (res.ok) { load(); toast.success("Référence supprimée"); }
    else toast.error("Impossible de supprimer");
  }

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Références professionnelles</h2>
        <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-[var(--border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50">+ Ajouter</button>
      </div>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Personnes susceptibles de recommander votre travail (ancien manager, collègue, etc.). Les recruteurs pourront les contacter avec votre accord.</p>
      {list.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/20 py-12 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">Aucune référence</p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ajoutez des contacts qui pourront témoigner de votre travail.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-4 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]">+ Ajouter une référence</button>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {list.map((r) => (
            <li key={r.id} className="group py-4 first:pt-0 last:pb-0">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal-bg)] text-sm font-semibold text-[var(--accent-teal)]" aria-hidden>
                  {r.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--foreground)]">{r.name}</p>
                  {(r.role || r.company) && (
                    <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                      {[r.role, r.company].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {r.relationship && (
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      {RELATIONSHIP_OPTIONS.find((o) => o.value === r.relationship)?.label ?? r.relationship}
                    </p>
                  )}
                  {(r.email || r.phone) && (
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {[r.email, r.phone].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <ActionIcon onClick={() => openEdit(r)} title="Modifier"><IconPencil /></ActionIcon>
                  <ActionIcon onClick={() => handleDelete(r.id)} title="Supprimer" destructive><IconTrash /></ActionIcon>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une référence">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiPost("/api/candidates/references", {
              name: form.name.trim(),
              role: form.role.trim() || null,
              company: form.company.trim() || null,
              email: form.email.trim() || null,
              phone: form.phone.trim() || null,
              relationship: form.relationship.trim() || null,
            });
            if (res.ok) {
              setAdding(false);
              setForm({ name: "", role: "", company: "", email: "", phone: "", relationship: "" });
              load();
              toast.success("Référence ajoutée");
            } else toast.error("Une erreur s'est produite. Réessayez.");
          }}
          className="space-y-3"
        >
          <input placeholder="Nom complet *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
          <input placeholder="Rôle (ex. Ancien manager)" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className="ui-input w-full" />
          <input placeholder="Entreprise" value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} className="ui-input w-full" />
          <select value={form.relationship} onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))} className="ui-input w-full">
            {RELATIONSHIP_OPTIONS.map((o) => (
              <option key={o.value || "empty"} value={o.value}>{o.label}</option>
            ))}
          </select>
          <input type="email" placeholder="Email (optionnel)" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="ui-input w-full" />
          <input type="tel" placeholder="Téléphone (optionnel)" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="ui-input w-full" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            <Button type="submit">Ajouter</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={!!editingId} onOpenChange={(open) => !open && setEditingId(null)} title="Modifier la référence">
        {editingId && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch(`/api/candidates/references/${editingId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: editForm.name.trim(),
                  role: editForm.role.trim() || null,
                  company: editForm.company.trim() || null,
                  email: editForm.email.trim() || null,
                  phone: editForm.phone.trim() || null,
                  relationship: editForm.relationship.trim() || null,
                }),
              });
              if (res.ok) {
                setEditingId(null);
                load();
                toast.success("Modification enregistrée");
              } else toast.error("Une erreur s'est produite. Réessayez.");
            }}
            className="space-y-3"
          >
            <input placeholder="Nom complet *" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
            <input placeholder="Rôle" value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))} className="ui-input w-full" />
            <input placeholder="Entreprise" value={editForm.company} onChange={(e) => setEditForm((f) => ({ ...f, company: e.target.value }))} className="ui-input w-full" />
            <select value={editForm.relationship} onChange={(e) => setEditForm((f) => ({ ...f, relationship: e.target.value }))} className="ui-input w-full">
              {RELATIONSHIP_OPTIONS.map((o) => (
                <option key={o.value || "empty"} value={o.value}>{o.label}</option>
              ))}
            </select>
            <input type="email" placeholder="Email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} className="ui-input w-full" />
            <input type="tel" placeholder="Téléphone" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} className="ui-input w-full" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingId(null)}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

function RecommendationsSection() {
  const [tab, setTab] = useState<"received" | "given">("received");
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Recommandations</h2>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 rounded-full"
          onClick={() => toast.info("Fonctionnalité à venir : vous pourrez demander des recommandations à vos anciens collègues ou recruteurs.")}
        >
          Demander une recommandation
        </Button>
      </div>
      <div className="mt-4 flex border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setTab("received")}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${tab === "received" ? "border-[var(--primary)] text-[var(--primary)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
        >
          Reçues (0)
        </button>
        <button
          type="button"
          onClick={() => setTab("given")}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${tab === "given" ? "border-[var(--primary)] text-[var(--primary)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
        >
          Données (0)
        </button>
      </div>
      <div className="mt-4 rounded-lg border border-dashed border-[var(--border)] bg-[var(--muted)]/20 p-6 text-center">
        <p className="text-sm font-medium text-[var(--foreground)]">Aucune recommandation</p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Cette fonctionnalité arrive bientôt : vous pourrez demander des recommandations et afficher celles que vous avez reçues.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4 rounded-full"
          onClick={() => toast.info("Fonctionnalité à venir")}
        >
          Afficher toutes les recommandations →
        </Button>
      </div>
    </div>
  );
}

function AccomplishmentsSection() {
  const [openKey, setOpenKey] = useState<string | null>("projets");
  const [projectsCount, setProjectsCount] = useState<number>(0);
  const [languagesCount, setLanguagesCount] = useState<number>(0);

  useEffect(() => {
    apiGet<Project[]>("/api/candidates/projects").then((list) => setProjectsCount(list?.length ?? 0)).catch(() => {});
    apiGet<CandidateLanguage[]>("/api/candidates/languages").then((list) => setLanguagesCount(list?.length ?? 0)).catch(() => {});
  }, [openKey]); // refetch when panel opens so count stays in sync after add/delete

  const panels: { key: string; title: string; count: number }[] = [
    { key: "publications", title: "Publications", count: 0 },
    { key: "projets", title: "Projets", count: projectsCount },
    { key: "distinctions", title: "Distinctions et prix", count: 0 },
    { key: "langues", title: "Langues", count: languagesCount },
    { key: "organisations", title: "Organisations", count: 0 },
  ];
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <h2 className="section-title text-[var(--foreground)]">Réalisations</h2>
      <div className="mt-4 space-y-0 border-t border-[var(--border)]">
        {panels.map(({ key, title, count }) => (
          <div key={key} className="border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => setOpenKey((k) => (k === key ? null : key))}
              className="flex w-full items-center justify-between gap-2 py-4 text-left text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
            >
              <span className="flex items-center gap-2">
                {openKey === key ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                {title}
                <span className="text-[var(--muted-foreground)]">({Math.max(0, count)})</span>
              </span>
              <span className="text-[var(--muted-foreground)]" aria-hidden>+</span>
            </button>
            {openKey === key && (
              <div className="pb-4 pt-0">
                {key === "projets" && <ProjectsSection embedded onUpdate={() => { apiGet<Project[]>("/api/candidates/projects").then((list) => setProjectsCount(list?.length ?? 0)); }} />}
                {key === "langues" && <LanguagesSection embedded onUpdate={() => { apiGet<CandidateLanguage[]>("/api/candidates/languages").then((list) => setLanguagesCount(list?.length ?? 0)); }} />}
                {key === "publications" && (
                  <div className="space-y-2">
                    <p className="text-sm text-[var(--muted-foreground)]">Aucune publication. Vous pourrez bientôt ajouter vos articles et publications.</p>
                    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => toast.info("Fonctionnalité à venir")}>+ Ajouter une publication</Button>
                  </div>
                )}
                {key === "distinctions" && (
                  <div className="space-y-2">
                    <p className="text-sm text-[var(--muted-foreground)]">Aucune distinction. Vous pourrez bientôt ajouter vos prix et distinctions.</p>
                    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => toast.info("Fonctionnalité à venir")}>+ Ajouter une distinction</Button>
                  </div>
                )}
                {key === "organisations" && (
                  <div className="space-y-2">
                    <p className="text-sm text-[var(--muted-foreground)]">Aucune organisation. Vous pourrez bientôt ajouter vos associations et organisations.</p>
                    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => toast.info("Fonctionnalité à venir")}>+ Ajouter une organisation</Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function InterestsSection() {
  const [list, setList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    apiGet<{ interests?: string[] }>("/api/candidates/profile")
      .then((p) => setList(p.interests ?? []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const suggestions = useMemo(() => {
    const q = normalizeForMatch(inputValue);
    if (!q || q.length < 1) return INTEREST_SUGGESTIONS.slice(0, 12);
    return INTEREST_SUGGESTIONS.filter((s) => normalizeForMatch(s).includes(q) || q.includes(normalizeForMatch(s)))
      .filter((s) => !list.some((i) => normalizeForMatch(i) === normalizeForMatch(s)))
      .slice(0, 10);
  }, [inputValue, list]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function save(newList: string[]) {
    setSaving(true);
    try {
      const res = await fetch("/api/candidates/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interests: newList }),
      });
      if (res.ok) {
        setList(newList);
        toast.success("Centres d'intérêt enregistrés");
      } else toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  }

  function addInterest(value: string) {
    const v = value.trim().slice(0, 150);
    if (!v) return;
    if (list.length >= 50) {
      toast.error("Maximum 50 centres d'intérêt");
      return;
    }
    const canonical = findCanonicalInterest(v) || v;
    if (list.some((i) => normalizeForMatch(i) === normalizeForMatch(canonical))) {
      toast.error("Déjà ajouté");
      return;
    }
    setInputValue("");
    setSuggestOpen(false);
    save([...list, canonical]);
  }

  function handleAdd() {
    addInterest(inputValue);
  }

  function handleRemove(index: number) {
    const newList = list.filter((_, i) => i !== index);
    save(newList);
  }

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <h2 className="section-title text-[var(--foreground)]">Centres d&apos;intérêt</h2>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Secteurs, sujets, communautés ou thèmes qui vous intéressent (max. 50). Orthographe corrigée automatiquement.</p>
      <p className="mt-2 text-xs text-[var(--muted-foreground)]">
        Freelance ou en portage ? Ajoutez &quot;Freelance&quot; ou &quot;Portage salarial&quot; pour apparaître dans les recherches missions.{" "}
        <Link href="/dashboard/tools/tjm" className="font-medium text-[var(--primary)] hover:underline">Simulateur TJM →</Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--muted)]/60 px-3 py-1.5 text-sm text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]/80"
          >
            {item}
            <button
              type="button"
              onClick={() => handleRemove(i)}
              className="rounded p-0.5 text-[var(--muted-foreground)] hover:bg-[var(--destructive)]/20 hover:text-[var(--destructive)]"
              title="Supprimer"
              aria-label="Supprimer"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative max-w-xs flex-1 min-w-[200px]" ref={suggestRef}>
          <input
            type="text"
            placeholder="Ex. Tech, Santé, Open source…"
            value={inputValue}
            onChange={(e) => { setInputValue(e.target.value); setSuggestOpen(true); }}
            onFocus={() => setSuggestOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); handleAdd(); }
              if (e.key === "Escape") { setSuggestOpen(false); setInputValue(""); }
            }}
            className="ui-input w-full"
            maxLength={150}
            autoComplete="off"
            id="interests-input"
          />
          {suggestOpen && suggestions.length > 0 && (
            <ul
              id="interests-suggestions"
              className="absolute left-0 top-full z-10 mt-1 max-h-52 w-full min-w-[200px] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg"
            >
              {suggestions.map((s: string) => (
                <li key={s}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                    onClick={() => addInterest(s)}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button type="button" onClick={handleAdd} disabled={saving || !inputValue.trim()} size="sm" className="rounded-full">
          {saving ? "Enregistrement…" : "Ajouter"}
        </Button>
      </div>
    </div>
  );
}

function ExperiencesSection() {
  const [list, setList] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [form, setForm] = useState({ companyName: "", position: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "" });
  const [editForm, setEditForm] = useState({ companyName: "", position: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "" });

  const load = () => apiGet<Experience[]>("/api/candidates/experiences").then(setList).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openEdit(exp: Experience) {
    setEditingExpId(exp.id);
    setEditForm({
      companyName: exp.companyName,
      position: exp.position,
      location: exp.location ?? "",
      startDate: exp.startDate?.slice(0, 10) ?? "",
      endDate: exp.endDate?.slice(0, 10) ?? "",
      isCurrent: exp.isCurrent,
      description: exp.description ?? "",
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette expérience ?")) return;
    const res = await apiDelete(`/api/candidates/experiences/${id}`);
    if (res.ok) { load(); toast.success("Expérience supprimée"); }
    else toast.error("Impossible de supprimer");
  }

  async function applyOrder(orderIds: string[]) {
    const res = await fetch("/api/candidates/experiences/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: orderIds }),
    });
    if (res.ok) load();
  }

  const [draggedExpId, setDraggedExpId] = useState<string | null>(null);
  const [dragOverExpIndex, setDragOverExpIndex] = useState<number | null>(null);
  const [showAllExperiences, setShowAllExperiences] = useState(false);
  const EXPERIENCE_SHOW_FIRST = 3;
  const displayedExps = showAllExperiences ? list : list.slice(0, EXPERIENCE_SHOW_FIRST);
  const hasMoreExps = list.length > EXPERIENCE_SHOW_FIRST;

  function handleExpDragStart(e: React.DragEvent, id: string) {
    setDraggedExpId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  }

  function handleExpDragEnd() {
    setDraggedExpId(null);
    setDragOverExpIndex(null);
  }

  function handleExpDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverExpIndex(index);
  }

  function handleExpDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    setDragOverExpIndex(null);
    const id = draggedExpId ?? e.dataTransfer.getData("text/plain");
    if (!id) return;
    const fromIdx = list.findIndex((x) => x.id === id);
    if (fromIdx === -1 || fromIdx === dropIndex) {
      setDraggedExpId(null);
      return;
    }
    const newOrder = [...list];
    const [item] = newOrder.splice(fromIdx, 1);
    newOrder.splice(dropIndex > fromIdx ? dropIndex - 1 : dropIndex, 0, item);
    setDraggedExpId(null);
    void applyOrder(newOrder.map((x) => x.id));
  }

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Expérience</h2>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
        >
          + Ajouter une expérience
        </button>
      </div>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Glissez-déposez pour réorganiser l’ordre.</p>
      {list.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/20 py-12 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">Aucune expérience renseignée</p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ajoutez vos postes et missions.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-4 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]">+ Ajouter une expérience</button>
        </div>
      ) : (
      <>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {displayedExps.map((e) => (
          <li
            key={e.id}
            className="group py-4 first:pt-0 last:pb-0"
          >
            <div
              draggable
              onDragStart={(ev) => handleExpDragStart(ev, e.id)}
              onDragEnd={handleExpDragEnd}
              onDragOver={(ev) => handleExpDragOver(ev, list.indexOf(e))}
              onDragLeave={() => setDragOverExpIndex(null)}
              onDrop={(ev) => handleExpDrop(ev, list.indexOf(e))}
              className={`flex cursor-grab items-start gap-4 transition-shadow active:cursor-grabbing ${draggedExpId === e.id ? "opacity-60" : ""} ${dragOverExpIndex === list.indexOf(e) ? "ring-2 ring-[var(--primary)]/50 rounded-lg" : ""}`}
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-[var(--muted)]" aria-hidden>
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[var(--muted-foreground)]">
                  {e.companyName.slice(0, 1).toUpperCase()}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <p className="text-base font-bold text-[var(--foreground)]">{e.position}</p>
                  {e.isCurrent && (
                    <span className="rounded bg-[var(--primary)]/15 px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]">Actuel</span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-medium text-[var(--primary)]">{e.companyName}</p>
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                  {formatDateShort(e.startDate)} — {e.isCurrent || !e.endDate ? "Présent" : formatDateShort(e.endDate)}
                  <span className="ml-1.5">· {formatExperienceDuration(e.startDate, e.endDate, e.isCurrent)}</span>
                </p>
                {e.location && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{e.location}</p>}
                {e.description && (
                  <p className="mt-2 line-clamp-3 text-sm text-[var(--muted-foreground)]">{e.description}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <span className="mt-0.5 shrink-0 text-[var(--muted-foreground)]" title="Glisser" aria-hidden><IconGrip /></span>
                <ActionIcon onClick={() => openEdit(e)} title="Modifier"><IconPencil /></ActionIcon>
                {!e.isCurrent && (
                  <ActionIcon onClick={async () => { const r = await fetch(`/api/candidates/experiences/${e.id}/set-current`, { method: "POST" }); if (r.ok) load(); }} title="Définir comme poste actuel"><IconCheck /></ActionIcon>
                )}
                <ActionIcon onClick={() => handleDelete(e.id)} title="Supprimer" destructive><IconTrash /></ActionIcon>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {hasMoreExps && (
        <button type="button" onClick={() => setShowAllExperiences((v) => !v)} className="mt-4 w-full rounded-lg border border-[var(--border)] py-2.5 text-sm font-medium text-[var(--primary)] hover:bg-[var(--muted)]/50">
          {showAllExperiences ? "Afficher moins" : `Afficher toutes les expériences (${list.length}) →`}
        </button>
      )}
      </>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une expérience">
        <form onSubmit={async (e) => { e.preventDefault(); const res = await apiPost("/api/candidates/experiences", { companyName: form.companyName, position: form.position, location: form.location || null, startDate: form.startDate || undefined, endDate: form.endDate || null, isCurrent: form.isCurrent, description: form.description || null }); if (res.ok) { setAdding(false); setForm({ companyName: "", position: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "" }); load(); toast.success("Expérience ajoutée"); } else toast.error("Erreur lors de l'\u2019ajout"); }} className="space-y-2">
          <input placeholder="Entreprise" value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} className="ui-input w-full" required />
          <input placeholder="Poste" value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} className="ui-input w-full" required />
          <input placeholder="Lieu (ville, pays)" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="ui-input w-full" />
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="ui-input" required />
            <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="ui-input" />
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isCurrent} onChange={(e) => setForm((f) => ({ ...f, isCurrent: e.target.checked }))} /> Poste actuel</label>
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="ui-input w-full" rows={2} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            <Button type="submit">Ajouter</Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={!!editingExpId} onOpenChange={(open) => !open && setEditingExpId(null)} title="Modifier l&#39;expérience">
        {editingExpId && (
          <form onSubmit={async (e) => { e.preventDefault(); const res = await fetch(`/api/candidates/experiences/${editingExpId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: editForm.companyName, position: editForm.position, location: editForm.location || null, startDate: editForm.startDate || undefined, endDate: editForm.endDate || null, isCurrent: editForm.isCurrent, description: editForm.description || null }) }); if (res.ok) { setEditingExpId(null); load(); toast.success("Modification enregistrée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
            <input placeholder="Entreprise" value={editForm.companyName} onChange={(ev) => setEditForm((f) => ({ ...f, companyName: ev.target.value }))} className="ui-input w-full" required />
            <input placeholder="Poste" value={editForm.position} onChange={(ev) => setEditForm((f) => ({ ...f, position: ev.target.value }))} className="ui-input w-full" required />
            <input placeholder="Lieu (ville, pays)" value={editForm.location} onChange={(ev) => setEditForm((f) => ({ ...f, location: ev.target.value }))} className="ui-input w-full" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={editForm.startDate} onChange={(ev) => setEditForm((f) => ({ ...f, startDate: ev.target.value }))} className="ui-input" required />
              <input type="date" value={editForm.endDate} onChange={(ev) => setEditForm((f) => ({ ...f, endDate: ev.target.value }))} className="ui-input" />
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={editForm.isCurrent} onChange={(ev) => setEditForm((f) => ({ ...f, isCurrent: ev.target.checked }))} /> Poste actuel</label>
            <textarea placeholder="Description" value={editForm.description} onChange={(ev) => setEditForm((f) => ({ ...f, description: ev.target.value }))} className="ui-input w-full" rows={2} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingExpId(null)}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

function EducationSection() {
  const [list, setList] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [form, setForm] = useState({ institutionName: "", degree: "", startDate: "", endDate: "", isCurrent: false, description: "" });
  const [editForm, setEditForm] = useState({ institutionName: "", degree: "", startDate: "", endDate: "", isCurrent: false, description: "" });

  const load = () => apiGet<Education[]>("/api/candidates/education").then(setList).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openEdit(edu: Education) {
    setEditingEduId(edu.id);
    setEditForm({
      institutionName: edu.institutionName,
      degree: edu.degree ?? "",
      startDate: edu.startDate?.slice(0, 10) ?? "",
      endDate: edu.endDate?.slice(0, 10) ?? "",
      isCurrent: edu.isCurrent,
      description: edu.description ?? "",
    });
  }

  async function toggleCurrent(id: string, current: boolean) {
    const res = await fetch(`/api/candidates/education/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isCurrent: !current }),
    });
    if (res.ok) load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette formation ?")) return;
    const res = await apiDelete(`/api/candidates/education/${id}`);
    if (res.ok) { load(); toast.success("Formation supprimée"); }
    else toast.error("Impossible de supprimer");
  }

  const [showAllEducation, setShowAllEducation] = useState(false);
  const EDUCATION_SHOW_FIRST = 3;
  const displayedEducation = showAllEducation ? list : list.slice(0, EDUCATION_SHOW_FIRST);
  const hasMoreEducation = list.length > EDUCATION_SHOW_FIRST;

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Formation</h2>
        <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-[var(--border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50">+ Ajouter</button>
      </div>
      {list.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/20 py-12 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">Aucune formation renseignée</p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ajoutez vos diplômes et formations.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-4 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]">+ Ajouter une formation</button>
        </div>
      ) : (
        <>
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {displayedEducation.map((e) => (
          <li key={e.id} className="group py-4 first:pt-0 last:pb-0">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-[var(--muted)]" aria-hidden>
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[var(--muted-foreground)]">
                  {e.institutionName.slice(0, 1).toUpperCase()}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-[var(--foreground)]">{e.institutionName}</p>
                {e.degree && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{e.degree}</p>}
                {(e.startDate || e.endDate) && (
                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                    {formatDateShort(e.startDate)} — {e.isCurrent ? "Aujourd'hui" : formatDateShort(e.endDate)}
                  </p>
                )}
                {e.isCurrent && (
                  <span className="mt-1 inline-block rounded bg-[var(--primary)]/15 px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]">En cours</span>
                )}
                {e.description && <p className="mt-2 line-clamp-2 text-sm text-[var(--muted-foreground)]">{e.description}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <ActionIcon onClick={() => openEdit(e)} title="Modifier"><IconPencil /></ActionIcon>
                <ActionIcon onClick={() => toggleCurrent(e.id, e.isCurrent)} title={e.isCurrent ? "Marquer terminée" : "Marquer en cours"}><IconCheck /></ActionIcon>
                <ActionIcon onClick={() => handleDelete(e.id)} title="Supprimer" destructive><IconTrash /></ActionIcon>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {hasMoreEducation && (
        <button type="button" onClick={() => setShowAllEducation((v) => !v)} className="mt-4 w-full rounded-lg border border-[var(--border)] py-2.5 text-sm font-medium text-[var(--primary)] hover:bg-[var(--muted)]/50">
          {showAllEducation ? "Afficher moins" : `Afficher toutes les formations (${list.length}) →`}
        </button>
      )}
        </>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une formation">
        <form onSubmit={async (e) => { e.preventDefault(); const res = await apiPost("/api/candidates/education", { institutionName: form.institutionName, degree: form.degree || null, startDate: form.startDate || null, endDate: form.endDate || null, isCurrent: form.isCurrent, description: form.description || null }); if (res.ok) { setAdding(false); setForm({ institutionName: "", degree: "", startDate: "", endDate: "", isCurrent: false, description: "" }); load(); toast.success("Formation ajoutée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
          <input placeholder="Établissement" value={form.institutionName} onChange={(e) => setForm((f) => ({ ...f, institutionName: e.target.value }))} className="ui-input w-full" required />
          <input placeholder="Diplôme" value={form.degree} onChange={(e) => setForm((f) => ({ ...f, degree: e.target.value }))} className="ui-input w-full" />
          <div className="flex flex-wrap gap-2">
            <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="ui-input max-w-[140px]" title="Date de début" />
            <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="ui-input max-w-[140px]" title="Date de fin" />
          </div>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={form.isCurrent} onChange={(e) => setForm((f) => ({ ...f, isCurrent: e.target.checked }))} className="rounded" /><span className="text-sm">Formation en cours</span></label>
          <textarea placeholder="Description (optionnel)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="ui-input w-full min-h-[60px]" rows={2} />
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button><Button type="submit">Ajouter</Button></div>
        </form>
      </Dialog>
      <Dialog open={!!editingEduId} onOpenChange={(open) => !open && setEditingEduId(null)} title="Modifier la formation">
        {editingEduId && (
          <form onSubmit={async (e) => { e.preventDefault(); const res = await fetch(`/api/candidates/education/${editingEduId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ institutionName: editForm.institutionName, degree: editForm.degree || null, startDate: editForm.startDate || null, endDate: editForm.endDate || null, isCurrent: editForm.isCurrent, description: editForm.description || null }) }); if (res.ok) { setEditingEduId(null); load(); toast.success("Modification enregistrée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
            <input placeholder="Établissement" value={editForm.institutionName} onChange={(ev) => setEditForm((f) => ({ ...f, institutionName: ev.target.value }))} className="ui-input w-full" required />
            <input placeholder="Diplôme" value={editForm.degree} onChange={(ev) => setEditForm((f) => ({ ...f, degree: ev.target.value }))} className="ui-input w-full" />
            <div className="flex flex-wrap gap-2">
              <input type="date" value={editForm.startDate} onChange={(ev) => setEditForm((f) => ({ ...f, startDate: ev.target.value }))} className="ui-input max-w-[140px]" title="Date de début" />
              <input type="date" value={editForm.endDate} onChange={(ev) => setEditForm((f) => ({ ...f, endDate: ev.target.value }))} className="ui-input max-w-[140px]" title="Date de fin" />
            </div>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={editForm.isCurrent} onChange={(ev) => setEditForm((f) => ({ ...f, isCurrent: ev.target.checked }))} className="rounded" /><span className="text-sm">Formation en cours</span></label>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditingEduId(null)}>Annuler</Button><Button type="submit">Enregistrer</Button></div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

function SkillsSection() {
  const [list, setList] = useState<CandidateSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [proficiencyLevel, setProficiencyLevel] = useState<string>("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);

  const load = () => apiGet<CandidateSkill[]>("/api/candidates/skills").then(setList).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const fetchSuggestions = useCallback((query: string) => {
    if (query.length < 2) { setSuggestions([]); return; }
    fetch(`/api/skills/suggest?q=${encodeURIComponent(query)}`)
      .then((r) => (r.ok ? r.json() : { names: [] }))
      .then((data: { names: string[] }) => setSuggestions(data.names ?? []))
      .catch(() => setSuggestions([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchSuggestions(skillName), 300);
    return () => clearTimeout(t);
  }, [skillName, fetchSuggestions]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleDelete(id: string) {
    const res = await apiDelete(`/api/candidates/skills/${id}`);
    if (res.ok) load();
  }

  async function updateProficiency(id: string, level: string | null) {
    const res = await fetch(`/api/candidates/skills/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proficiencyLevel: level || null }),
    });
    if (res.ok) load();
  }

  const [showAllSkills, setShowAllSkills] = useState(false);
  const SKILLS_SHOW_FIRST = 3;
  const displayedSkills = showAllSkills ? list : list.slice(0, SKILLS_SHOW_FIRST);
  const hasMoreSkills = list.length > SKILLS_SHOW_FIRST;

  const primaryCount = list.filter((s) => s.isPrimary).length;
  const maxPrimary = 8;
  async function togglePrimary(s: CandidateSkill) {
    if (s.isPrimary) {
      const res = await fetch(`/api/candidates/skills/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrimary: false }),
      });
      if (res.ok) load();
    } else {
      if (primaryCount >= maxPrimary) return;
      const res = await fetch(`/api/candidates/skills/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrimary: true }),
      });
      if (res.ok) load();
    }
  }

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-5"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Compétences</h2>
        <button type="button" className="rounded-full border border-[var(--border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50">
          Passer un test
        </button>
      </div>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">Jusqu&apos;à 8 compétences principales. Cliquez sur « Principal » pour les marquer.</p>
      <div className="mt-4 space-y-3">
        {displayedSkills.map((s) => (
          <span key={s.id} className="group flex items-center gap-1.5 rounded-full bg-[var(--muted)]/60 px-3 py-1.5 text-sm transition-colors hover:bg-[var(--muted)]/80">
            <span className="font-medium text-[var(--foreground)]">{s.skill.name}</span>
            <select
              value={s.proficiencyLevel ?? ""}
              onChange={(e) => updateProficiency(s.id, e.target.value || null)}
              className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-xs text-[var(--foreground)]"
              title="Niveau"
            >
              <option value="">Niveau</option>
              <option value="beginner">Débutant</option>
              <option value="intermediate">Intermédiaire</option>
              <option value="advanced">Avancé</option>
              <option value="expert">Expert</option>
            </select>
            <button
              type="button"
              onClick={() => togglePrimary(s)}
              disabled={!s.isPrimary && primaryCount >= maxPrimary}
              className={`rounded-full px-2 py-0.5 text-xs font-medium transition-colors disabled:opacity-50 ${s.isPrimary ? "bg-[var(--primary)]/15 text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:bg-[var(--primary)]/10 hover:text-[var(--primary)]"}`}
              title={s.isPrimary ? "Retirer des principales" : primaryCount >= maxPrimary ? "Maximum 8 principales" : "Marquer comme principale"}
            >
              Principal
            </button>
            <button type="button" onClick={() => handleDelete(s.id)} className="ml-0.5 rounded p-1 text-[var(--muted-foreground)] transition-colors hover:bg-red-100 hover:text-[var(--destructive)]" title="Supprimer" aria-label="Supprimer">×</button>
          </span>
        ))}
      </div>
      {hasMoreSkills && (
        <button type="button" onClick={() => setShowAllSkills((v) => !v)} className="mt-4 w-full rounded-lg border border-[var(--border)] py-2.5 text-sm font-medium text-[var(--primary)] hover:bg-[var(--muted)]/50">
          {showAllSkills ? "Afficher moins" : `Afficher toutes les compétences (${list.length}) →`}
        </button>
      )}
      <button type="button" onClick={() => setAdding(true)} className="mt-3 text-sm font-medium text-[var(--primary)] hover:underline">+ Ajouter une compétence</button>
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une compétence">
        <form onSubmit={async (e) => { e.preventDefault(); const res = await apiPost("/api/candidates/skills", { skillName: skillName.trim(), proficiencyLevel: proficiencyLevel || null, isPrimary }); if (res.ok) { setAdding(false); setSkillName(""); setProficiencyLevel(""); setIsPrimary(false); load(); toast.success("Compétence ajoutée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="flex flex-wrap items-end gap-2">
          <div className="relative w-full" ref={suggestRef}>
            <input placeholder="Nom de la compétence" value={skillName} onChange={(e) => { setSkillName(e.target.value); setSuggestOpen(true); }} onFocus={() => suggestions.length > 0 && setSuggestOpen(true)} className="ui-input w-full" autoComplete="off" />
            {suggestOpen && suggestions.length > 0 && (
              <ul className="absolute left-0 top-full z-10 mt-1 max-h-48 w-full min-w-[200px] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg">
                {suggestions.map((name) => (
                  <li key={name}>
                    <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]" onClick={() => { setSkillName(name); setSuggestOpen(false); }}>{name}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <select value={proficiencyLevel} onChange={(e) => setProficiencyLevel(e.target.value)} className="ui-input max-w-[140px]">
            <option value="">Niveau</option>
            <option value="beginner">Débutant</option>
            <option value="intermediate">Intermédiaire</option>
            <option value="advanced">Avancé</option>
            <option value="expert">Expert</option>
          </select>
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={isPrimary} onChange={(e) => setIsPrimary(e.target.checked)} className="rounded" />Principal</label>
          <div className="flex w-full justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button><Button type="submit">Ajouter</Button></div>
        </form>
      </Dialog>
    </div>
  );
}

function CertificationsSection() {
  const [list, setList] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", issuingOrganization: "", credentialUrl: "" });
  const [editForm, setEditForm] = useState({ name: "", issuingOrganization: "", credentialUrl: "" });

  const load = () => apiGet<Certification[]>("/api/candidates/certifications").then(setList).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openEdit(cert: Certification) {
    setEditingCertId(cert.id);
    setEditForm({
      name: cert.name,
      issuingOrganization: cert.issuingOrganization ?? "",
      credentialUrl: cert.credentialUrl ?? "",
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette certification ?")) return;
    const res = await apiDelete(`/api/candidates/certifications/${id}`);
    if (res.ok) { load(); toast.success("Certification supprimée"); }
    else toast.error("Impossible de supprimer");
  }

  if (loading) return <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6"><p className="text-sm text-[var(--muted-foreground)]">Chargement…</p></div>;
  return (
    <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title text-[var(--foreground)]">Licences et certifications</h2>
        <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-[var(--border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50">+ Ajouter</button>
      </div>
      {list.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/20 py-12 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">Aucune certification</p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ajoutez vos diplômes et certifications.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-4 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]">+ Ajouter une certification</button>
        </div>
      ) : (
      <ul className="mt-4 divide-y divide-[var(--border)]">
        {list.map((c) => (
          <li key={c.id} className="group py-4 first:pt-0 last:pb-0">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-[var(--muted)]" aria-hidden>
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[var(--muted-foreground)]">
                  {c.issuingOrganization?.slice(0, 1).toUpperCase() ?? "C"}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-[var(--foreground)]">{c.name}</p>
                {c.issuingOrganization && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{c.issuingOrganization}</p>}
                <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Délivré · Vérifiable en ligne</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {c.credentialUrl && (
                    <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--primary)] hover:underline">Afficher les identifiants →</a>
                  )}
                  {c.certificateFileUrl && (
                    <a href={c.certificateFileUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--primary)] hover:underline">Voir le document</a>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <ActionIcon onClick={() => openEdit(c)} title="Modifier"><IconPencil /></ActionIcon>
                  <label className="cursor-pointer rounded-md p-2 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]" title={c.certificateFileUrl ? "Remplacer le document" : "Joindre un document"}>
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const fd = new FormData();
                        fd.set("file", file);
                        const res = await fetch(`/api/candidates/certifications/${c.id}/upload`, { method: "POST", body: fd });
                        if (res.ok) load();
                        e.target.value = "";
                      }}
                    />
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                  </label>
                  <ActionIcon onClick={() => handleDelete(c.id)} title="Supprimer" destructive><IconTrash /></ActionIcon>
              </div>
            </div>
          </li>
        ))}
      </ul>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une certification">
        <form onSubmit={async (e) => { e.preventDefault(); const res = await apiPost("/api/candidates/certifications", { name: form.name, issuingOrganization: form.issuingOrganization || null, credentialUrl: form.credentialUrl || null }); if (res.ok) { setAdding(false); setForm({ name: "", issuingOrganization: "", credentialUrl: "" }); load(); toast.success("Certification ajoutée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
          <input placeholder="Nom" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
          <input placeholder="Organisme" value={form.issuingOrganization} onChange={(e) => setForm((f) => ({ ...f, issuingOrganization: e.target.value }))} className="ui-input w-full" />
          <input placeholder="URL (optionnel)" value={form.credentialUrl} onChange={(e) => setForm((f) => ({ ...f, credentialUrl: e.target.value }))} className="ui-input w-full" />
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button><Button type="submit">Ajouter</Button></div>
        </form>
      </Dialog>
      <Dialog open={!!editingCertId} onOpenChange={(open) => !open && setEditingCertId(null)} title="Modifier la certification">
        {editingCertId && (
          <form onSubmit={async (e) => { e.preventDefault(); const res = await fetch(`/api/candidates/certifications/${editingCertId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editForm.name, issuingOrganization: editForm.issuingOrganization || null, credentialUrl: editForm.credentialUrl?.trim() || null }) }); if (res.ok) { setEditingCertId(null); load(); toast.success("Modification enregistrée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
            <input placeholder="Nom" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
            <input placeholder="Organisme" value={editForm.issuingOrganization} onChange={(e) => setEditForm((f) => ({ ...f, issuingOrganization: e.target.value }))} className="ui-input w-full" />
            <input placeholder="URL (optionnel)" value={editForm.credentialUrl} onChange={(e) => setEditForm((f) => ({ ...f, credentialUrl: e.target.value }))} className="ui-input w-full" />
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditingCertId(null)}>Annuler</Button><Button type="submit">Enregistrer</Button></div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

function LanguagesSection({ embedded, onUpdate }: { embedded?: boolean; onUpdate?: () => void }) {
  const [list, setList] = useState<CandidateLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [languageName, setLanguageName] = useState("");
  const [proficiencyLevel, setProficiencyLevel] = useState<string>("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);

  const load = () => apiGet<CandidateLanguage[]>("/api/candidates/languages").then((list) => { setList(list); onUpdate?.(); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const fetchSuggestions = useCallback((query: string) => {
    if (!query.trim()) { setSuggestions([]); return; }
    fetch(`/api/languages/suggest?q=${encodeURIComponent(query)}`)
      .then((r) => (r.ok ? r.json() : { names: [] }))
      .then((data: { names: string[] }) => setSuggestions(data.names ?? []))
      .catch(() => setSuggestions([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchSuggestions(languageName), 300);
    return () => clearTimeout(t);
  }, [languageName, fetchSuggestions]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleDelete(id: string) {
    const res = await apiDelete(`/api/candidates/languages/${id}`);
    if (res.ok) load();
  }

  async function updateLanguageProficiency(id: string, level: string | null) {
    const res = await fetch(`/api/candidates/languages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proficiencyLevel: level || null }),
    });
    if (res.ok) load();
  }

  const wrap = (content: React.ReactNode) => embedded ? content : <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-5">{content}</div>;
  if (loading) return wrap(<p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>);
  return wrap(
    <>
      <h2 className="section-title text-[var(--foreground)]">Langues</h2>
      <div className="mt-3 max-h-[20rem] overflow-y-auto">
        <div className="flex flex-wrap gap-2">
        {list.map((cl) => (
          <span key={cl.id} className="flex items-center gap-1.5 rounded-full bg-[var(--muted)]/60 px-3 py-1.5 text-sm transition-colors hover:bg-[var(--muted)]/80">
            <span className="font-medium text-[var(--foreground)]">{cl.language.name}</span>
            <select
              value={cl.proficiencyLevel ?? ""}
              onChange={(e) => updateLanguageProficiency(cl.id, e.target.value || null)}
              className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-xs text-[var(--foreground)]"
              title="Niveau"
            >
              <option value="">Niveau</option>
              {(["beginner", "intermediate", "advanced", "expert"] as const).map((l) => (
                <option key={l} value={l}>{PROFICIENCY_LABELS[l]}</option>
              ))}
            </select>
            <button type="button" onClick={() => handleDelete(cl.id)} className="ml-0.5 rounded p-1 text-[var(--muted-foreground)] transition-colors hover:bg-red-100 hover:text-[var(--destructive)]" title="Supprimer" aria-label="Supprimer">×</button>
          </span>
        ))}
        </div>
      </div>
      <button type="button" onClick={() => setAdding(true)} className="mt-2 text-sm font-medium text-[var(--primary)] hover:underline">+ Ajouter une langue</button>
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une langue">
        <form onSubmit={async (e) => { e.preventDefault(); const res = await apiPost("/api/candidates/languages", { languageName: languageName.trim(), proficiencyLevel: proficiencyLevel || null }); if (res.ok) { setAdding(false); setLanguageName(""); setProficiencyLevel(""); setSuggestions([]); setSuggestOpen(false); load(); toast.success("Langue ajoutée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="flex flex-wrap items-end gap-2">
          <div className="relative w-full" ref={suggestRef}>
            <input placeholder="Langue (ex. Français)" value={languageName} onChange={(e) => { setLanguageName(e.target.value); setSuggestOpen(true); }} onFocus={() => suggestions.length > 0 && setSuggestOpen(true)} className="ui-input w-full" autoComplete="off" />
            {suggestOpen && suggestions.length > 0 && (
              <ul className="absolute left-0 top-full z-10 mt-1 max-h-48 w-full min-w-[180px] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg">
                {suggestions.map((name) => (
                  <li key={name}><button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]" onClick={() => { setLanguageName(name); setSuggestOpen(false); }}>{name}</button></li>
                ))}
              </ul>
            )}
          </div>
          <select value={proficiencyLevel} onChange={(e) => setProficiencyLevel(e.target.value)} className="ui-input max-w-[140px]"><option value="">Niveau</option><option value="beginner">Débutant</option><option value="intermediate">Intermédiaire</option><option value="advanced">Avancé</option><option value="expert">Expert / Natif</option></select>
          <div className="flex w-full justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button><Button type="submit">Ajouter</Button></div>
        </form>
      </Dialog>
    </>
  );
}

type GithubRepo = { name: string; description: string | null; htmlUrl: string; language: string | null; stargazersCount: number; updatedAt: string };

function toUrlOrNull(s: string): string | null {
  const t = s.trim();
  return t && t.startsWith("http") ? t : null;
}

function ProjectsSection({ embedded, onUpdate }: { embedded?: boolean; onUpdate?: () => void }) {
  const [list, setList] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", projectUrl: "", githubUrl: "", thumbnailUrl: "", technologiesUsed: "" });
  const [editForm, setEditForm] = useState({ name: "", description: "", projectUrl: "", githubUrl: "", thumbnailUrl: "", technologiesUsed: "" });
  const [githubOpen, setGithubOpen] = useState(false);
  const [githubUsername, setGithubUsername] = useState("");
  const [githubRepos, setGithubRepos] = useState<GithubRepo[]>([]);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubSelected, setGithubSelected] = useState<Set<number>>(new Set());
  const [githubImporting, setGithubImporting] = useState(false);

  const load = () => apiGet<Project[]>("/api/candidates/projects").then((list) => { setList(list); onUpdate?.(); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openEdit(proj: Project) {
    setEditingProjId(proj.id);
    setEditForm({
      name: proj.name,
      description: proj.description ?? "",
      projectUrl: proj.projectUrl ?? "",
      githubUrl: proj.githubUrl ?? "",
      thumbnailUrl: proj.thumbnailUrl ?? "",
      technologiesUsed: (proj.technologiesUsed ?? []).join(", "),
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer ce projet ?")) return;
    const res = await apiDelete(`/api/candidates/projects/${id}`);
    if (res.ok) load();
  }

  async function fetchGithubRepos() {
    if (!githubUsername.trim()) return;
    setGithubLoading(true);
    setGithubRepos([]);
    setGithubSelected(new Set());
    try {
      const r = await fetch(`/api/candidates/projects/github-repos?username=${encodeURIComponent(githubUsername.trim())}`);
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.repos) setGithubRepos(data.repos);
      else if (!r.ok) toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
    } finally {
      setGithubLoading(false);
    }
  }

  function toggleGithubSelected(i: number) {
    setGithubSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  async function importGithubSelected() {
    if (githubSelected.size === 0) return;
    const projects = [...githubSelected].map((i) => {
      const r = githubRepos[i];
      return { name: r.name, description: r.description ?? null, githubUrl: r.htmlUrl };
    });
    setGithubImporting(true);
    try {
      const res = await fetch("/api/candidates/projects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects }),
      });
      if (res.ok) {
        setGithubOpen(false);
        setGithubUsername("");
        setGithubRepos([]);
        setGithubSelected(new Set());
        load();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur import");
      }
    } finally {
      setGithubImporting(false);
    }
  }

  const wrap = (content: React.ReactNode) => embedded ? content : <div className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] p-5">{content}</div>;
  if (loading) return wrap(<p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>);
  return wrap(
    <>
      <h2 className="section-title text-[var(--foreground)]">Projets</h2>
      <ul className="mt-3 max-h-[20rem] space-y-2 overflow-y-auto">
        {list.map((p) => (
          <li key={p.id} className="group rounded-lg bg-[var(--muted)]/60 p-3 transition-colors hover:bg-[var(--muted)]/80">
            <>
            <div className="flex items-start gap-3">
              {p.thumbnailUrl && (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded">
                  <Image src={p.thumbnailUrl} alt="" fill className="object-cover" unoptimized />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.name}</p>
                {p.description && <p className="text-sm text-[var(--muted)] line-clamp-1">{p.description}</p>}
                {(p.technologiesUsed?.length ?? 0) > 0 && (
                  <p className="mt-1 flex flex-wrap gap-1 text-xs text-[var(--muted)]">
                    {(p.technologiesUsed ?? []).map((t) => (
                      <span key={t} className="rounded bg-[var(--border)] px-1.5 py-0.5">{t}</span>
                    ))}
                  </p>
                )}
                {(p.projectUrl || p.githubUrl) && (
                  <p className="mt-1 flex flex-wrap gap-2 text-xs">
                    {p.projectUrl && <a href={p.projectUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">Démo / Site</a>}
                    {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">GitHub</a>}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <ActionIcon onClick={() => openEdit(p)} title="Modifier"><IconPencil /></ActionIcon>
                <ActionIcon onClick={() => handleDelete(p.id)} title="Supprimer" destructive><IconTrash /></ActionIcon>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2">
                {(p.imageUrls ?? []).map((url) => (
                  <div key={url} className="relative h-16 w-16 shrink-0 overflow-hidden rounded border border-[var(--border)]">
                    <Image src={url} alt="" fill className="object-cover" unoptimized sizes="64px" />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/candidates/projects/${p.id}/images?url=${encodeURIComponent(url)}`, { method: "DELETE" });
                        if (res.ok) load();
                      }}
                      className="absolute right-0 top-0 rounded-bl bg-black/60 px-1 text-xs text-white hover:bg-black/80"
                      title="Supprimer l’image"
                      aria-label="Supprimer l’image"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {p.imageUrls?.length < 10 && (
                  <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded border border-dashed border-[var(--border)] text-xs text-[var(--muted-foreground)] hover:bg-[var(--muted)]">
                    + Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const fd = new FormData();
                        fd.set("file", file);
                        const res = await fetch(`/api/candidates/projects/${p.id}/images`, { method: "POST", body: fd });
                        if (res.ok) load();
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>
            </>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setAdding(true)} className="text-sm font-medium text-[var(--primary)] hover:underline">+ Ajouter un projet</button>
        <button type="button" onClick={() => setGithubOpen((o) => !o)} className="text-sm font-medium text-[var(--primary)] hover:underline">Importer depuis GitHub</button>
      </div>
      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter un projet">
        <form onSubmit={async (e) => { e.preventDefault(); const techList = parseTechList(form.technologiesUsed); const res = await apiPost("/api/candidates/projects", { name: form.name, description: form.description || null, projectUrl: toUrlOrNull(form.projectUrl), githubUrl: toUrlOrNull(form.githubUrl), thumbnailUrl: toUrlOrNull(form.thumbnailUrl), ...(techList.length > 0 ? { technologiesUsed: techList } : {}) }); if (res.ok) { setAdding(false); setForm({ name: "", description: "", projectUrl: "", githubUrl: "", thumbnailUrl: "", technologiesUsed: "" }); load(); toast.success("Projet ajouté"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
          <input placeholder="Nom du projet" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="ui-input w-full" rows={2} />
          <input placeholder="Technologies (ex. React, Node.js, séparées par des virgules)" value={form.technologiesUsed} onChange={(e) => setForm((f) => ({ ...f, technologiesUsed: e.target.value }))} className="ui-input w-full" />
          <input placeholder="URL projet" value={form.projectUrl} onChange={(e) => setForm((f) => ({ ...f, projectUrl: e.target.value }))} className="ui-input w-full" />
          <input placeholder="URL GitHub" value={form.githubUrl} onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))} className="ui-input w-full" />
          <input placeholder="URL image / miniature (optionnel)" value={form.thumbnailUrl} onChange={(e) => setForm((f) => ({ ...f, thumbnailUrl: e.target.value }))} className="ui-input w-full" />
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAdding(false)}>Annuler</Button><Button type="submit">Ajouter</Button></div>
        </form>
      </Dialog>
      <Dialog open={!!editingProjId} onOpenChange={(open) => !open && setEditingProjId(null)} title="Modifier le projet">
        {editingProjId && (
          <form onSubmit={async (e) => { e.preventDefault(); const techList = parseTechList(editForm.technologiesUsed); const res = await fetch(`/api/candidates/projects/${editingProjId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editForm.name, description: editForm.description || null, projectUrl: toUrlOrNull(editForm.projectUrl), githubUrl: toUrlOrNull(editForm.githubUrl), thumbnailUrl: toUrlOrNull(editForm.thumbnailUrl), ...(techList.length > 0 ? { technologiesUsed: techList } : {}) }) }); if (res.ok) { setEditingProjId(null); load(); toast.success("Modification enregistrée"); } else toast.error("Une erreur s'est produite. Réessayez."); }} className="space-y-2">
            <input placeholder="Nom du projet" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className="ui-input w-full" required />
            <textarea placeholder="Description" value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} className="ui-input w-full" rows={2} />
            <input placeholder="URL projet" value={editForm.projectUrl} onChange={(e) => setEditForm((f) => ({ ...f, projectUrl: e.target.value }))} className="ui-input w-full" />
            <input placeholder="URL GitHub" value={editForm.githubUrl} onChange={(e) => setEditForm((f) => ({ ...f, githubUrl: e.target.value }))} className="ui-input w-full" />
            <input placeholder="URL image / miniature (optionnel)" value={editForm.thumbnailUrl} onChange={(e) => setEditForm((f) => ({ ...f, thumbnailUrl: e.target.value }))} className="ui-input w-full" />
            <input placeholder="Technologies (séparées par des virgules)" value={editForm.technologiesUsed} onChange={(e) => setEditForm((f) => ({ ...f, technologiesUsed: e.target.value }))} className="ui-input w-full" />
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditingProjId(null)}>Annuler</Button><Button type="submit">Enregistrer</Button></div>
          </form>
        )}
      </Dialog>
      {githubOpen && (
        <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/60 p-4">
          <p className="text-sm font-medium text-[var(--foreground)]">Importer des dépôts GitHub</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              placeholder="Nom d’utilisateur GitHub"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), fetchGithubRepos())}
              className="ui-input max-w-[200px]"
            />
            <button type="button" onClick={fetchGithubRepos} disabled={githubLoading || !githubUsername.trim()} className="ui-btn-primary rounded-xl px-3 py-1.5 text-sm">
              {githubLoading ? "Chargement…" : "Charger les dépôts"}
            </button>
            <button type="button" onClick={() => { setGithubOpen(false); setGithubRepos([]); setGithubSelected(new Set()); }} className="ui-btn-secondary rounded-xl px-3 py-1.5 text-sm">Fermer</button>
          </div>
          {githubRepos.length > 0 && (
            <>
              <ul className="mt-3 max-h-48 overflow-auto space-y-1 rounded border border-[var(--border)] bg-[var(--background)] p-2">
                {githubRepos.map((r, i) => (
                  <li key={r.htmlUrl} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={githubSelected.has(i)} onChange={() => toggleGithubSelected(i)} className="rounded" />
                    <a href={r.htmlUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--primary)] hover:underline">{r.name}</a>
                    {r.description && <span className="truncate text-[var(--muted)]">{r.description}</span>}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={importGithubSelected} disabled={githubSelected.size === 0 || githubImporting} className="mt-2 ui-btn-primary rounded-xl px-3 py-1.5 text-sm">
                {githubImporting ? "Import…" : `Ajouter la sélection (${githubSelected.size})`}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
