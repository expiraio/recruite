"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type LogRow = {
  id: string;
  userId: string | null;
  userEmail: string | null;
  action: string;
  actionLabel: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
};

export function AdminActivityClient() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (actionFilter) params.set("action", actionFilter);
    fetch(`/api/admin/audit-logs?${params}`)
      .then((r) => (r.ok ? r.json() : { logs: [], total: 0, totalPages: 0 }))
      .then((data) => {
        setLogs(data.logs ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 0);
      })
      .finally(() => setLoading(false));
  }, [page, actionFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-[var(--muted-foreground)]">Action :</span>
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
            className="rounded border border-border bg-background px-2 py-1.5 text-sm"
          >
            <option value="">Toutes</option>
            <option value="login_success">Connexion réussie</option>
            <option value="login_failure">Échec connexion</option>
            <option value="login_locked">Compte verrouillé</option>
            <option value="password_reset_request">Demande réinit. MDP</option>
            <option value="password_reset_confirm">Réinit. MDP</option>
            <option value="account_delete_request">Suppression compte</option>
            <option value="register_candidate">Inscription candidat</option>
            <option value="register_recruiter">Inscription recruteur</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Action</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Utilisateur</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                      Aucun événement
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id} className="hover:bg-muted/20">
                      <td className="px-4 py-2.5 text-[var(--muted-foreground)]">
                        {new Date(l.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "medium" })}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{l.actionLabel}</td>
                      <td className="px-4 py-2.5 text-[var(--muted-foreground)]">{l.userEmail ?? "—"}</td>
                      <td className="px-4 py-2.5 text-[var(--muted-foreground)]">{l.ip ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <p className="text-[var(--muted-foreground)]">
                {total} événement(s) · page {page} / {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded border border-border px-3 py-1.5 disabled:opacity-50"
                >
                  Précédent
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded border border-border px-3 py-1.5 disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <Link href="/dashboard/admin" className="inline-block text-sm font-medium text-primary underline hover:no-underline">
        Retour Admin
      </Link>
    </div>
  );
}
