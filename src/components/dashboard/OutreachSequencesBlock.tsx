"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Plus, Mail, Trash2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
        toast.error(data.error ?? "Erreur");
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
        toast.error("Erreur");
      }
    } catch {
      toast.error("Erreur");
    }
  }

  return (
    <div className={className}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Nom de la nouvelle séquence"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createSequence()}
          className="h-9 w-64 rounded-md border border-[var(--input)] bg-background px-3 text-sm"
        />
        <Button type="button" size="sm" onClick={createSequence} disabled={creating || !newName.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          {creating ? "Création…" : "Créer une séquence"}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
      ) : sequences.length === 0 ? (
        <Card className="rounded-xl border-[var(--border)]">
          <CardContent className="py-8 text-center text-[var(--muted-foreground)]">
            Aucune séquence. Créez une séquence pour envoyer des emails automatiques en plusieurs étapes (ex. relance J+3, J+7).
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
