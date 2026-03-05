"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, Plus, Trash2, Copy, ChevronDown, Receipt, User, ListOrdered, Zap, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip } from "@/components/ui/tooltip";
import { formatDevisCurrency, defaultValidUntil } from "@/lib/devis-utils";
import { computeDevisTotals, DEFAULT_UNIT, DEFAULT_TAX_RATE_PERCENT } from "@/lib/devis-calc";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

type LineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  unit?: string;
  discountPercent?: number;
  taxRatePercent?: number;
};

const defaultLine: LineItem = {
  description: "",
  quantity: 1,
  unitPriceCents: 0,
  unit: DEFAULT_UNIT,
  discountPercent: 0,
  taxRatePercent: DEFAULT_TAX_RATE_PERCENT,
};

export default function NewDevisPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientName: "",
    clientEmail: "",
    clientCompany: "",
    subject: "",
    validUntil: defaultValidUntil(30),
    issueDate: new Date().toISOString().slice(0, 10),
    globalDiscountPercent: 0,
    paymentTerms: "",
    clientReference: "",
    language: "FR" as "FR" | "EN",
    note: "",
  });
  const [lineItems, setLineItems] = useState<LineItem[]>([{ ...defaultLine }]);
  const [templateId, setTemplateId] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clients, setClients] = useState<{ id: string; companyName: string; contactName: string | null; email: string | null; paymentTerms?: string | null; defaultVatRate?: number | null }[]>([]);
  const [devisSettings, setDevisSettings] = useState<{ defaultVatRatePercent: number | null; defaultPaymentTerms: string | null; paymentTermsList: string[] | null } | null>(null);

  const searchParams = useSearchParams();
  const clientIdFromUrl = searchParams?.get("clientId") || null;

  const errorRef = useRef<HTMLDivElement>(null);
  const clientNameSectionRef = useRef<HTMLDivElement>(null);

  const [devisList, setDevisList] = useState<{ id: string; reference: string; clientName: string }[]>([]);
  const [suggestSubjectLoading, setSuggestSubjectLoading] = useState(false);
  const [suggestLinesLoading, setSuggestLinesLoading] = useState(false);
  useEffect(() => {
    fetch("/api/recruiters/devis")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { id: string; reference: string; clientName: string }[]) => setDevisList(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/recruiters/devis-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s) {
          setDevisSettings(s);
          setForm((f) => ({
            ...f,
            paymentTerms: f.paymentTerms === "" && s.defaultPaymentTerms ? s.defaultPaymentTerms : f.paymentTerms,
          }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/recruiters/clients")
      .then((r) => (r.ok ? r.json() : []))
      .then(setClients)
      .catch(() => setClients([]));
  }, []);

  useEffect(() => {
    if (!clientIdFromUrl || clients.length === 0) return;
    const c = clients.find((x) => x.id === clientIdFromUrl);
    if (c) {
      setSelectedClientId(c.id);
      setForm((f) => ({
        ...f,
        clientName: (c.contactName && c.contactName.trim()) ? c.contactName.trim() : c.companyName,
        clientEmail: c.email ?? "",
        clientCompany: c.companyName,
        paymentTerms: c.paymentTerms ?? f.paymentTerms,
      }));
      if (c.defaultVatRate != null) {
        setLineItems((prev) => prev.map((li) => ({ ...li, taxRatePercent: Number(c.defaultVatRate) ?? DEFAULT_TAX_RATE_PERCENT })));
      }
    }
  }, [clientIdFromUrl, clients]);

  useEffect(() => {
    const input = clientNameSectionRef.current?.querySelector<HTMLInputElement>("input");
    input?.focus({ preventScroll: true });
  }, []);

  const loadTemplate = (id: string) => {
    if (!id) return;
    fetch(`/api/recruiters/devis/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: {
        clientName: string;
        clientEmail?: string | null;
        clientCompany?: string | null;
        subject?: string | null;
        validUntil?: string | null;
        issueDate?: string | null;
        globalDiscountPercent?: number | string | null;
        paymentTerms?: string | null;
        clientReference?: string | null;
        language?: string | null;
        note?: string | null;
        lineItems: LineItem[];
      } | null) => {
        if (!d || !Array.isArray(d.lineItems) || d.lineItems.length === 0) return;
        setForm({
          clientName: d.clientName,
          clientEmail: d.clientEmail ?? "",
          clientCompany: d.clientCompany ?? "",
          subject: d.subject ?? "",
          validUntil: d.validUntil ? new Date(d.validUntil).toISOString().slice(0, 10) : defaultValidUntil(30),
          issueDate: d.issueDate ? new Date(d.issueDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          globalDiscountPercent: typeof d.globalDiscountPercent === "number" ? d.globalDiscountPercent : Number(d.globalDiscountPercent) || 0,
          paymentTerms: d.paymentTerms ?? "",
          clientReference: d.clientReference ?? "",
          language: (d.language === "EN" ? "EN" : "FR") as "FR" | "EN",
          note: d.note ?? "",
        });
        setLineItems(d.lineItems.map((li) => ({ ...li })));
      })
      .catch(() => {});
  };

  const addLine = () => setLineItems((prev) => [...prev, { ...defaultLine }]);
  const addPresetLine = () => {
    setLineItems((prev) => [...prev, { ...defaultLine, description: "Prestation recrutement - 1 poste", quantity: 1, unitPriceCents: 500000 }]);
    toast.success("Ligne type ajoutée (5 000 €)");
  };
  const duplicateLine = (i: number) => setLineItems((prev) => [...prev, { ...defaultLine, ...prev[i] }]);
  const removeLine = (i: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, idx) => idx !== i));
  };
  const updateLine = (i: number, field: keyof LineItem, value: string | number) => {
    setLineItems((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  };

  async function suggestSubjectAi() {
    if (!form.clientName.trim()) {
      toast.error("Saisissez d'abord le nom du client.");
      return;
    }
    setSuggestSubjectLoading(true);
    try {
      const res = await fetch("/api/recruiters/devis/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "subject",
          clientName: form.clientName.trim(),
          clientCompany: form.clientCompany?.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Suggestion indisponible. Configurez Ollama (OLLAMA_BASE_URL) pour activer l'IA.");
        return;
      }
      if (data.subject) {
        setForm((f) => ({ ...f, subject: data.subject }));
        toast.success("Objet suggéré par l'IA.");
      }
    } catch {
      toast.error("Erreur lors de la suggestion.");
    } finally {
      setSuggestSubjectLoading(false);
    }
  }

  async function suggestLinesAi() {
    setSuggestLinesLoading(true);
    try {
      const res = await fetch("/api/recruiters/devis/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lineItems",
          subject: form.subject?.trim() || undefined,
          clientName: form.clientName?.trim() || undefined,
          clientCompany: form.clientCompany?.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Suggestion indisponible. Configurez Ollama (OLLAMA_BASE_URL) pour activer l'IA.");
        return;
      }
      if (data.lines && Array.isArray(data.lines) && data.lines.length > 0) {
        const newLines: LineItem[] = data.lines.map(
          (x: { description: string; quantity: number; unitPriceEuros: number; unit?: string }) => ({
            description: x.description,
            quantity: Number(x.quantity) || 1,
            unitPriceCents: Math.round(Number(x.unitPriceEuros) * 100) || 0,
            unit: x.unit ?? DEFAULT_UNIT,
            discountPercent: 0,
            taxRatePercent: DEFAULT_TAX_RATE_PERCENT,
          })
        );
        setLineItems((prev) => [...prev, ...newLines]);
        toast.success(`${newLines.length} ligne(s) suggérée(s) par l'IA.`);
      } else {
        toast.error("Aucune ligne générée.");
      }
    } catch {
      toast.error("Erreur lors de la suggestion.");
    } finally {
      setSuggestLinesLoading(false);
    }
  }

  const totalFiscal = useMemo(() => {
    const items = lineItems.map((li) => ({
      description: li.description,
      quantity: Number(li.quantity) || 0,
      unitPriceCents: Math.round(Number(li.unitPriceCents) || 0),
      unit: li.unit ?? DEFAULT_UNIT,
      discountPercent: Number(li.discountPercent) || 0,
      taxRatePercent: Number(li.taxRatePercent) ?? DEFAULT_TAX_RATE_PERCENT,
    }));
    return computeDevisTotals(items, form.globalDiscountPercent ?? 0);
  }, [lineItems, form.globalDiscountPercent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.clientName.trim()) {
      setError("Le nom du client est requis.");
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    const items = lineItems
      .map((li) => ({
        description: li.description.trim(),
        quantity: Number(li.quantity),
        unitPriceCents: Math.round(Number(li.unitPriceCents)),
        unit: li.unit?.trim() || DEFAULT_UNIT,
        discountPercent: Number(li.discountPercent) || 0,
        taxRatePercent: Number(li.taxRatePercent) ?? DEFAULT_TAX_RATE_PERCENT,
      }))
      .filter((li) => li.description && li.quantity > 0);
    if (items.length === 0) {
      setError("Ajoutez au moins une ligne avec une description et un montant.");
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recruiters/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClientId || undefined,
          clientName: form.clientName.trim(),
          clientEmail: form.clientEmail.trim() || undefined,
          clientCompany: form.clientCompany.trim() || undefined,
          subject: form.subject.trim() || undefined,
          validUntil: form.validUntil || undefined,
          issueDate: form.issueDate || undefined,
          globalDiscountPercent: form.globalDiscountPercent ?? 0,
          paymentTerms: form.paymentTerms.trim() || undefined,
          clientReference: form.clientReference.trim() || undefined,
          language: form.language || undefined,
          note: form.note.trim() || undefined,
          lineItems: items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Erreur lors de la création");
        toast.error(data.error ?? "Erreur lors de la création");
        requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
        return;
      }
      toast.success("Devis créé");
      router.push(`/dashboard/devis/${data.id}`);
    } catch {
      setError("Une erreur est survenue");
      toast.error("Une erreur est survenue");
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis" label="Retour aux devis" />
      <PageHeader
        title="Nouveau devis"
        description="Renseignez le client et les lignes du devis."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {devisList.length > 0 && (
          <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-[var(--gray-500)]" />
                Partir d&apos;un devis existant
              </CardTitle>
              <p className="text-sm text-[var(--gray-500)]">Préremplir le formulaire avec les données d&apos;un devis déjà créé.</p>
            </CardHeader>
            <CardContent>
              <select
                value={templateId}
                onChange={(e) => {
                  const v = e.target.value;
                  setTemplateId(v);
                  loadTemplate(v);
                }}
                className="w-full max-w-md rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                aria-label="Choisir un devis à copier"
              >
                <option value="">— Nouveau devis (vide) —</option>
                {devisList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.reference} – {d.clientName}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>
        )}

        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-[var(--gray-500)]" />
              Client
            </CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Informations du destinataire du devis.</p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {clients.length > 0 && (
              <div className="sm:col-span-2">
                <Label htmlFor="clientPicker">Choisir un client existant</Label>
                <select
                  id="clientPicker"
                  value={selectedClientId ?? ""}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    setSelectedClientId(id);
                    if (!id) {
                      setForm((f) => ({ ...f, clientName: "", clientEmail: "", clientCompany: "", paymentTerms: devisSettings?.defaultPaymentTerms ?? f.paymentTerms }));
                      return;
                    }
                    const c = clients.find((x) => x.id === id);
                    if (c) {
                      setForm((f) => ({
                        ...f,
                        clientName: (c.contactName && c.contactName.trim()) ? c.contactName.trim() : c.companyName,
                        clientEmail: c.email ?? "",
                        clientCompany: c.companyName,
                        paymentTerms: c.paymentTerms ?? f.paymentTerms,
                      }));
                      if (c.defaultVatRate != null) {
                        setLineItems((prev) => prev.map((li) => ({ ...li, taxRatePercent: Number(c.defaultVatRate) ?? DEFAULT_TAX_RATE_PERCENT })));
                      }
                    }
                  }}
                  className="mt-1.5 w-full max-w-md rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="">— Saisie libre —</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                      {c.contactName ? ` – ${c.contactName}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div ref={clientNameSectionRef} className="sm:col-span-2">
              <Label htmlFor="clientName">Nom du client *</Label>
              <Input
                id="clientName"
                value={form.clientName}
                onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                placeholder="ex. Jean Dupont"
                className="mt-1.5 rounded-lg"
                required
              />
            </div>
            <div>
              <Label htmlFor="clientEmail">Email (optionnel)</Label>
              <Input
                id="clientEmail"
                type="email"
                value={form.clientEmail}
                onChange={(e) => setForm((f) => ({ ...f, clientEmail: e.target.value }))}
                placeholder="client@exemple.fr"
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label htmlFor="clientCompany">Société (optionnel)</Label>
              <Input
                id="clientCompany"
                value={form.clientCompany}
                onChange={(e) => setForm((f) => ({ ...f, clientCompany: e.target.value }))}
                placeholder="Entreprise SARL"
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="subject">Objet du devis (optionnel)</Label>
              <div className="mt-1.5 flex gap-2">
                <Input
                  id="subject"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="ex. Prestation de recrutement"
                  className="flex-1 rounded-lg"
                />
                <Tooltip content="Suggérer un objet à partir du client (Ollama)">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => suggestSubjectAi()}
                    disabled={suggestSubjectLoading || !form.clientName.trim()}
                    className="shrink-0 gap-1.5 rounded-lg"
                  >
                    {suggestSubjectLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    IA
                  </Button>
                </Tooltip>
              </div>
            </div>
            <div>
              <Label htmlFor="validUntil">Valide jusqu&apos;au (optionnel)</Label>
              <Input
                id="validUntil"
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                className="mt-1.5 rounded-lg"
              />
              <p className="mt-1 text-xs text-[var(--gray-500)]">Par défaut : 30 jours.</p>
            </div>
            <div>
              <Label htmlFor="issueDate">Date d&apos;émission</Label>
              <Input
                id="issueDate"
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))}
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label htmlFor="globalDiscountPercent">Remise globale (%)</Label>
              <Input
                id="globalDiscountPercent"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={form.globalDiscountPercent}
                onChange={(e) => setForm((f) => ({ ...f, globalDiscountPercent: parseFloat(e.target.value || "0") || 0 }))}
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label htmlFor="paymentTerms">Conditions de paiement</Label>
              <Input
                id="paymentTerms"
                value={form.paymentTerms}
                onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))}
                placeholder="ex. 30 jours net"
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label htmlFor="clientReference">Réf. client / N° bon de commande</Label>
              <Input
                id="clientReference"
                value={form.clientReference}
                onChange={(e) => setForm((f) => ({ ...f, clientReference: e.target.value }))}
                placeholder="Optionnel"
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label htmlFor="language">Langue</Label>
              <select
                id="language"
                value={form.language}
                onChange={(e) => setForm((f) => ({ ...f, language: e.target.value as "FR" | "EN" }))}
                className="mt-1.5 w-full rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-4 py-2.5 text-sm"
              >
                <option value="FR">Français</option>
                <option value="EN">English</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="note">Note (optionnel)</Label>
              <Textarea
                id="note"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Remarques ou conditions..."
                className="mt-1.5 min-h-[88px] rounded-lg"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ListOrdered className="h-4 w-4 text-[var(--gray-500)]" />
                  Lignes du devis
                </CardTitle>
                <p className="mt-1 text-sm text-[var(--gray-500)]">Description, quantité et prix unitaire (en €).</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-lg bg-[var(--primary)]/10 px-4 py-2">
                  <span className="text-sm font-semibold text-[var(--primary)]">
                    Total HT : {formatDevisCurrency(totalFiscal.totals.totalHtCents)} · TVA : {formatDevisCurrency(totalFiscal.totals.totalTvaCents)} · TTC : {formatDevisCurrency(totalFiscal.totals.totalTtcCents)}
                  </span>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addLine} className="gap-1.5 rounded-lg">
                  <Plus className="h-4 w-4" />
                  Ajouter une ligne
                </Button>
                <Tooltip content="Ajouter une ligne type : Prestation recrutement - 1 poste à 5 000 €">
                  <Button type="button" variant="outline" size="sm" onClick={addPresetLine} className="gap-1.5 rounded-lg border-dashed">
                    <Zap className="h-4 w-4" />
                    Ligne type
                  </Button>
                </Tooltip>
                <Tooltip content="Suggérer des lignes à partir de l'objet et du client (Ollama)">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => suggestLinesAi()}
                    disabled={suggestLinesLoading}
                    className="gap-1.5 rounded-lg border-[var(--primary)]/50 text-[var(--primary)]"
                  >
                    {suggestLinesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Suggérer avec l&apos;IA
                  </Button>
                </Tooltip>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 overflow-x-auto">
            <div className="grid min-w-[700px] grid-cols-[1fr_70px_80px_70px_70px_90px_100px_80px] gap-2 text-xs font-medium text-[var(--gray-500)] sm:grid-cols-[1fr_60px_90px_60px_60px_70px_90px_auto]">
              <span>Description</span>
              <span className="text-right">Unité</span>
              <span className="text-right">Qté</span>
              <span className="text-right">Prix unit. (€)</span>
              <span className="text-right">Remise %</span>
              <span className="text-right">TVA %</span>
              <span className="text-right">Total TTC</span>
              <span className="w-20" aria-hidden />
            </div>
            {lineItems.map((li, i) => {
              const lineComputed = totalFiscal.lines[i];
              const lineTotal = lineComputed ? lineComputed.totalTtcCents : Math.round(li.quantity * (li.unitPriceCents || 0) * (1 - (li.discountPercent ?? 0) / 100) * (1 + (li.taxRatePercent ?? 20) / 100));
              return (
                <div
                  key={i}
                  className={`grid min-w-[700px] grid-cols-[1fr_70px_80px_70px_70px_90px_100px_80px] items-end gap-2 rounded-lg border border-[var(--gray-200)] p-3 sm:grid-cols-[1fr_60px_90px_60px_60px_70px_90px_auto] ${i % 2 === 1 ? "bg-[var(--gray-50)]/50" : ""}`}
                >
                  <div className="min-w-0">
                    <Label className="sr-only">Description</Label>
                    <Input
                      value={li.description}
                      onChange={(e) => updateLine(i, "description", e.target.value)}
                      placeholder="Prestation..."
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)]"
                    />
                  </div>
                  <div>
                    <Label className="sr-only">Unité</Label>
                    <Input
                      value={li.unit ?? DEFAULT_UNIT}
                      onChange={(e) => updateLine(i, "unit", e.target.value)}
                      placeholder="unité"
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)] text-right text-sm"
                    />
                  </div>
                  <div>
                    <Label className="sr-only">Qté</Label>
                    <Input
                      type="number"
                      min={0.001}
                      step={0.01}
                      value={li.quantity}
                      onChange={(e) => updateLine(i, "quantity", e.target.value)}
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)] text-right"
                    />
                  </div>
                  <div>
                    <Label className="sr-only">Prix unit. (€)</Label>
                    <Input
                      type="number"
                      min={0}
                      step={0.01}
                      value={li.unitPriceCents ? (li.unitPriceCents / 100).toFixed(2) : ""}
                      onChange={(e) => updateLine(i, "unitPriceCents", Math.round(parseFloat(e.target.value || "0") * 100))}
                      placeholder="0.00"
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)] text-right"
                    />
                  </div>
                  <div>
                    <Label className="sr-only">Remise %</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={li.discountPercent ?? 0}
                      onChange={(e) => updateLine(i, "discountPercent", parseFloat(e.target.value || "0") || 0)}
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)] text-right"
                    />
                  </div>
                  <div>
                    <Label className="sr-only">TVA %</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={li.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT}
                      onChange={(e) => updateLine(i, "taxRatePercent", parseFloat(e.target.value || "20") || 20)}
                      className="rounded-lg border-[var(--gray-200)] bg-[var(--background)] text-right"
                    />
                  </div>
                  <div className="flex items-center justify-end text-sm text-[var(--gray-600)]">
                    {lineTotal > 0 ? formatDevisCurrency(lineTotal) : "—"}
                  </div>
                  <div className="col-span-1 flex justify-end gap-1 sm:col-span-1">
                    <Tooltip content="Dupliquer cette ligne">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => duplicateLine(i)}
                        className="h-9 w-9 rounded-lg text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </Tooltip>
                    <Tooltip content={lineItems.length <= 1 ? "Au moins une ligne requise" : "Supprimer la ligne"}>
                      <span className="inline-flex">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLine(i)}
                          disabled={lineItems.length <= 1}
                          className="h-9 w-9 rounded-lg text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </span>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {error && (
          <div
            ref={errorRef}
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="sticky bottom-0 left-0 right-0 z-30 -mx-4 mt-8 border-t border-[var(--border)] bg-[var(--background)]/95 px-4 py-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.08)] backdrop-blur supports-[backdrop-filter]:bg-[var(--background)]/90 sm:-mx-6 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base font-semibold text-[var(--primary)]">
              Total TTC : {formatDevisCurrency(totalFiscal.totals.totalTtcCents)}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Button type="submit" disabled={loading} size="lg" className="h-11 gap-2 rounded-xl">
                {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Receipt className="h-4 w-4 shrink-0" />}
                Créer le devis
              </Button>
              <Link href="/dashboard/devis">
                <Button type="button" variant="outline" size="lg" className="h-11 w-full rounded-xl sm:w-auto">
                  Annuler
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
