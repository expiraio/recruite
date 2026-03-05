"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import Link from "next/link";

type UserRow = {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  deletedAt: string | null;
  candidateProfile: { id: string; firstName: string; lastName: string } | null;
  recruiterProfile: { id: string; firstName: string; lastName: string } | null;
};

export function AdminUsersClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [acting, setActing] = useState<string | null>(null);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (includeDeleted) params.set("includeDeleted", "true");
    fetch(`/api/admin/users?${params}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setUsers)
      .finally(() => setLoading(false));
  }, [search, includeDeleted]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchUsers();
  }

  async function handleAction(userId: string, action: "deactivate" | "reactivate") {
    setActing(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) fetchUsers();
      else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setActing(null);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par email..."
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm w-64"
        />
        <button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          Rechercher
        </button>
        <label className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => setIncludeDeleted(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Inclure désactivés
        </label>
      </form>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Rôle</th>
                <th className="px-4 py-3 font-medium">Nom</th>
                <th className="px-4 py-3 font-medium">Créé</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border/50">
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    {(u.candidateProfile ?? u.recruiterProfile)
                      ? `${(u.candidateProfile ?? u.recruiterProfile)!.firstName} ${(u.candidateProfile ?? u.recruiterProfile)!.lastName}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">
                    {new Date(u.createdAt).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="px-4 py-3">
                    {u.deletedAt ? (
                      <span className="text-amber-600 dark:text-amber-400">Désactivé</span>
                    ) : (
                      <span className="text-green-600 dark:text-green-400">Actif</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.deletedAt ? (
                      <button
                        type="button"
                        onClick={() => handleAction(u.id, "reactivate")}
                        disabled={acting === u.id}
                        className="rounded border border-border px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-50"
                      >
                        {acting === u.id ? "…" : "Réactiver"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => confirm("Désactiver ce compte ?") && handleAction(u.id, "deactivate")}
                        disabled={acting === u.id}
                        className="rounded border border-destructive/50 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        {acting === u.id ? "…" : "Désactiver"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && users.length === 0 && (
        <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">Aucun utilisateur trouvé.</p>
      )}

      <p className="text-xs text-[var(--muted-foreground)]">
        <Link href="/dashboard/admin" className="underline hover:no-underline">Retour Admin</Link>
      </p>
    </div>
  );
}
