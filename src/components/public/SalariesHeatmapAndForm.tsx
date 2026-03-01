"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const SENIORITY_OPTIONS = [
  { value: "junior", label: "Junior" },
  { value: "entry", label: "Débutant" },
  { value: "associate", label: "Associé" },
  { value: "mid_senior", label: "Confirmé / Senior" },
  { value: "director", label: "Directeur" },
  { value: "executive", label: "Direction" },
];

type Bucket = {
  jobTitle: string;
  location: string;
  seniority: string;
  avgMin: number | null;
  avgMax: number | null;
  min: number | null;
  max: number | null;
  count: number;
};

export function SalariesHeatmapAndForm() {
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [contributing, setContributing] = useState(false);
  const [form, setForm] = useState({
    jobTitle: "",
    location: "",
    seniority: "mid_senior",
    salaryMin: "",
    salaryMax: "",
  });

  useEffect(() => {
    fetch("/api/salaries/heatmap?limit=30")
      .then((r) => r.json())
      .then((data) => setBuckets(data.buckets ?? []))
      .catch(() => setBuckets([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const min = parseInt(form.salaryMin, 10);
    const max = parseInt(form.salaryMax, 10);
    if (!form.jobTitle.trim() || !form.location.trim() || !form.salaryMin || !form.salaryMax || min > max) {
      toast.error("Vérifiez les champs (min ≤ max).");
      return;
    }
    setContributing(true);
    try {
      const res = await fetch("/api/salaries/contribute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: form.jobTitle.trim(),
          location: form.location.trim(),
          seniority: form.seniority,
          salaryMin: min,
          salaryMax: max,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("Merci ! Votre contribution a été enregistrée (anonyme).");
        setForm((f) => ({ ...f, salaryMin: "", salaryMax: "" }));
        const listRes = await fetch("/api/salaries/heatmap?limit=30");
        const listData = await listRes.json().catch(() => ({}));
        setBuckets(listData.buckets ?? []);
      } else {
        toast.error(data?.error ?? "Erreur lors de l'envoi");
      }
    } finally {
      setContributing(false);
    }
  }

  return (
    <div className="mt-10 space-y-8">
      <Card className="overflow-hidden rounded-2xl border-[var(--gray-200)]">
        <CardContent className="pt-6">
          <h2 className="font-semibold text-[var(--foreground)]">Contribuer (anonyme)</h2>
          <p className="mt-1 text-sm text-[var(--gray-500)]">
            Ajoutez une fourchette salariale pour votre métier, ville et niveau. Les données sont agrégées et anonymes.
          </p>
          <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              placeholder="Métier (ex. Data Engineer)"
              value={form.jobTitle}
              onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))}
              className="rounded-lg border-[var(--input)]"
            />
            <Input
              placeholder="Ville (ex. Paris)"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="rounded-lg border-[var(--input)]"
            />
            <select
              value={form.seniority}
              onChange={(e) => setForm((f) => ({ ...f, seniority: e.target.value }))}
              className="flex h-10 rounded-lg border border-[var(--input)] bg-background px-3 text-sm"
            >
              {SENIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <Input
              type="number"
              placeholder="Min (K€)"
              value={form.salaryMin}
              onChange={(e) => setForm((f) => ({ ...f, salaryMin: e.target.value }))}
              min={20}
              max={500}
              className="rounded-lg border-[var(--input)]"
            />
            <Input
              type="number"
              placeholder="Max (K€)"
              value={form.salaryMax}
              onChange={(e) => setForm((f) => ({ ...f, salaryMax: e.target.value }))}
              min={20}
              max={500}
              className="rounded-lg border-[var(--input)]"
            />
            <div className="sm:col-span-2 lg:col-span-1">
              <Button type="submit" disabled={contributing} className="w-full rounded-lg">
                {contributing ? "Envoi…" : "Contribuer"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-2xl border-[var(--gray-200)]">
        <CardContent className="pt-6">
          <h2 className="font-semibold text-[var(--foreground)]">Fourchettes publiées</h2>
          <p className="mt-1 text-sm text-[var(--gray-500)]">
            Moyennes et fourchettes par métier, ville et séniorité (K€ brut annuel). Basé sur les contributions anonymes.
          </p>
          {loading ? (
            <p className="mt-4 text-sm text-[var(--gray-500)]">Chargement…</p>
          ) : buckets.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--gray-500)]">
              Aucune donnée pour le moment. Soyez le premier à contribuer ci-dessus.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                    <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Métier</th>
                    <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Ville</th>
                    <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Niveau</th>
                    <th className="px-4 py-3 text-right font-medium text-[var(--foreground)]">Fourchette (K€)</th>
                    <th className="px-4 py-3 text-right font-medium text-[var(--foreground)]">Contributions</th>
                  </tr>
                </thead>
                <tbody>
                  {buckets.map((b, i) => (
                    <tr key={i} className="border-b border-[var(--border)]/50 last:border-b-0">
                      <td className="px-4 py-2.5 text-[var(--foreground)]">{b.jobTitle}</td>
                      <td className="px-4 py-2.5 text-[var(--gray-600)]">{b.location}</td>
                      <td className="px-4 py-2.5 text-[var(--gray-600)]">
                        {SENIORITY_OPTIONS.find((o) => o.value === b.seniority)?.label ?? b.seniority}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-[var(--foreground)]">
                        {b.avgMin != null && b.avgMax != null ? `${b.avgMin}–${b.avgMax}` : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--gray-500)]">{b.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
