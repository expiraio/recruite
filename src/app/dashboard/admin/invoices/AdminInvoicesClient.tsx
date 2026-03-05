"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, FileText } from "lucide-react";
import { toast } from "sonner";

type Invoice = {
  id: string;
  number: string;
  amountCents: number;
  currency: string;
  status: string;
  type: string;
  description: string | null;
  dueAt: string | null;
  paidAt: string | null;
  createdAt: string;
  recruiter?: { id: string; firstName: string; lastName: string; user: { email: string } } | null;
  recipientUser?: { id: string; email: string } | null;
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
  cancelled: "Annulée",
};

const TYPE_LABELS: Record<string, string> = {
  subscription: "Abonnement",
  bounty: "Bounty",
  scout_payout: "Paiement scout",
  candidate_bonus: "Prime candidat",
  credit: "Crédit",
  other: "Autre",
};

export function AdminInvoicesClient() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    recruiterId: "",
    recipientUserId: "",
    amountCents: "",
    type: "other",
    description: "",
    dueAt: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<string>("");

  const loadInvoices = useCallback(() => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (typeFilter) params.set("type", typeFilter);
    params.set("limit", "100");
    fetch(`/api/admin/invoices?${params}`)
      .then((r) => (r.ok ? r.json() : { invoices: [] }))
      .then((data) => setInvoices(data.invoices ?? []))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    setLoading(true);
    loadInvoices();
  }, [loadInvoices]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.recruiterId && !form.recipientUserId) {
      toast.error("Indiquez un recruteur (recruiterId) ou un utilisateur (recipientUserId).");
      return;
    }
    if (form.recruiterId && form.recipientUserId) {
      toast.error("Indiquez uniquement recruiterId ou recipientUserId.");
      return;
    }
    const amount = parseInt(form.amountCents, 10);
    if (isNaN(amount) || amount < 0) {
      toast.error("Montant invalide (en centimes).");
      return;
    }
    setSubmitting(true);
    fetch("/api/admin/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recruiterId: form.recruiterId || undefined,
        recipientUserId: form.recipientUserId || undefined,
        amountCents: amount,
        type: form.type,
        description: form.description || undefined,
        dueAt: form.dueAt || undefined,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success(`Facture ${data.number} créée.`);
        setForm({ recruiterId: "", recipientUserId: "", amountCents: "", type: "other", description: "", dueAt: "" });
        setShowForm(false);
        loadInvoices();
      })
      .catch(() => toast.error("Erreur lors de la création"))
      .finally(() => setSubmitting(false));
  };

  const handleUpdateStatus = (id: string, status: string) => {
    fetch(`/api/admin/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Statut mis à jour.");
        setEditingId(null);
        loadInvoices();
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="status" className="text-sm text-[var(--muted-foreground)]">Statut</Label>
          <select
            id="status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Tous</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="type" className="text-sm text-[var(--muted-foreground)]">Type</Label>
          <select
            id="type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Tous</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <Button variant={showForm ? "outline" : "default"} onClick={() => setShowForm((v) => !v)} className="gap-2">
          <Plus className="h-4 w-4" />
          {showForm ? "Fermer" : "Nouvelle facture"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5" />
              Créer une facture (brouillon)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="recruiterId">ID Recruteur (optionnel)</Label>
                <Input
                  id="recruiterId"
                  value={form.recruiterId}
                  onChange={(e) => setForm((f) => ({ ...f, recruiterId: e.target.value, recipientUserId: "" }))}
                  placeholder="clxx..."
                  className="mt-1 font-mono text-sm"
                />
              </div>
              <div>
                <Label htmlFor="recipientUserId">ID Utilisateur destinataire (optionnel, scout)</Label>
                <Input
                  id="recipientUserId"
                  value={form.recipientUserId}
                  onChange={(e) => setForm((f) => ({ ...f, recipientUserId: e.target.value, recruiterId: "" }))}
                  placeholder="clxx..."
                  className="mt-1 font-mono text-sm"
                />
              </div>
              <div>
                <Label htmlFor="amountCents">Montant (centimes) *</Label>
                <Input
                  id="amountCents"
                  type="number"
                  value={form.amountCents}
                  onChange={(e) => setForm((f) => ({ ...f, amountCents: e.target.value }))}
                  placeholder="59900 pour 599,00 €"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="type">Type</Label>
                <select
                  id="type"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {Object.entries(TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Ex: Bounty recrutement Dev Senior"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="dueAt">Échéance (YYYY-MM-DD)</Label>
                <Input
                  id="dueAt"
                  type="date"
                  value={form.dueAt}
                  onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={submitting} className="gap-2">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Créer le brouillon
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Liste des factures</CardTitle>
          <p className="text-sm text-[var(--muted-foreground)]">{invoices.length} facture(s)</p>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">Aucune facture. Créez-en une ci-dessus.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 text-left font-medium">N°</th>
                    <th className="pb-2 text-left font-medium">Bénéficiaire</th>
                    <th className="pb-2 text-right font-medium">Montant</th>
                    <th className="pb-2 text-left font-medium">Type</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Créée</th>
                    <th className="pb-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border/50">
                      <td className="py-2 font-mono">{inv.number}</td>
                      <td className="py-2">
                        {inv.recruiter
                          ? `${inv.recruiter.firstName} ${inv.recruiter.lastName} (${inv.recruiter.user?.email ?? ""})`
                          : inv.recipientUser
                            ? `User: ${inv.recipientUser.email}`
                            : "—"}
                      </td>
                      <td className="py-2 text-right">{(inv.amountCents / 100).toFixed(2)} €</td>
                      <td className="py-2">{TYPE_LABELS[inv.type] ?? inv.type}</td>
                      <td className="py-2">
                        {editingId === inv.id ? (
                          <select
                            value={editStatus}
                            onChange={(e) => {
                              const s = e.target.value;
                              setEditStatus(s);
                              handleUpdateStatus(inv.id, s);
                              setEditingId(null);
                            }}
                            className="rounded border border-input bg-background px-2 py-1 text-sm"
                            autoFocus
                          >
                            {Object.entries(STATUS_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(inv.id);
                              setEditStatus(inv.status);
                            }}
                            className="text-left hover:underline"
                          >
                            {STATUS_LABELS[inv.status] ?? inv.status}
                          </button>
                        )}
                      </td>
                      <td className="py-2 text-[var(--muted-foreground)]">
                        {new Date(inv.createdAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="py-2 text-right">
                        {editingId !== inv.id && inv.status !== "cancelled" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingId(inv.id);
                              setEditStatus(inv.status);
                            }}
                          >
                            Modifier statut
                          </Button>
                        )}
                      </td>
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
