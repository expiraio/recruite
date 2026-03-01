"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Users, Trash2, Plus, Code2, FileText, Binoculars, HelpCircle } from "lucide-react";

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
  skillsKeywords: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  benefits: string | null;
  status: string;
  workStyle?: string | null;
  workEnvironment?: string | null;
  autonomyNeed?: string | null;
  workPace?: string | null;
  scout?: boolean;
  screeningQuestions?: Array<{ id: string; text: string; type: "yes_no" | "multiple_choice"; options?: string[]; knockoutValues: string[] }> | null;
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
  className = "",
}: {
  offer: Offer;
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
  const [skillsKeywords, setSkillsKeywords] = useState(offer.skillsKeywords ?? "");
  const [salaryMin, setSalaryMin] = useState(offer.salaryMin != null ? String(offer.salaryMin) : "");
  const [salaryMax, setSalaryMax] = useState(offer.salaryMax != null ? String(offer.salaryMax) : "");
  const [benefits, setBenefits] = useState(offer.benefits ?? "");
  const [workStyle, setWorkStyle] = useState(offer.workStyle ?? "");
  const [workEnvironment, setWorkEnvironment] = useState(offer.workEnvironment ?? "");
  const [autonomyNeed, setAutonomyNeed] = useState(offer.autonomyNeed ?? "");
  const [workPace, setWorkPace] = useState(offer.workPace ?? "");
  const [scout, setScout] = useState(!!offer.scout);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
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
    mission: { id: string; title: string };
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
          skillsKeywords: skillsKeywords.trim() || null,
          salaryMin: salaryMin ? parseInt(salaryMin, 10) : null,
          salaryMax: salaryMax ? parseInt(salaryMax, 10) : null,
          benefits: benefits.trim() || null,
          workStyle: workStyle || null,
          workEnvironment: workEnvironment || null,
          autonomyNeed: autonomyNeed || null,
          workPace: workPace || null,
          scout,
          screeningQuestions: screeningQuestions.length > 0 ? screeningQuestions : null,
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
      } else toast.error("Erreur");
    } finally {
      setSaving(false);
    }
  }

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
        toast.error(data?.error ?? "Erreur");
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
    } else toast.error("Erreur");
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
        toast.error(data?.error ?? "Erreur");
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
        } else toast.error("Erreur");
      } else {
        const res = await fetch(`/api/recruiters/job-offers/${offer.id}/missions/${missionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "closed" }),
        });
        if (res.ok) {
          setMissions((prev) => prev.map((m) => (m.id === missionId ? { ...m, status: "closed" } : m)));
          toast.success("Mission fermée");
        } else toast.error("Erreur");
      }
    } catch {
      toast.error("Erreur");
    }
  }

  return (
    <>
    <Card className={`card-linkedin ${className}`}>
      <CardContent className="pt-6">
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
              <p className="mt-0.5 text-sm text-muted-foreground">Améliore le ciblage des candidats</p>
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
            <p className="mt-0.5 text-sm text-muted-foreground">Permet de mieux matcher avec les profils candidats</p>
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
              <Users className="h-4 w-4" />
              Équipe qui recrute (Team Preview)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Présentez le manager et les futurs collègues. Visible sur la fiche offre pour les candidats.
            </p>
            {teamLoading ? (
              <p className="mt-3 text-sm text-muted-foreground">Chargement…</p>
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
              <p className="mt-3 text-sm text-muted-foreground">Chargement…</p>
            ) : (
              <>
                {missions.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {missions.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)]/50 bg-background px-3 py-2 text-sm">
                        <span>
                          <strong>{m.title}</strong> — {(m.rewardCents / 100).toFixed(0)} € · {m.estimatedHours} h · {m.status}
                          {m._count != null && <span className="ml-2 text-muted-foreground">({m._count.submissions} rendus)</span>}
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
            <Button variant="ghost" asChild>
              <Link href="/dashboard/offers">Annuler</Link>
            </Button>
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
        }
      }}
      title={submissionsData?.mission?.title ?? "Rendus de la mission"}
      className="max-w-2xl"
    >
      {submissionsLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des rendus…</p>
      ) : submissionsData && submissionsData.submissions.length > 0 ? (
        <ul className="space-y-4">
          {submissionsData.submissions.map((s) => (
            <li key={s.id} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[var(--foreground)]">
                  {s.candidate.firstName} {s.candidate.lastName}
                  {s.candidate.currentTitle && (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">— {s.candidate.currentTitle}</span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(s.createdAt).toLocaleString("fr-FR")} · {s.status}
                </span>
              </div>
              {s.content && (
                <div className="mt-3 rounded border border-[var(--border)]/50 bg-background p-3 text-sm whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                  {s.content}
                </div>
              )}
              {s.recruiterFeedback && (
                <p className="mt-2 text-xs text-muted-foreground">
                  <strong>Feedback recruteur :</strong> {s.recruiterFeedback}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : submissionsData ? (
        <p className="text-sm text-muted-foreground">Aucun rendu pour cette mission.</p>
      ) : null}
    </Dialog>
  </>
  );
}
