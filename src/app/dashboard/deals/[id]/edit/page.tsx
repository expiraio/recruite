"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextDescription } from "@/components/ui/rich-text-description";
import { BackLink } from "@/components/dashboard/BackLink";
import { Save, Trash2, Loader2 } from "lucide-react";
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
};

export default function EditDealPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [form, setForm] = useState<FormState>(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/deals/${id}?forEdit=1`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error || !data.deal) {
          toast.error(data.error ?? "Deal introuvable.");
          router.replace("/dashboard/deals");
          return;
        }
        const d = data.deal;
        setForm({
          title: d.title ?? "",
          partnerName: d.partnerName ?? "",
          description: d.description ?? "",
          category: d.category ?? "autre",
          audience: d.audience ?? "both",
          discountLabel: d.discountLabel ?? "",
          ctaLabel: d.ctaLabel ?? "Voir l'offre",
          url: d.url ?? "",
          validUntil: d.validUntil ? d.validUntil.slice(0, 10) : "",
          displayOrder: typeof d.displayOrder === "number" ? d.displayOrder : 0,
        });
        setStatus(d.status ?? null);
      })
      .catch(() => {
        toast.error("Erreur au chargement.");
        router.replace("/dashboard/deals");
      })
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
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
    fetch(`/api/deals/${id}`, {
      method: "PATCH",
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
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Modifications enregistrées. Un administrateur devra les approuver.");
        router.push("/dashboard/deals");
      })
      .catch(() => toast.error("Erreur lors de l'enregistrement"))
      .finally(() => setSubmitting(false));
  };

  const handleDelete = () => {
    if (!id || status !== "pending") return;
    if (!confirm("Supprimer cette proposition ? Elle ne pourra pas être récupérée.")) return;
    setDeleting(true);
    fetch(`/api/deals/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Proposition supprimée.");
        router.push("/dashboard/deals/propose");
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."))
      .finally(() => setDeleting(false));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <nav className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
          <Link href="/dashboard" className="transition-colors hover:text-[var(--foreground)]">Dashboard</Link>
          <ChevronDown className="h-4 w-4 -rotate-90 shrink-0" aria-hidden />
          <Link href="/dashboard/deals" className="transition-colors hover:text-[var(--foreground)]">Deals membres</Link>
          <ChevronDown className="h-4 w-4 -rotate-90 shrink-0" aria-hidden />
          <span className="font-medium text-[var(--foreground)]">Modifier</span>
        </nav>
        <div className="h-10 w-48 rounded-lg border border-[var(--border)] bg-[var(--card)] animate-pulse" />
        <Card className="max-w-2xl overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader className="border-b border-[var(--border)]">
            <div className="h-6 w-32 rounded bg-[var(--muted)] animate-pulse" />
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-4 w-20 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-[var(--muted)] animate-pulse" />
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <div className="h-10 w-28 rounded-lg bg-[var(--muted)] animate-pulse" />
              <div className="h-10 w-24 rounded-lg bg-[var(--muted)]/70 animate-pulse" />
            </div>
          </CardContent>
        </Card>
        <span className="sr-only" role="status" aria-live="polite">Chargement du deal…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/deals" label="Retour aux deals" />
      <Card className="max-w-2xl overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Modifier la proposition</CardTitle>
          <p className="text-sm text-[var(--muted-foreground)]">
            Après enregistrement, un administrateur devra approuver à nouveau la modification.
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
                <Label htmlFor="audience">Public cible</Label>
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
                <Label htmlFor="ctaLabel">Libellé du bouton *</Label>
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
            <div className="flex flex-wrap items-center gap-2 pt-4">
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Enregistrer les modifications
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/dashboard/deals" className="gap-2">
                  Annuler
                </Link>
              </Button>
              {status === "pending" && (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Supprimer la proposition
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
