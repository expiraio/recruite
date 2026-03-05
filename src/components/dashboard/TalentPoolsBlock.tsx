"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Plus, Users, Trash2, Pencil, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

type PoolSummary = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
};

type MemberItem = {
  id: string;
  candidateId: string;
  addedAt: string;
  candidate: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    currentTitle: string | null;
  };
};

export function TalentPoolsBlock({ className = "" }: { className?: string }) {
  const [pools, setPools] = useState<PoolSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPoolId, setSelectedPoolId] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  const fetchPools = useCallback(() => {
    setLoading(true);
    fetch("/api/recruiters/talent-pools")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setPools(Array.isArray(data) ? data : []))
      .catch(() => setPools([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  useEffect(() => {
    if (!selectedPoolId) {
      setMembers([]);
      return;
    }
    setMembersLoading(true);
    fetch(`/api/recruiters/talent-pools/${selectedPoolId}/members`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setMembers(Array.isArray(data) ? data : []))
      .catch(() => setMembers([]))
      .finally(() => setMembersLoading(false));
  }, [selectedPoolId]);

  async function createPool() {
    const name = newName.trim();
    if (!name) {
      toast.error("Nom du vivier requis");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/recruiters/talent-pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const created = await res.json();
        setPools((prev) => [created, ...prev]);
        setNewName("");
        setSelectedPoolId(created.id);
        toast.success("Vivier créé");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setCreating(false);
    }
  }

  async function updatePoolName(poolId: string) {
    const name = editName.trim();
    if (!name) return;
    try {
      const res = await fetch(`/api/recruiters/talent-pools/${poolId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPools((prev) => prev.map((p) => (p.id === poolId ? updated : p)));
        setEditingId(null);
        setEditName("");
        toast.success("Vivier mis à jour");
      } else {
        toast.error("Une erreur s'est produite. Réessayez.");
      }
    } catch {
      toast.error("Une erreur s'est produite. Réessayez.");
    }
  }

  async function deletePool(poolId: string) {
    if (!confirm("Supprimer ce vivier ? Les candidats ne seront pas supprimés.")) return;
    try {
      const res = await fetch(`/api/recruiters/talent-pools/${poolId}`, { method: "DELETE" });
      if (res.ok) {
        setPools((prev) => prev.filter((p) => p.id !== poolId));
        if (selectedPoolId === poolId) setSelectedPoolId(null);
        toast.success("Vivier supprimé");
      } else {
        toast.error("Une erreur s'est produite. Réessayez.");
      }
    } catch {
      toast.error("Une erreur s'est produite. Réessayez.");
    }
  }

  async function removeMember(candidateId: string) {
    if (!selectedPoolId) return;
    setRemovingMemberId(candidateId);
    try {
      const res = await fetch(
        `/api/recruiters/talent-pools/${selectedPoolId}/members/${candidateId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setMembers((prev) => prev.filter((m) => m.candidateId !== candidateId));
        setPools((prev) =>
          prev.map((p) =>
            p.id === selectedPoolId ? { ...p, memberCount: Math.max(0, p.memberCount - 1) } : p
          )
        );
        toast.success("Candidat retiré du vivier");
      } else {
        toast.error("Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setRemovingMemberId(null);
    }
  }

  const selectedPool = pools.find((p) => p.id === selectedPoolId);

  return (
    <div className={className}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          type="text"
          placeholder="Ex. Développeurs React, Candidats Paris..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createPool()}
          className="h-9 w-64 max-w-full rounded-lg border-[var(--input)] bg-background text-sm sm:w-72"
          aria-label="Nom du nouveau vivier"
        />
        <Button type="button" size="sm" onClick={createPool} disabled={creating || !newName.trim()} aria-busy={creating}>
          <Plus className="h-4 w-4 mr-1" />
          {creating ? <span role="status">Création…</span> : "Créer un vivier"}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="h-24 animate-pulse rounded-xl bg-[var(--muted)]" />
          <span className="sr-only">Chargement des viviers…</span>
        </div>
      ) : pools.length === 0 ? (
        <Card className="rounded-xl border-[var(--border)]">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
              <Users className="h-8 w-8" />
            </div>
            <p className="mt-5 text-lg font-semibold text-[var(--foreground)]">Aucun vivier pour le moment</p>
            <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
              Créez votre premier vivier ci-dessus (ex. « Développeurs React », « Paris »). Ensuite, sur chaque fiche candidat, utilisez <strong>Viviers</strong> → « Ajouter à un vivier » pour y ajouter des candidats.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/dashboard/search">
                <Button size="sm" className="rounded-lg">Rechercher des candidats</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline" size="sm" className="rounded-lg">Retour au tableau de bord</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="rounded-xl border-[var(--border)]">
            <CardHeader className="pb-2">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">Vos viviers</h2>
            </CardHeader>
            <CardContent className="space-y-1">
              {pools.map((pool) => (
                <div
                  key={pool.id}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                    selectedPoolId === pool.id ? "bg-[var(--muted)]" : "hover:bg-[var(--muted)]/50"
                  }`}
                >
                  {editingId === pool.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 flex-1 rounded border border-input bg-background px-2 text-sm"
                        autoFocus
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => updatePoolName(pool.id)}
                      >
                        OK
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditingId(null); setEditName(""); }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedPoolId(pool.id)}
                        className="flex flex-1 items-center gap-2 text-left"
                      >
                        <Users className="h-4 w-4 text-[var(--muted-foreground)]" />
                        <span className="font-medium">{pool.name}</span>
                        <span className="text-[var(--muted-foreground)]">({pool.memberCount})</span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => { setEditingId(pool.id); setEditName(pool.name); }}
                        aria-label="Renommer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        onClick={() => deletePool(pool.id)}
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-[var(--border)]">
            <CardHeader className="pb-2">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">
                {selectedPool ? selectedPool.name : "Sélectionnez un vivier"}
              </h2>
              {selectedPool && (
                <p className="text-xs text-[var(--muted-foreground)]">
                  {selectedPool.memberCount} candidat(s). Ajoutez des candidats depuis leur fiche profil (« Ajouter à un vivier »).
                </p>
              )}
            </CardHeader>
            <CardContent>
              {!selectedPoolId ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Cliquez sur un vivier à gauche pour afficher ses membres. Lien direct vers chaque profil et retrait du vivier depuis ici.
                </p>
              ) : membersLoading ? (
                <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
              ) : members.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Aucun candidat dans ce vivier. Sur un <Link href="/dashboard/search" className="text-[var(--primary)] underline">profil candidat</Link>, ouvrez <strong>Viviers</strong> puis « Ajouter à un vivier » et choisissez « {selectedPool?.name} ».
                  </p>
                  <Link href="/dashboard/search">
                    <Button size="sm" className="rounded-lg">Rechercher des candidats</Button>
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2">
                  {members.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)]/50 bg-[var(--muted)]/20 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-medium">
                          {[m.candidate.firstName, m.candidate.lastName].filter(Boolean).join(" ") || "Candidat"}
                        </span>
                        {m.candidate.currentTitle && (
                          <span className="ml-2 text-[var(--muted-foreground)]">
                            — {m.candidate.currentTitle}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button asChild variant="ghost" size="sm" className="h-8">
                          <Link href={`/dashboard/candidates/${m.candidateId}`}>
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          onClick={() => removeMember(m.candidateId)}
                          disabled={removingMemberId === m.candidateId}
                          aria-label="Retirer du vivier"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
