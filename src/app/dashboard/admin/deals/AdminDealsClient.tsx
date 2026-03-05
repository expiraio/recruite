"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextDescription } from "@/components/ui/rich-text-description";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  CalendarX,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEAL_CATEGORY_OPTIONS,
  DEAL_AUDIENCE_OPTIONS,
  DEAL_CATEGORY_LABELS,
  DEAL_AUDIENCE_LABELS,
  DEAL_CATEGORY_ICONS,
} from "@/lib/deal-constants";

type Deal = {
  id: string;
  title: string;
  partnerName: string;
  description: string;
  category: string;
  audience: string;
  discountLabel: string | null;
  ctaLabel: string;
  url: string;
  validUntil: string | null;
  displayOrder: number;
  active: boolean;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  submittedBy?: { id: string; email: string } | null;
};

type FormState = {
  title: string;
  partnerName: string;
  description: string;
  category: "formation" | "outils" | "coaching" | "autre";
  audience: "candidate" | "recruiter" | "both";
  discountLabel: string;
  ctaLabel: string;
  url: string;
  validUntil: string;
  displayOrder: number;
  active: boolean;
};

const emptyForm: FormState = {
  title: "",
  partnerName: "",
  description: "",
  category: "autre",
  audience: "both",
  discountLabel: "",
  ctaLabel: "Voir l'offre",
  url: "",
  validUntil: "",
  displayOrder: 0,
  active: true,
};

