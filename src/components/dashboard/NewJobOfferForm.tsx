"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Briefcase, MapPin, Euro, Sparkles, Binoculars, FileText } from "lucide-react";
import { TIMEZONE_OPTIONS } from "@/lib/timezones";

type JobOfferTemplate = {
  id: string;
  name: string;
  title: string;
  description: string;
  location?: string;
  employmentType?: string;
  seniority?: string;
  workMode?: string;
  skillsKeywords?: string;
};

export function NewJobOfferForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [templates, setTemplates] = useState<JobOfferTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [seniority, setSeniority] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [skillsKeywords, setSkillsKeywords] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [benefits, setBenefits] = useState("");
  const [workStyle, setWorkStyle] = useState("");
  const [workEnvironment, setWorkEnvironment] = useState("");
  const [autonomyNeed, setAutonomyNeed] = useState("");
  const [workPace, setWorkPace] = useState("");
  const [scout, setScout] = useState(false);

  useEffect(() => {
    fetch("/api/recruiters/job-offer-templates")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => setTemplates([]));
  }, []);

  function applyTemplate(templateId: string) {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const t = templates.find((x) => x.id === templateId);
    if (!t) return;
    setTitle(t.title);
    setDescription(t.description);
    if (t.location != null) setLocation(t.location);
    if (t.employmentType != null) setEmploymentType(t.employmentType);
    if (t.seniority != null) setSeniority(t.seniority);
    if (t.workMode != null) setWorkMode(t.workMode);
    if (t.skillsKeywords != null) setSkillsKeywords(t.skillsKeywords);
  }

  async function handleSubmit(e: React.FormEvent, publish: boolean) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Titre et description requis");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/recruiters/job-offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          city: city.trim() || undefined,
          location: location.trim() || undefined,
          employmentType: employmentType.trim() || undefined,
          seniority: seniority.trim() || undefined,
          workMode: workMode || undefined,
          timezone: timezone.trim() || undefined,
          skillsKeywords: skillsKeywords.trim() || undefined,
          salaryMin: salaryMin ? parseInt(salaryMin, 10) : undefined,
          salaryMax: salaryMax ? parseInt(salaryMax, 10) : undefined,
          benefits: benefits.trim() || undefined,
          workStyle: workStyle || undefined,
          workEnvironment: workEnvironment || undefined,
          autonomyNeed: autonomyNeed || undefined,
          workPace: workPace || undefined,
          scout,
        }),
      });
      if (!res.ok) {
        toast.error("Erreur lors de la création");
        return;
      }
      const offer = await res.json();
      if (publish) {
        await fetch(`/api/recruiters/job-offers/${offer.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "published" }),
        });
        toast.success("Offre publiée");
      } else {
        toast.success("Offre enregistrée en brouillon");
      }
      router.push("/dashboard/offers");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none transition-all";
  const labelClass = "text-sm font-medium text-[var(--foreground)]";

  return (
    <Card className={`overflow-hidden rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] ${className}`}>
      <CardContent className="p-6 sm:p-8">
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-8">
          {/* Modèle optionnel */}
          {templates.length > 0 && (
            <section className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-4">
              <h2 className="flex items-center gap-2 border-l-2 border-[var(--primary)] pl-3 text-base font-semibold text-[var(--foreground)]">
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                Partir d&apos;un modèle
              </h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Choisissez un modèle pour préremplir le titre, la description et quelques champs.
              </p>
              <select
                value={selectedTemplateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="mt-3 w-full max-w-sm rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                <option value="">Créer une offre vide</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </section>
          )}
          {/* Poste */}
          <section>
            <h2 className="flex items-center gap-2 border-l-2 border-[var(--primary)] pl-3 text-base font-semibold text-[var(--foreground)]">
              <Briefcase className="h-4 w-4 text-[var(--primary)]" />
              Poste
            </h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label className={labelClass}>Titre du poste *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Développeur Full Stack"
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <Label className={labelClass}>Description *</Label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Décrivez le poste, les missions, le profil recherché…"
                  className={`${inputClass} min-h-[140px] resize-y`}
                  required
                />
              </div>
              <div>
                <Label className={labelClass}>Compétences clés recherchées</Label>
                <Input
                  value={skillsKeywords}
                  onChange={(e) => setSkillsKeywords(e.target.value)}
                  placeholder="Ex. React, TypeScript, Node.js (séparées par des virgules)"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">Permet de mieux matcher avec les profils candidats.</p>
              </div>
            </div>
          </section>

          {/* Lieu & conditions */}
          <section>
            <h2 className="flex items-center gap-2 border-l-2 border-[var(--primary)] pl-3 text-base font-semibold text-[var(--foreground)]">
              <MapPin className="h-4 w-4 text-[var(--primary)]" />
              Lieu & conditions
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label className={labelClass}>Ville</Label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex. Paris, Lyon"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">Ville principale pour la recherche et les filtres.</p>
              </div>
              <div>
                <Label className={labelClass}>Lieu</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Paris, télétravail…"
                  className={inputClass}
                />
              </div>
              <div>
                <Label className={labelClass}>Type de contrat</Label>
                <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="full_time">CDI</option>
                  <option value="part_time">Temps partiel</option>
                  <option value="contract">CDD / Mission</option>
                  <option value="internship">Stage</option>
                </select>
              </div>
              <div>
                <Label className={labelClass}>Séniorité</Label>
                <select value={seniority} onChange={(e) => setSeniority(e.target.value)} className={inputClass}>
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
                <Label className={labelClass}>Mode de travail</Label>
                <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="remote">Télétravail</option>
                  <option value="hybrid">Hybride</option>
                  <option value="onsite">Sur site</option>
                  <option value="flexible">Flexible</option>
                </select>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">Améliore le ciblage des candidats.</p>
              </div>
              <div>
                <Label className={labelClass}>Fuseau horaire ciblé</Label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass}>
                  <option value="">Aucun (tous fuseaux)</option>
                  {TIMEZONE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">Optionnel. Les candidats filtrant par ce fuseau verront l&apos;offre.</p>
              </div>
            </div>
          </section>

          {/* Rémunération & avantages */}
          <section>
            <h2 className="flex items-center gap-2 border-l-2 border-[var(--primary)] pl-3 text-base font-semibold text-[var(--foreground)]">
              <Euro className="h-4 w-4 text-[var(--primary)]" />
              Rémunération & avantages
            </h2>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className={labelClass}>Salaire min (K€ brut/an)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    placeholder="Ex. 40"
                    className={inputClass}
                  />
                </div>
                <div>
                  <Label className={labelClass}>Salaire max (K€ brut/an)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    placeholder="Ex. 55"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <Label className={labelClass}>Avantages</Label>
                <textarea
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="CE, télétravail, mutuelle, tickets restau…"
                  className={`${inputClass} min-h-[80px] resize-y`}
                />
              </div>
            </div>
          </section>

          {/* Contexte du poste — Match Réel */}
          <section>
            <h2 className="flex items-center gap-2 border-l-2 border-[var(--primary)] pl-3 text-base font-semibold text-[var(--foreground)]">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              Contexte du poste (Match Réel)
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Optionnel. Améliore le score de réussite prévisionnelle candidat / poste.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label className={labelClass}>Travail seul ou en équipe</Label>
                <select value={workStyle} onChange={(e) => setWorkStyle(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="solo">Plutôt seul</option>
                  <option value="team">Plutôt en équipe</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
              <div>
                <Label className={labelClass}>Environnement</Label>
                <select value={workEnvironment} onChange={(e) => setWorkEnvironment(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="startup">Startup / agilité</option>
                  <option value="structured">Structuré, processus</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
              <div>
                <Label className={labelClass}>Autonomie attendue</Label>
                <select value={autonomyNeed} onChange={(e) => setAutonomyNeed(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="high">Forte autonomie</option>
                  <option value="low">Cadre encadré</option>
                  <option value="balanced">Équilibré</option>
                </select>
              </div>
              <div>
                <Label className={labelClass}>Rythme</Label>
                <select value={workPace} onChange={(e) => setWorkPace(e.target.value)} className={inputClass}>
                  <option value="">—</option>
                  <option value="deep">Lent, en profondeur</option>
                  <option value="fast">Fast-paced, multitâche</option>
                  <option value="balanced">Les deux</option>
                </select>
              </div>
            </div>
          </section>

          {/* Badge Scout */}
          <section className="rounded-lg border border-[var(--border)] bg-[var(--accent-teal-bg)]/20 p-4">
            <h2 className="flex items-center gap-2 border-l-2 border-[var(--accent-teal)] pl-3 text-base font-semibold text-[var(--foreground)]">
              <Binoculars className="h-4 w-4 text-[var(--accent-teal)]" />
              Badge Scout
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Si activé, l&apos;offre affichera un badge « Scout » côté candidats (offre repérée — profil particulièrement recherché).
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
          </section>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-6">
            <Button type="submit" variant="outline" disabled={saving} className="rounded-full">
              {saving ? "…" : "Enregistrer en brouillon"}
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, true)}
              className="gap-2 rounded-full"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? "…" : "Publier l'offre"}
            </Button>
            <Button variant="ghost" asChild className="rounded-full">
              <Link href="/dashboard/offers">Annuler</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
