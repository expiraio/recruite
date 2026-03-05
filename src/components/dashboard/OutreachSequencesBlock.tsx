"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Plus, Mail, Trash2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

type SequenceSummary = {
  id: string;
  name: string;
  jobOfferId: string | null;
  jobOffer: { id: string; title: string; companyName: string | null } | null;
  createdAt: string;
  updatedAt: string;
  stepCount: number;
  recipientCount: number;
};

export function OutreachSequencesBlock({ className = "" }: { className?: string }) {
  const [sequences, setSequences] = useState<SequenceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchSequences = useCallback(() => {
    setLoading(true);
    fetch("/api/recruiters/outreach-sequences")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSequences(Array.isArray(data) ? data : []))
      .catch(() => setSequences([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchSequences();
  }, [fetchSequences]);

  async function createSequence() {
    const name = newName.trim();
    if (!name) {
      toast.error("Nom de la séquence requis");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/recruiters/outreach-sequences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const created = await res.json();
        setSequences((prev) => [created, ...prev]);
        setNewName("");
        toast.success("Séquence créée");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setCreating(false);
    }
  }

  async function deleteSequence(id: string, name: string) {
    if (!confirm(`Supprimer la séquence « ${name} » ? Les destinataires et étapes seront supprimés.`)) return;
    try {
      const res = await fetch(`/api/recruiters/outreach-sequences/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSequences((prev) => prev.filter((s) => s.id !== id));
        toast.success("Séquence supprimée");
      } else {
        toast.error("Une erreur s'est produite. Réessayez.");
      }
    } catch {
      toast.error("Une erreur s'est produite. Réessayez.");
    }
  }

  return (
    <div className={className}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          type="text"
          placeholder="Ex. Relance postes tech, Candidats non répondu..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createSequence()}
          className="h-9 w-64 max-w-full rounded-lg border-[var(--input)] bg-background text-sm sm:w-80"
          aria-label="Nom de la nouvelle séquence"
        />
        <Button type="button" size="sm" onClick={createSequence} disabled={creating || !newName.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          {creating ? "Création…" : "Créer une séquence"}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="h-24 animate-pulse rounded-xl bg-[var(--muted)]" />
          <span className="sr-only">Chargement des séquences…</span>
        </div>
      ) : sequences.length === 0 ? (
        <Card className="rounded-xl border-[var(--border)]">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
              <Mail className="h-8 w-8" />
            </div>
            <p className="mt-5 text-lg font-semibold text-[var(--foreground)]">Aucune séquence pour le moment</p>
            <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
              Créez une séquence ci-dessus, puis ouvrez-la pour ajouter des étapes (emails avec délai) et des destinataires depuis les fiches candidats (<strong>Séquences</strong> → « Ajouter à une séquence »).
            </p>
            <Link href="/dashboard" className="mt-6">
              <Button variant="outline" size="sm" className="rounded-lg">Retour au tableau de bord</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {sequences.map((seq) => (
            <li
              key={seq.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4"
            >
              <Link
                href={`/dashboard/outreach-sequences/${seq.id}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-90"
              >
                <Mail className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-[var(--foreground)]">{seq.name}</span>
                  {seq.jobOffer && (
                    <span className="ml-2 text-sm text-[var(--muted-foreground)]">
                      — {seq.jobOffer.title}
                      {seq.jobOffer.companyName ? ` (${seq.jobOffer.companyName})` : ""}
                    </span>
                  )}
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {seq.stepCount} étape(s) · {seq.recipientCount} destinataire(s)
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-destructive hover:text-destructive shrink-0"
                onClick={(e) => {
                  e.preventDefault();
                  deleteSequence(seq.id, seq.name);
                }}
                aria-label="Supprimer la séquence"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
