"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";

type Recruiter = {
  id: string;
  firstName: string;
  lastName: string;
  subscriptionPlan: string | null;
  subscriptionStatus: string | null;
  subscriptionEndDate: string | null;
  cancelAtPeriodEnd: boolean | null;
  stripeSubscriptionId: string | null;
  monthlyContactLimit: number | null;
  contactsUsedThisMonth: number;
  user: { email: string | null };
};

type Stats = { plan: string | null; count: number }[];

const PLAN_LABELS: Record<string, string> = {
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

const STATUS_LABELS: Record<string, string> = {
  trial: "Essai",
  active: "Actif",
  past_due: "Paiement en retard",
  canceled: "Résilié",
  paused: "En pause",
};

export function AdminSubscriptionsClient() {
  const [recruiters, setRecruiters] = useState<Recruiter[]>([]);
  const [stats, setStats] = useState<Stats>([]);
  const [loading, setLoading] = useState(true);
  const [planFilter, setPlanFilter] = useState<string>("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (planFilter) params.set("plan", planFilter);
    fetch(`/api/admin/subscriptions?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setRecruiters(data.recruiters ?? []);
        setStats(data.stats ?? []);
      })
      .catch(() => setRecruiters([]))
      .finally(() => setLoading(false));
  }, [planFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Abonnements recruteurs</h2>
        <div className="flex gap-2">
          <Button variant={planFilter === "" ? "default" : "outline"} size="sm" onClick={() => setPlanFilter("")}>
            Tous
          </Button>
          {(["starter", "pro", "enterprise"] as const).map((p) => (
            <Button
              key={p}
              variant={planFilter === p ? "default" : "outline"}
              size="sm"
              onClick={() => setPlanFilter(p)}
            >
              {PLAN_LABELS[p]}
            </Button>
          ))}
        </div>
      </div>

      {stats.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {stats.map((s) => (
            <Card key={s.plan ?? "null"} className="rounded-2xl border-[var(--card-border)]">
              <CardContent className="p-4">
                <p className="text-2xl font-bold text-[var(--foreground)]">{s.count}</p>
                <p className="text-sm text-[var(--gray-500)]">{PLAN_LABELS[s.plan ?? "starter"] ?? s.plan}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {loading && recruiters.length === 0 ? (
        <div className="py-12 text-center text-sm text-[var(--gray-500)]">Chargement…</div>
      ) : recruiters.length === 0 ? (
        <Card className="rounded-2xl border-[var(--card-border)]">
          <CardContent className="py-12 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <p className="mt-2 font-medium text-[var(--foreground)]">Aucun recruteur</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Recruteur</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Email</th>
                <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Plan</th>
                <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Statut</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Fin / Contacts</th>
              </tr>
            </thead>
            <tbody>
              {recruiters.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border)]/50">
                  <td className="px-4 py-2.5">
                    <Link href={`/dashboard/admin/users?search=${encodeURIComponent(r.user?.email ?? "")}`} className="font-medium text-[var(--primary)] hover:underline">
                      {r.firstName} {r.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--gray-500)]">{r.user?.email ?? "—"}</td>
                  <td className="px-4 py-2.5 text-center">{PLAN_LABELS[r.subscriptionPlan ?? "starter"] ?? r.subscriptionPlan}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      r.subscriptionStatus === "active" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" :
                      r.subscriptionStatus === "past_due" ? "bg-[var(--status-error-bg)] text-[var(--status-error)]" :
                      "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    }`}>
                      {STATUS_LABELS[r.subscriptionStatus ?? ""] ?? r.subscriptionStatus ?? "—"}
                    </span>
                    {r.cancelAtPeriodEnd && <span className="ml-1 text-xs text-amber-600">(résiliation en cours)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-[var(--gray-500)]">
                    {r.subscriptionEndDate ? new Date(r.subscriptionEndDate).toLocaleDateString("fr-FR") : "—"}
                    {r.monthlyContactLimit != null && (
                      <span className="ml-2">· {r.contactsUsedThisMonth}/{r.monthlyContactLimit} contacts</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
