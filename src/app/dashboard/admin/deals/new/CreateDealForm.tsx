"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextDescription } from "@/components/ui/rich-text-description";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const CATEGORY_OPTIONS = [
  { value: "formation", label: "Formation" },
  { value: "outils", label: "Outils" },
  { value: "coaching", label: "Coaching" },
  { value: "autre", label: "Autre" },
];

const AUDIENCE_OPTIONS = [
  { value: "both", label: "Candidats & recruteurs" },
  { value: "candidate", label: "Candidats" },
  { value: "recruiter", label: "Recruteurs" },
];

type FormState = {
  title: string;
  partnerName: string;
  description: string;
  category: "formation" | "outils" | "coaching" | "autre";
  audience: "candidate" | "recruiter" | "both";
  discountLabel: string;
  ctaLabel: string;
  url: string;
  validUntil: string;
  displayOrder: number;
  active: boolean;
};

const initialForm: FormState = {
  title: "",
  partnerName: "",
  description: "",
  category: "autre",
  audience: "both",
  discountLabel: "",
  ctaLabel: "Voir l'offre",
  url: "",
  validUntil: "",
  displayOrder: 0,
  active: true,
};

export function CreateDealForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.partnerName.trim() || !form.ctaLabel.trim() || !form.url.trim()) {
      toast.error("Titre, partenaire, libellé CTA et URL sont requis.");
      return;
    }
    try {
      new URL(form.url);
    } catch {
      toast.error("URL invalide.");
      return;
    }
    setSubmitting(true);
    fetch("/api/admin/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title.trim(),
        partnerName: form.partnerName.trim(),
        description: form.description.trim(),
        category: form.category,
        audience: form.audience,
        discountLabel: form.discountLabel.trim() || null,
        ctaLabel: form.ctaLabel.trim(),
        url: form.url.trim(),
        validUntil: form.validUntil || null,
        displayOrder: form.displayOrder,
        active: form.active,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Deal créé.");
        router.push("/dashboard/admin/deals");
      })
      .catch(() => toast.error("Erreur"))
      .finally(() => setSubmitting(false));
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg">Nouveau deal membre</CardTitle>
        <p className="text-sm text-[var(--muted-foreground)]">
          Renseignez les champs ci-dessous pour ajouter une offre partenaire aux Deals membres.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title">Titre *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex. Formation tests automatisés"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partnerName">Partenaire *</Label>
              <Input
                id="partnerName"
                value={form.partnerName}
                onChange={(e) => setForm((f) => ({ ...f, partnerName: e.target.value }))}
                placeholder="Ex. Partner Academy"
              />
            </div>
          </div>
          <div className="space-y-2">
            <RichTextDescription
              id="description"
              label="Description"
              value={form.description}
              onChange={(v) => setForm((f) => ({ ...f, description: v }))}
              placeholder="Description de l'offre"
              minRows={4}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Catégorie</Label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as FormState["category"] }))}
                className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                {CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="audience">Public</Label>
              <select
                id="audience"
                value={form.audience}
                onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as FormState["audience"] }))}
                className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                {AUDIENCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="discountLabel">Libellé réduction</Label>
              <Input
                id="discountLabel"
                value={form.discountLabel}
                onChange={(e) => setForm((f) => ({ ...f, discountLabel: e.target.value }))}
                placeholder="Ex. -30 %"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ctaLabel">Libellé CTA *</Label>
              <Input
                id="ctaLabel"
                value={form.ctaLabel}
                onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                placeholder="Ex. Voir l'offre"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="url">URL du deal *</Label>
            <Input
              id="url"
              type="url"
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              placeholder="https://..."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="validUntil">Valide jusqu&apos;au (date)</Label>
              <Input
                id="validUntil"
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="displayOrder">Ordre d&apos;affichage</Label>
              <Input
                id="displayOrder"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: parseInt(e.target.value, 10) || 0 }))}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="active"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 rounded border-[var(--input)]"
            />
            <Label htmlFor="active">Actif (visible sur la page Deals membres)</Label>
          </div>
          <div className="flex flex-wrap gap-2 pt-4">
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Créer le deal
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/dashboard/admin/deals" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Retour à la liste
              </Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