export function AdminDealsClient() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  const filteredDeals = useMemo(() => {
    let list = deals;
    if (statusFilter !== "all") list = list.filter((d) => d.status === statusFilter);
    if (categoryFilter !== "all") list = list.filter((d) => d.category === categoryFilter);
    const q = searchQuery.trim().toLowerCase();
    if (q) list = list.filter((d) => d.title.toLowerCase().includes(q) || d.partnerName.toLowerCase().includes(q));
    return list;
  }, [deals, statusFilter, categoryFilter, searchQuery]);

  const pendingSelectedIds = useMemo(
    () => filteredDeals.filter((d) => d.status === "pending" && selectedIds.has(d.id)).map((d) => d.id),
    [filteredDeals, selectedIds]
  );
  const canBulkApprove = pendingSelectedIds.length > 0;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/deals")
      .then((r) => {
        if (!r.ok) {
          if (!cancelled) toast.error("Impossible de charger les deals. Réessayez.");
          return { deals: [] };
        }
        return r.json();
      })
      .then((data) => { if (!cancelled) setDeals(data.deals ?? []); })
      .catch(() => {
        if (!cancelled) {
          toast.error("Impossible de charger les deals. Réessayez.");
          setDeals([]);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const loadDeals = useCallback(() => {
    fetch("/api/admin/deals")
      .then((r) => (r.ok ? r.json() : { deals: [] }))
      .then((data) => setDeals(data.deals ?? []))
      .catch(() => setDeals([]));
  }, []);

  const openEdit = (deal: Deal) => {
    setForm({
      title: deal.title,
      partnerName: deal.partnerName,
      description: deal.description,
      category: deal.category as "formation" | "outils" | "coaching" | "autre",
      audience: deal.audience as "candidate" | "recruiter" | "both",
      discountLabel: deal.discountLabel ?? "",
      ctaLabel: deal.ctaLabel,
      url: deal.url,
      validUntil: deal.validUntil ? deal.validUntil.slice(0, 10) : "",
      displayOrder: deal.displayOrder,
      active: deal.active,
    });
    setEditingId(deal.id);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.partnerName.trim() || !form.ctaLabel.trim() || !form.url.trim()) {
      toast.error("Titre, partenaire, libellé CTA et URL sont requis.");
      return;
    }
    try {
      new URL(form.url);
    } catch {
      toast.error("URL invalide.");
      return;
    }
    setSubmitting(true);
    const payload = {
      title: form.title.trim(),
      partnerName: form.partnerName.trim(),
      description: form.description.trim(),
      category: form.category,
      audience: form.audience,
      discountLabel: form.discountLabel.trim() || null,
      ctaLabel: form.ctaLabel.trim(),
      url: form.url.trim(),
      validUntil: form.validUntil ? form.validUntil : null,
      displayOrder: form.displayOrder,
      active: form.active,
    };

    const url = editingId ? `/api/admin/deals/${editingId}` : "/api/admin/deals";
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
        toast.success(editingId ? "Deal mis à jour." : "Deal créé.");
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
        loadDeals();
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."))
      .finally(() => setSubmitting(false));
  };

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer ce deal ?")) return;
    fetch(`/api/admin/deals/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Deal supprimé.");
        loadDeals();
        if (editingId === id) {
          setEditingId(null);
          setShowForm(false);
        }
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."));
  };

  const setDealStatus = (id: string, status: "approved" | "rejected") => {
    fetch(`/api/admin/deals/${id}`, {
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
        toast.success(status === "approved" ? "Deal approuvé." : "Deal refusé.");
        setSelectedIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
        loadDeals();
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."));
  };

  const handleBulkStatus = (status: "approved" | "rejected") => {
    if (pendingSelectedIds.length === 0) return;
    setBulkLoading(true);
    Promise.all(
      pendingSelectedIds.map((id) =>
        fetch(`/api/admin/deals/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }).then((r) => r.json())
      )
    )
      .then((results) => {
        const failed = results.filter((r) => r.error);
        if (failed.length > 0) toast.error(`${failed.length} erreur(s).`);
        const ok = results.length - failed.length;
        if (ok > 0) toast.success(ok === 1 ? (status === "approved" ? "Deal approuvé." : "Deal refusé.") : `${ok} deals ${status === "approved" ? "approuvés" : "refusés"}.`);
        setSelectedIds(new Set());
        loadDeals();
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."))
      .finally(() => setBulkLoading(false));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllPending = () => {
    const pendingInFiltered = filteredDeals.filter((d) => d.status === "pending").map((d) => d.id);
    const allSelected = pendingInFiltered.length > 0 && pendingInFiltered.every((id) => selectedIds.has(id));
    if (allSelected) setSelectedIds((prev) => { const next = new Set(prev); pendingInFiltered.forEach((id) => next.delete(id)); return next; });
    else setSelectedIds((prev) => { const next = new Set(prev); pendingInFiltered.forEach((id) => next.add(id)); return next; });
  };

  const isDealExpired = (validUntil: string | null) => validUntil && new Date(validUntil) < new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Deals membres</h2>
        <Button size="sm" className="gap-2" asChild>
          <Link href="/dashboard/admin/deals/new">
            <Plus className="h-4 w-4" />
            Nouveau deal
          </Link>
        </Button>
      </div>

      {showForm && editingId && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Modifier le deal</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="title">Titre *</Label>
                  <Input
                    id="title"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Ex. Formation tests automatisés"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="partnerName">Partenaire *</Label>
                  <Input
                    id="partnerName"
                    value={form.partnerName}
                    onChange={(e) => setForm((f) => ({ ...f, partnerName: e.target.value }))}
                    placeholder="Ex. Partner Academy"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <RichTextDescription
                  id="description"
                  label="Description"
                  value={form.description}
                  onChange={(v) => setForm((f) => ({ ...f, description: v }))}
                  placeholder="Description de l'offre"
                  minRows={4}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="category">Catégorie</Label>
                  <select
                    id="category"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as "formation" | "outils" | "coaching" | "autre" }))}
                    className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                  >
                    {DEAL_CATEGORY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="audience">Public</Label>
                  <select
                    id="audience"
                    value={form.audience}
                    onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as "candidate" | "recruiter" | "both" }))}
                    className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                  >
                    {DEAL_AUDIENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="discountLabel">Libellé réduction</Label>
                  <Input
                    id="discountLabel"
                    value={form.discountLabel}
                    onChange={(e) => setForm((f) => ({ ...f, discountLabel: e.target.value }))}
                    placeholder="Ex. -30 %"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ctaLabel">Libellé CTA *</Label>
                  <Input
                    id="ctaLabel"
                    value={form.ctaLabel}
                    onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                    placeholder="Ex. Voir l'offre"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="url">URL du deal *</Label>
                <Input
                  id="url"
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="validUntil">Valide jusqu&apos;au (date)</Label>
                  <Input
                    id="validUntil"
                    type="date"
                    value={form.validUntil}
                    onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="displayOrder">Ordre d&apos;affichage</Label>
                  <Input
                    id="displayOrder"
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) => setForm((f) => ({ ...f, displayOrder: parseInt(e.target.value, 10) || 0 }))}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  className="h-4 w-4 rounded border-[var(--input)]"
                />
                <Label htmlFor="active">Actif (visible sur la page Deals membres)</Label>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={submitting} aria-busy={submitting} role="status">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  {submitting ? "Enregistrement…" : "Enregistrer"}
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-8" role="status" aria-label="Chargement des deals…">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--muted-foreground)]" aria-hidden />
        </div>
      ) : deals.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-[var(--muted-foreground)]">
            Aucun deal. Créez-en un avec le bouton « Nouveau deal ».
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--muted-foreground)]">Statut :</span>
              {(["all", "pending", "approved", "rejected"] as const).map((s) => (
                <Button
                  key={s}
                  variant={statusFilter === s ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(s)}
                >
                  {s === "all" && "Tous"}
                  {s === "pending" && "En attente"}
                  {s === "approved" && "Approuvés"}
                  {s === "rejected" && "Refusés"}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--muted-foreground)]">Catégorie :</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm"
              >
                <option value="all">Toutes</option>
                {DEAL_CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <Input
                type="search"
                placeholder="Rechercher (titre, partenaire)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
          {canBulkApprove && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
              <span className="text-sm text-[var(--muted-foreground)]">{pendingSelectedIds.length} sélectionné(s)</span>
              <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={toggleSelectAllPending}>
                {filteredDeals.filter((d) => d.status === "pending").every((d) => selectedIds.has(d.id))
                  ? "Tout désélectionner"
                  : "Tout sélectionner (en attente)"}
              </Button>
              <Button size="sm" className="gap-1.5" disabled={bulkLoading} aria-busy={bulkLoading} role="status" onClick={() => handleBulkStatus("approved")}>
                {bulkLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <CheckCircle className="h-3.5 w-3.5" />}
                Approuver la sélection
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 text-red-600 hover:bg-red-50" disabled={bulkLoading} aria-busy={bulkLoading} role="status" onClick={() => handleBulkStatus("rejected")}>
                {bulkLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <XCircle className="h-3.5 w-3.5" />}
                Refuser la sélection
              </Button>
            </div>
          )}
        <div className="space-y-3">
          {filteredDeals.map((deal) => {
            const Icon = DEAL_CATEGORY_ICONS[deal.category] ?? Tag;
            const statusLabel = deal.status === "pending" ? "En attente" : deal.status === "approved" ? "Approuvé" : "Refusé";
            return (
              <Card key={deal.id} className={!deal.active ? "opacity-70" : ""}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {deal.status === "pending" && (
                      <label className="flex shrink-0 cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(deal.id)}
                          onChange={() => toggleSelect(deal.id)}
                          className="h-4 w-4 rounded border-[var(--input)]"
                        />
                      </label>
                    )}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[var(--foreground)]">{deal.title}</p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                            deal.status === "pending"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400"
                              : deal.status === "approved"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400"
                                : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400"
                          }`}
                        >
                          {deal.status === "pending" && <Clock className="h-3 w-3" />}
                          {deal.status === "approved" && <CheckCircle className="h-3 w-3" />}
                          {deal.status === "rejected" && <XCircle className="h-3 w-3" />}
                          {statusLabel}
                        </span>
                        {isDealExpired(deal.validUntil) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                            <CalendarX className="h-3 w-3" />
                            Expiré
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[var(--muted-foreground)]">{deal.partnerName}</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        {DEAL_CATEGORY_LABELS[deal.category] ?? deal.category} · {DEAL_AUDIENCE_LABELS[deal.audience] ?? deal.audience}
                        {deal.submittedBy && ` · Proposé par ${deal.submittedBy.email}`}
                        {!deal.active && " · Inactif"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {deal.status === "pending" && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => setDealStatus(deal.id, "approved")}
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          Approuver
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDealStatus(deal.id, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Refuser
                        </Button>
                      </>
                    )}
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/deals/${deal.id}`} target="_blank" rel="noopener noreferrer" className="gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Voir la page
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(deal)}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => handleDelete(deal.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
          {filteredDeals.length === 0 && deals.length > 0 && (
            <Card>
              <CardContent className="py-8 text-center text-[var(--muted-foreground)]">
                Aucun deal ne correspond aux filtres. Modifiez le statut, la catégorie ou la recherche.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
