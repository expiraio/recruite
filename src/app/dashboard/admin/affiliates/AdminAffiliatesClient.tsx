"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { Loader2, Plus, Pencil, Trash2, Copy, Users } from "lucide-react";
import { toast } from "sonner";

type AffiliateRow = {
  id: string;
  code: string;
  name: string;
  email: string | null;
  status: string;
  notes: string | null;
  commissionRateCents: number | null;
  createdAt: string;
  updatedAt: string;
  signupsCount: number;
};

type FormState = {
  code: string;
  name: string;
  email: string;
  status: "active" | "inactive";
  notes: string;
  commissionRateCents: string;
};

const emptyForm: FormState = {
  code: "",
  name: "",
  email: "",
  status: "active",
  notes: "",
  commissionRateCents: "",
};

function getRegisterBaseUrl(): string {
  if (typeof window !== "undefined") return `${window.location.origin}/register`;
  return process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/register` : "/register";
}

function getAffiliateLinks(code: string): { candidate: string; recruiter: string } {
  const base = getRegisterBaseUrl();
  const q = `affiliate=${encodeURIComponent(code)}`;
  return {
    candidate: `${base}?role=candidate&${q}`,
    recruiter: `${base}?role=recruiter&${q}`,
  };
}

export function AdminAffiliatesClient() {
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const loadAffiliates = useCallback(() => {
    fetch("/api/admin/affiliates")
      .then((r) => {
        if (!r.ok) throw new Error("Load failed");
        return r.json();
      })
      .then((data) => setAffiliates(data.affiliates ?? []))
      .catch(() => {
        toast.error("Impossible de charger les affiliés.");
        setAffiliates([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAffiliates();
  }, [loadAffiliates]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setDialogOpen(true);
  };

  const openEdit = (row: AffiliateRow) => {
    setForm({
      code: row.code,
      name: row.name,
      email: row.email ?? "",
      status: row.status as "active" | "inactive",
      notes: row.notes ?? "",
      commissionRateCents: row.commissionRateCents != null ? String(row.commissionRateCents) : "",
    });
    setEditingId(row.id);
    setDialogOpen(true);
  };

  const copyAffiliateLink = (code: string, role: "candidate" | "recruiter") => {
    const { candidate, recruiter } = getAffiliateLinks(code);
    const url = role === "candidate" ? candidate : recruiter;
    navigator.clipboard.writeText(url).then(
      () => toast.success(role === "candidate" ? "Lien candidat copié." : "Lien recruteur copié."),
      () => toast.error("Copie impossible.")
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = form.code.trim();
    const name = form.name.trim();
    if (!code || !name) {
      toast.error("Code et nom sont requis.");
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(code)) {
      toast.error("Code : uniquement lettres, chiffres, _ et -.");
      return;
    }
    setSubmitting(true);
    const payload = {
      code,
      name,
      email: form.email.trim() || undefined,
      status: form.status,
      notes: form.notes.trim() || undefined,
      commissionRateCents: form.commissionRateCents.trim() ? parseInt(form.commissionRateCents, 10) : null,
    };
    const url = editingId ? `/api/admin/affiliates/${editingId}` : "/api/admin/affiliates";
    const method = editingId ? "PATCH" : "POST";
    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success(editingId ? "Affilié mis à jour." : "Affilié créé.");
        setDialogOpen(false);
        setEditingId(null);
        setForm(emptyForm);
        loadAffiliates();
      })
      .catch(() => toast.error("Une erreur s'est produite."))
      .finally(() => setSubmitting(false));
  };

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer cet affilié ? Les utilisateurs déjà inscrits ne seront pas modifiés.")) return;
    fetch(`/api/admin/affiliates/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Affilié supprimé.");
        loadAffiliates();
        if (editingId === id) {
          setDialogOpen(false);
          setEditingId(null);
        }
      })
      .catch(() => toast.error("Une erreur s'est produite."));
  };

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">Liste des affiliés</h2>
        <Button size="sm" className="gap-2 rounded-xl" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nouvel affilié
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={editingId ? "Modifier l'affilié" : "Nouvel affilié"} description="Formulaire affilié">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="aff-code">Code * (URL-safe)</Label>
              <Input
                id="aff-code"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="ex: partenaire1"
                disabled={!!editingId}
                className="rounded-xl"
              />
              {editingId && <p className="text-xs text-[var(--muted-foreground)]">Le code ne peut pas être modifié.</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="aff-name">Nom *</Label>
              <Input
                id="aff-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nom du partenaire"
                className="rounded-xl"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-email">Email</Label>
            <Input
              id="aff-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="contact@partenaire.com"
              className="rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-status">Statut</Label>
            <select
              id="aff-status"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as "active" | "inactive" }))}
              className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
            >
              <option value="active">Actif</option>
              <option value="inactive">Inactif</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-notes">Notes</Label>
            <textarea
              id="aff-notes"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Notes internes"
              rows={2}
              className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-commission">Commission (cents, ex. 500 = 5€)</Label>
            <Input
              id="aff-commission"
              type="number"
              min={0}
              value={form.commissionRateCents}
              onChange={(e) => setForm((f) => ({ ...f, commissionRateCents: e.target.value }))}
              placeholder="Optionnel"
              className="rounded-xl"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={submitting} aria-busy={submitting} className="rounded-xl">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">
              Annuler
            </Button>
          </div>
        </form>
      </Dialog>

      {loading ? (
        <div className="flex justify-center py-12" role="status" aria-label="Chargement…">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : affiliates.length === 0 ? (
        <Card className="rounded-2xl border border-[var(--border)] border-dashed shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]" aria-hidden>
              <Users className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--foreground)]">Aucun affilié</h3>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              Créez un partenaire affilié pour générer des liens d&apos;inscription (candidat et recruteur) et suivre les inscriptions.
            </p>
            <Button onClick={openCreate} className="mt-6 gap-2 rounded-xl" size="sm">
              <Plus className="h-4 w-4" />
              Nouvel affilié
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)]">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <th className="px-4 py-3 text-left font-medium">Code</th>
                <th className="px-4 py-3 text-left font-medium">Nom</th>
                <th className="px-4 py-3 text-left font-medium">Email</th>
                <th className="px-4 py-3 text-left font-medium">Statut</th>
                <th className="px-4 py-3 text-right font-medium">Inscriptions</th>
                <th className="px-4 py-3 text-left font-medium">Liens</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {affiliates.map((row) => (
                <tr key={row.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-mono text-[var(--foreground)]">{row.code}</td>
                  <td className="px-4 py-3">{row.name}</td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">{row.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.status === "active"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400"
                          : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {row.status === "active" ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{row.signupsCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1 rounded-xl"
                        onClick={() => copyAffiliateLink(row.code, "candidate")}
                        aria-label={`Copier le lien candidat pour ${row.code}`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Candidat
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1 rounded-xl"
                        onClick={() => copyAffiliateLink(row.code, "recruiter")}
                        aria-label={`Copier le lien recruteur pour ${row.code}`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Recruteur
                      </Button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="outline" size="sm" onClick={() => openEdit(row)} className="gap-1.5">
                        <Pencil className="h-3.5 w-3.5" />
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                        onClick={() => handleDelete(row.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Supprimer
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
