"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type JobOffer = { id: string; title: string };

export default function NewBountyPage() {
  const router = useRouter();
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    jobOfferId: "",
    title: "",
    description: "",
    rewardCents: "",
    deadline: "",
  });

  useEffect(() => {
    fetch("/api/recruiters/job-offers")
      .then((r) => r.ok ? r.json() : [])
      .then((list: { id: string; title: string }[]) => setOffers(list))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const reward = Math.round(parseFloat(form.rewardCents) * 100);
    if (!form.title.trim()) {
      setError("Le titre est requis.");
      return;
    }
    if (Number.isNaN(reward) || reward < 1000) {
      setError("La récompense doit être d'au moins 10 €.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recruiters/bounties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobOfferId: form.jobOfferId || undefined,
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          rewardCents: reward,
          deadline: form.deadline ? new Date(form.deadline).toISOString() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Erreur lors de la création");
        return;
      }
      router.push(`/dashboard/bounties/${data.id}`);
    } catch {
      setError("Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/bounties" className="rounded-lg p-2 text-[var(--gray-600)] hover:bg-[var(--gray-100)]">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Nouveau bounty</h1>
          <p className="text-[var(--gray-600)]">Définissez la récompense et le délai pour ce recrutement.</p>
        </div>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Détails du bounty</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="jobOfferId">Offre associée (optionnel)</Label>
              <select
                id="jobOfferId"
                className="mt-1 w-full rounded-md border border-[var(--gray-300)] bg-white px-3 py-2 text-[var(--foreground)]"
                value={form.jobOfferId}
                onChange={(e) => setForm((f) => ({ ...f, jobOfferId: e.target.value }))}
              >
                <option value="">— Aucune —</option>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="title">Titre du bounty *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="ex. Dev Senior React – Urgent"
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Description (optionnel)</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Contexte, profil recherché..."
                className="mt-1 min-h-[80px]"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="rewardCents">Récompense (€) *</Label>
              <Input
                id="rewardCents"
                type="number"
                min={10}
                step={1}
                value={form.rewardCents}
                onChange={(e) => setForm((f) => ({ ...f, rewardCents: e.target.value }))}
                placeholder="ex. 1500"
                className="mt-1"
                required
              />
              <p className="mt-1 text-xs text-[var(--gray-500)]">Minimum 10 €. Versée au scout si le candidat est embauché.</p>
            </div>
            <div>
              <Label htmlFor="deadline">Date limite (optionnel)</Label>
              <Input
                id="deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                className="mt-1"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={loading} className="gap-2">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Créer le bounty
              </Button>
              <Link href="/dashboard/bounties">
                <Button type="button" variant="outline">Annuler</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
