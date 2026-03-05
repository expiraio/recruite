"use client";

import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2, Send, Check, X, Calendar, Copy, Printer, Mail, Files, Download, History, ListOrdered, FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { formatDevisCurrency, DEVIS_STATUS_LABELS, DEVIS_STATUS_STYLE, getValidUntilLabel, isExpiringSoon } from "@/lib/devis-utils";
import { DEFAULT_UNIT, DEFAULT_TAX_RATE_PERCENT } from "@/lib/devis-calc";
import { computeDevisTotals } from "@/lib/devis-calc";
import { BackLink } from "@/components/dashboard/BackLink";

type LineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  unit?: string;
  discountPercent?: number;
  taxRatePercent?: number;
};

type Devis = {
  id: string;
  reference: string;
  clientName: string;
  clientEmail: string | null;
  clientCompany: string | null;
  subject: string | null;
  status: string;
  totalHtCents: number | null;
  totalTvaCents: number | null;
  totalCents: number;
  currency: string;
  validUntil: string | null;
  issueDate: string | null;
  globalDiscountPercent: number | string | null;
  paymentTerms: string | null;
  clientReference: string | null;
  language: string | null;
  note: string | null;
  rejectedReason?: string | null;
  lineItems: LineItem[];
  sentAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  createdAt: string;
  updatedAt: string;
  invoice?: { id: string; number: string } | null;
  parentDevisId?: string | null;
};

export default function DevisDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [devis, setDevis] = useState<Devis | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sentConfirmOpen, setSentConfirmOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectedReason, setRejectedReason] = useState("");
  const [historyLogs, setHistoryLogs] = useState<{ id: string; action: string; oldValues: unknown; newValues: unknown; createdAt: string }[]>([]);
  const [form, setForm] = useState({
    clientName: "",
    clientEmail: "",
    clientCompany: "",
    subject: "",
    validUntil: "",
    issueDate: "",
    globalDiscountPercent: 0,
    paymentTerms: "",
    clientReference: "",
    language: "FR" as string,
    note: "",
  });
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [activeTab, setActiveTab] = useState<"resume" | "lignes" | "historique">("resume");
  const [suggestSubjectLoading, setSuggestSubjectLoading] = useState(false);
  const [suggestLinesLoading, setSuggestLinesLoading] = useState(false);
  const scrollThreshold = 120;
  const linesCardRef = useRef<HTMLDivElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const isDirtyRef = useRef(false);
  const [isDirty, setIsDirty] = useState(false);
  const isDraft = devis?.status === "draft";

  useEffect(() => {
    if (error) {
      errorBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [error]);

  const editTotals = useMemo(() => {
    const items = lineItems.map((li) => ({
      description: li.description,
      quantity: Number(li.quantity) || 0,
      unitPriceCents: Math.round(Number(li.unitPriceCents) || 0),
      unit: li.unit ?? DEFAULT_UNIT,
      discountPercent: Number(li.discountPercent) || 0,
      taxRatePercent: Number(li.taxRatePercent) ?? DEFAULT_TAX_RATE_PERCENT,
    }));
    return computeDevisTotals(items, Number(form.globalDiscountPercent) || 0);
  }, [lineItems, form.globalDiscountPercent]);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(typeof window !== "undefined" && window.scrollY > scrollThreshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/recruiters/devis/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((d: Devis) => {
        setDevis(d);
        setForm({
          clientName: d.clientName,
          clientEmail: d.clientEmail ?? "",
          clientCompany: d.clientCompany ?? "",
          subject: d.subject ?? "",
          validUntil: d.validUntil ? new Date(d.validUntil).toISOString().slice(0, 10) : "",
          issueDate: d.issueDate ? new Date(d.issueDate).toISOString().slice(0, 10) : "",
          globalDiscountPercent: d.globalDiscountPercent != null ? Number(d.globalDiscountPercent) : 0,
          paymentTerms: d.paymentTerms ?? "",
          clientReference: d.clientReference ?? "",
          language: d.language ?? "FR",
          note: d.note ?? "",
        });
        setLineItems(
          Array.isArray(d.lineItems)
            ? (d.lineItems as LineItem[]).map((li) => ({
                ...li,
                unit: li.unit ?? DEFAULT_UNIT,
                discountPercent: li.discountPercent ?? 0,
                taxRatePercent: li.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT,
              }))
            : []
        );
      })
      .catch(() => setDevis(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id || !devis) return;
    fetch(`/api/recruiters/devis/${id}/history`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setHistoryLogs)
      .catch(() => setHistoryLogs([]));
  }, [id, devis]);

  useEffect(() => {
    if (!editing || !isDraft) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editing, isDraft]);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const updateStatus = async (status: string, extra?: Record<string, unknown>) => {
    if (!devis) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/devis/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Erreur");
        toast.error(data.error ?? "Erreur");
        return;
      }
      setDevis(data);
      toast.success(`Devis marqué comme ${DEVIS_STATUS_LABELS[status] ?? status}`);
    } catch {
      setError("Erreur lors de la mise à jour");
      toast.error("Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devis || devis.status !== "draft") return;
    setError(null);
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
      setError("Au moins une ligne avec description et montant.");
      toast.error("Au moins une ligne avec description et montant.");
      requestAnimationFrame(() => linesCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/devis/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: form.clientName.trim(),
          clientEmail: form.clientEmail.trim() || null,
          clientCompany: form.clientCompany.trim() || null,
          subject: form.subject.trim() || null,
          validUntil: form.validUntil || null,
          issueDate: form.issueDate || null,
          globalDiscountPercent: Number(form.globalDiscountPercent) || 0,
          paymentTerms: form.paymentTerms.trim() || null,
          clientReference: form.clientReference.trim() || null,
          language: form.language || null,
          note: form.note.trim() || null,
          lineItems: items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Erreur");
        toast.error(data.error ?? "Erreur");
        return;
      }
      setDevis(data);
      setEditing(false);
      isDirtyRef.current = false;
      toast.success("Devis enregistré");
    } catch {
      setError("Erreur lors de l'enregistrement");
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const deleteDevis = async () => {
    if (!devis || (devis.status !== "draft" && devis.status !== "expired")) return;
    setDeleteOpen(false);
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/devis/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Erreur");
        toast.error(data.error ?? "Erreur");
        return;
      }
      toast.success("Devis supprimé");
      router.push("/dashboard/devis");
    } catch {
      setError("Erreur lors de la suppression");
      toast.error("Erreur lors de la suppression");
    } finally {
      setSaving(false);
    }
  };

  const copyLink = () => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/dashboard/devis/${id}` : "";
    if (url && navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => toast.success("Lien copié")).catch(() => toast.error("Copie impossible"));
    }
  };

  const copyReference = () => {
    if (devis?.reference && navigator.clipboard) {
      navigator.clipboard.writeText(devis.reference).then(() => toast.success("Référence copiée")).catch(() => toast.error("Copie impossible"));
    }
  };

  const duplicateDevis = async () => {
    if (!devis) return;
    setSaving(true);
    try {
      const res = await fetch("/api/recruiters/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duplicateFromId: devis.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de la duplication");
        return;
      }
      toast.success(devis.status === "rejected" || devis.status === "expired" ? "Révision créée" : "Devis dupliqué");
      router.push(`/dashboard/devis/${data.id}`);
    } catch {
      toast.error("Erreur lors de la duplication");
    } finally {
      setSaving(false);
    }
  };

  const convertToInvoice = async () => {
    if (!devis || devis.status !== "accepted") return;
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/devis/${id}/convert-to-invoice`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur");
        return;
      }
      toast.success(`Facture ${data.number} créée`);
      setDevis((prev) => (prev ? { ...prev, invoice: { id: data.id, number: data.number } } : null));
    } catch {
      toast.error("Erreur");
    } finally {
      setSaving(false);
    }
  };

  const sendEmail = async () => {
    if (!emailTo.trim()) {
      toast.error("Adresse email requise");
      return;
    }
    setSendingEmail(true);
    try {
      const res = await fetch(`/api/recruiters/devis/${id}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: emailTo.trim(), subject: emailSubject || undefined, body: emailBody || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("Email envoyé");
        setEmailModalOpen(false);
      } else {
        toast.error(data.error ?? data.detail ?? "Erreur lors de l'envoi");
      }
    } catch {
      toast.error("Erreur");
    } finally {
      setSendingEmail(false);
    }
  };

  const mailtoHref = devis?.clientEmail
    ? `mailto:${encodeURIComponent(devis.clientEmail)}?subject=${encodeURIComponent(`Devis ${devis.reference}${devis.subject ? ` - ${devis.subject}` : ""}`)}&body=${encodeURIComponent(
        `Bonjour,\n\nVeuillez trouver ci-joint notre devis ${devis.reference}.\n\nTotal TTC : ${(devis.totalCents / 100).toFixed(2)} ${devis.currency}.\n\nCordialement`
      )}`
    : null;

  const handlePrint = useCallback(() => {
    if (!devis) return;
    const prevTitle = document.title;
    document.title = `Devis ${devis.reference}`;
    const win = window.open("", "_blank");
    if (win) {
      const lines = Array.isArray(devis.lineItems) ? devis.lineItems : [];
      const lineRows = (lines as LineItem[]).map((li: LineItem) => {
        const ht = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
        const tva = ht * ((li.taxRatePercent ?? 20) / 100);
        const ttc = Math.round(ht + tva) / 100;
        const unit = li.unit ?? DEFAULT_UNIT;
        return `<tr>
          <td>${li.description}</td>
          <td class="text-right">${Number(li.quantity)}</td>
          <td class="text-right">${unit}</td>
          <td class="text-right">${(li.unitPriceCents / 100).toFixed(2)} €</td>
          <td class="text-right">${(li.discountPercent ?? 0)} %</td>
          <td class="text-right">${(li.taxRatePercent ?? 20)} %</td>
          <td class="text-right">${ttc.toFixed(2)} €</td>
        </tr>`;
      }).join("");
      const totalHt = devis.totalHtCents != null ? (devis.totalHtCents / 100).toFixed(2) : (devis.totalCents / 100).toFixed(2);
      const totalTva = devis.totalTvaCents != null ? (devis.totalTvaCents / 100).toFixed(2) : "0.00";
      const totalTtc = (devis.totalCents / 100).toFixed(2);
      win.document.write(`
        <!DOCTYPE html><html><head><meta charset="utf-8"><title>Devis ${devis.reference}</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 32px; color: #111; max-width: 700px; margin: 0 auto; }
          h1 { font-size: 1.25rem; margin-bottom: 0.25rem; }
          .meta { color: #6b7280; font-size: 0.875rem; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th, td { border-bottom: 1px solid #e5e7eb; padding: 10px 12px; text-align: left; }
          th { color: #6b7280; font-weight: 500; font-size: 0.875rem; }
          .text-right { text-align: right; }
          .total { margin-top: 16px; text-align: right; font-weight: 600; font-size: 1rem; }
          .note { margin-top: 24px; font-size: 0.875rem; color: #4b5563; }
        </style></head><body>
        <h1>Devis ${devis.reference}</h1>
        <div class="meta">${devis.clientName}${devis.clientCompany ? ` · ${devis.clientCompany}` : ""}${devis.clientEmail ? ` · ${devis.clientEmail}` : ""}</div>
        ${devis.subject ? `<p><strong>Objet :</strong> ${devis.subject}</p>` : ""}
        ${devis.issueDate ? `<p class="meta">Émis le ${new Date(devis.issueDate).toLocaleDateString("fr-FR")}</p>` : ""}
        <table>
          <thead><tr><th>Description</th><th class="text-right">Qté</th><th class="text-right">Unité</th><th class="text-right">Prix unit. HT</th><th class="text-right">Remise %</th><th class="text-right">TVA %</th><th class="text-right">Total TTC</th></tr></thead>
          <tbody>${lineRows}</tbody>
        </table>
        <div class="total">
          ${devis.totalHtCents != null && devis.totalTvaCents != null ? `<p>Total HT : ${totalHt} ${devis.currency}</p><p>TVA : ${totalTva} ${devis.currency}</p>` : ""}
          <p>Total TTC : ${totalTtc} ${devis.currency}</p>
        </div>
        ${devis.validUntil ? `<p class="meta">Valide jusqu'au ${new Date(devis.validUntil).toLocaleDateString("fr-FR")}</p>` : ""}
        ${devis.paymentTerms ? `<p class="meta">Conditions de paiement : ${devis.paymentTerms}</p>` : ""}
        ${devis.note ? `<div class="note">${devis.note}</div>` : ""}
        </body></html>
      `);
      win.document.close();
      win.focus();
      setTimeout(() => {
        win.print();
        win.close();
      }, 250);
    }
    document.title = prevTitle;
  }, [devis]);

  useEffect(() => {
    if (!devis) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        handlePrint();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [devis, handlePrint]);

  const addLine = () =>
    setLineItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unitPriceCents: 0, unit: DEFAULT_UNIT, discountPercent: 0, taxRatePercent: DEFAULT_TAX_RATE_PERCENT },
    ]);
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
    if (!devis || !form.clientName.trim()) return;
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
    if (!devis) return;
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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement du devis…</span>
        <div className="h-10 w-36 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-4 w-24 rounded bg-[var(--muted)] animate-pulse" />
                <div className="h-8 w-56 rounded bg-[var(--muted)] animate-pulse" />
                <div className="h-5 w-40 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="flex gap-2">
                  <div className="h-7 w-20 rounded-full bg-[var(--muted)] animate-pulse" />
                  <div className="h-7 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
                </div>
              </div>
              <div className="h-20 w-28 rounded-xl bg-[var(--muted)]/70 animate-pulse shrink-0" />
            </div>
            <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-9 w-24 rounded-lg bg-[var(--muted)]/70 animate-pulse" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!devis) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <BackLink href="/dashboard/devis" label="Retour aux devis" />
        <Card className="mt-6 overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" aria-hidden>
              <X className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-lg font-semibold text-[var(--foreground)]">Devis introuvable</h2>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              Ce devis n’existe pas ou vous n’avez pas les droits pour y accéder.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard/devis">
                <Button variant="default" className="gap-2 rounded-lg">
                  Retour aux devis
                </Button>
              </Link>
              <Link href="/dashboard/devis/new">
                <Button variant="outline" className="rounded-lg">Créer un devis</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const lines = Array.isArray(devis.lineItems) ? devis.lineItems : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {showStickyBar && devis && (
        <div className="fixed left-0 right-0 top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-[var(--background)]/90">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <BackLink href="/dashboard/devis" label="Retour aux devis" className="shrink-0 border-0 bg-transparent p-0 shadow-none" />
              <span className="font-mono text-sm font-medium text-[var(--foreground)]">{devis.reference}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${DEVIS_STATUS_STYLE[devis.status] ?? ""}`}>
                {DEVIS_STATUS_LABELS[devis.status] ?? devis.status}
              </span>
              <span className="text-sm font-semibold text-[var(--primary)]">{formatDevisCurrency(devis.totalCents, devis.currency)}</span>
            </div>
            <div className="flex items-center gap-2">
              <a href={`/api/recruiters/devis/${id}/pdf`} target="_blank" rel="noopener noreferrer" className="inline-flex">
                <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg text-xs">
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </Button>
              </a>
              {devis.invoice?.id && (
                <Link href={`/dashboard/devis/invoices/${devis.invoice.id}`}>
                  <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg text-xs">
                    <FileText className="h-3.5 w-3.5" />
                    Facture {devis.invoice.number}
                  </Button>
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 rounded-lg text-xs"
                onClick={() => {
                  setEmailTo(devis.clientEmail ?? "");
                  setEmailSubject(`Devis ${devis.reference}${devis.subject ? ` - ${devis.subject}` : ""}`);
                  setEmailBody("");
                  setEmailModalOpen(true);
                }}
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </Button>
            </div>
          </div>
        </div>
      )}

      <BackLink href="/dashboard/devis" label="Retour aux devis" />

      <div className="flex items-center gap-3">

      {/* Hero card */}
      <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--gray-500)]">
                  {devis.reference}
                </p>
                <button
                  type="button"
                  onClick={copyReference}
                  className="rounded p-0.5 text-[var(--gray-400)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 dark:hover:bg-[var(--gray-800)]"
                  title="Copier la référence"
                  aria-label="Copier la référence du devis"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <h1 className="mt-1 text-xl font-bold text-[var(--foreground)] sm:text-2xl">
                {devis.clientName}
              </h1>
              {devis.clientCompany && (
                <p className="mt-0.5 text-[var(--gray-600)]">{devis.clientCompany}</p>
              )}
              {devis.subject && (
                <p className="mt-0.5 text-sm text-[var(--gray-500)]">Objet : {devis.subject}</p>
              )}
              {devis.clientEmail && (
                <a href={`mailto:${devis.clientEmail}`} className="mt-1 inline-block text-sm text-[var(--primary)] hover:underline">
                  {devis.clientEmail}
                </a>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${DEVIS_STATUS_STYLE[devis.status] ?? ""}`}>
                  {DEVIS_STATUS_LABELS[devis.status] ?? devis.status}
                </span>
                {devis.validUntil && (
                  <span className={`flex items-center gap-1 text-sm ${isExpiringSoon(devis.validUntil) && (devis.status === "draft" || devis.status === "sent") ? "font-medium text-amber-600 dark:text-amber-400" : "text-[var(--gray-500)]"}`}>
                    <Calendar className="h-4 w-4" />
                    {getValidUntilLabel(devis.validUntil)}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0 rounded-xl bg-[var(--primary)]/10 px-5 py-3">
              <p className="text-sm font-medium text-[var(--gray-600)] dark:text-[var(--gray-400)]">Total TTC</p>
              <p className="text-xl font-bold text-[var(--primary)]">{formatDevisCurrency(devis.totalCents, devis.currency)}</p>
              {(devis.totalHtCents != null || devis.totalTvaCents != null) && (
                <p className="mt-1 text-xs text-[var(--gray-500)]">
                  HT {formatDevisCurrency(devis.totalHtCents ?? devis.totalCents, devis.currency)} · TVA {formatDevisCurrency(devis.totalTvaCents ?? 0, devis.currency)}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--gray-100)] pt-4">
            <span className="sr-only">Partager et télécharger</span>
            <Tooltip content={'Copier l\'URL du devis dans le presse-papier'}>
              <Button variant="outline" size="sm" onClick={copyLink} className="h-9 gap-1.5 rounded-lg">
                <Copy className="h-4 w-4 shrink-0" />
                Copier le lien
              </Button>
            </Tooltip>
            {mailtoHref ? (
              <Tooltip content="Ouvrir le client mail avec le devis en objet">
                <a href={mailtoHref} className="inline-flex">
                  <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg">
                    <Mail className="h-4 w-4 shrink-0" />
                    Mailto
                  </Button>
                </a>
              </Tooltip>
            ) : null}
            <Tooltip content="Envoyer le devis par email (PDF en pièce jointe)">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEmailTo(devis.clientEmail ?? "");
                  setEmailSubject(`Devis ${devis.reference}${devis.subject ? ` - ${devis.subject}` : ""}`);
                  setEmailBody("");
                  setEmailModalOpen(true);
                }}
                className="h-9 gap-1.5 rounded-lg"
              >
                <Mail className="h-4 w-4 shrink-0" />
                Envoyer par email
              </Button>
            </Tooltip>
            <Tooltip content="Ouvrir une fenêtre d'impression (Ctrl+P ou Cmd+P)">
              <Button variant="outline" size="sm" onClick={handlePrint} className="h-9 gap-1.5 rounded-lg">
                <Printer className="h-4 w-4 shrink-0" />
                Imprimer
              </Button>
            </Tooltip>
            <Tooltip content="Télécharger le devis en PDF">
              <a href={`/api/recruiters/devis/${id}/pdf`} target="_blank" rel="noopener noreferrer" className="inline-flex">
                <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg">
                  <Download className="h-4 w-4 shrink-0" />
                  Télécharger PDF
                </Button>
              </a>
            </Tooltip>
            <span className="mx-1 h-6 w-px bg-[var(--gray-200)] dark:bg-[var(--gray-700)]" aria-hidden />
            <span className="sr-only">Actions sur le devis</span>
            <Tooltip content="Créer une copie de ce devis">
              <Button variant="outline" size="sm" onClick={duplicateDevis} disabled={saving} className="h-9 gap-1.5 rounded-lg">
                <Files className="h-4 w-4 shrink-0" />
                Dupliquer
              </Button>
            </Tooltip>
            {isDraft && !editing && (
              <Button variant="default" size="sm" onClick={() => setEditing(true)} className="h-9 gap-1.5 rounded-lg">
                <Pencil className="h-4 w-4 shrink-0" />
                Modifier
              </Button>
            )}
            {(isDraft || devis.status === "expired") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                disabled={saving}
                className="h-9 gap-1.5 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                Supprimer
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabs: Résumé | Lignes | Historique (only when not editing) */}
      {!editing && (
        <>
          <div
            className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-sm"
            role="tablist"
            aria-label="Sections du devis"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "resume"}
              aria-controls="devis-resume-panel"
              id="devis-resume-tab"
              onClick={() => setActiveTab("resume")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                activeTab === "resume"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:hover:bg-[var(--gray-800)]"
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" />
              Résumé
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "lignes"}
              aria-controls="devis-lignes-panel"
              id="devis-lignes-tab"
              onClick={() => setActiveTab("lignes")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                activeTab === "lignes"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:hover:bg-[var(--gray-800)]"
              }`}
            >
              <ListOrdered className="h-4 w-4 shrink-0" />
              Lignes
              <span className="rounded-full bg-[var(--gray-200)] px-2 py-0.5 text-xs font-semibold tabular-nums dark:bg-[var(--gray-700)]">
                {lines.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "historique"}
              aria-controls="devis-historique-panel"
              id="devis-historique-tab"
              onClick={() => setActiveTab("historique")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                activeTab === "historique"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:hover:bg-[var(--gray-800)]"
              }`}
            >
              <History className="h-4 w-4 shrink-0" />
              Historique
              {historyLogs.length > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${activeTab === "historique" ? "bg-white/20" : "bg-[var(--gray-200)] dark:bg-[var(--gray-700)]"}`}>
                  {historyLogs.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === "resume" && (
            <div id="devis-resume-panel" role="tabpanel" aria-labelledby="devis-resume-tab" className="space-y-6">
              <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">État du devis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${["draft", "sent", "accepted", "rejected", "expired"].includes(devis.status) ? "bg-[var(--primary)] text-white" : "bg-[var(--gray-200)] text-[var(--gray-600)]"}`}>
                        ✓
                      </span>
                      <span className="text-sm font-medium text-[var(--foreground)]">Créé</span>
                    </div>
                    <span className="hidden h-px w-6 bg-[var(--gray-200)] sm:block" aria-hidden />
                    <div className="flex items-center gap-1.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${["sent", "accepted", "rejected", "expired"].includes(devis.status) ? "bg-[var(--primary)] text-white" : "bg-[var(--gray-200)] text-[var(--gray-600)]"}`}>
                        {["accepted", "rejected", "expired"].includes(devis.status) ? "✓" : "2"}
                      </span>
                      <span className="text-sm font-medium text-[var(--foreground)]">Envoyé</span>
                    </div>
                    <span className="hidden h-px w-6 bg-[var(--gray-200)] sm:block" aria-hidden />
                    <div className="flex items-center gap-1.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${devis.status === "accepted" ? "bg-emerald-500 text-white" : devis.status === "rejected" ? "bg-red-500 text-white" : devis.status === "expired" ? "bg-amber-500 text-white" : "bg-[var(--gray-200)] text-[var(--gray-600)]"}`}>
                        {devis.status === "accepted" ? "✓" : devis.status === "rejected" ? "✕" : devis.status === "expired" ? "!" : "3"}
                      </span>
                      <span className="text-sm font-medium text-[var(--foreground)]">
                        {devis.status === "accepted" ? "Accepté" : devis.status === "rejected" ? "Refusé" : devis.status === "expired" ? "Expiré" : "Réponse"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Changer le statut</CardTitle>
                  <p className="text-sm text-[var(--gray-500)]">Mettez à jour l&apos;état du devis selon les échanges avec le client.</p>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-2">
                  {devis.status === "draft" && (
                    <>
                      <Button onClick={() => setSentConfirmOpen(true)} disabled={saving} className="h-9 gap-2 rounded-lg">
                        <Send className="h-4 w-4 shrink-0" />
                        Marquer comme envoyé
                      </Button>
                      <Button variant="outline" onClick={() => updateStatus("cancelled")} disabled={saving} className="h-9 gap-2 rounded-lg text-amber-600">
                        Annuler le devis
                      </Button>
                    </>
                  )}
                  {(devis.status === "sent" || devis.status === "seen") && (
                    <>
                      <Button variant="outline" onClick={() => updateStatus("accepted")} disabled={saving} className="h-9 gap-2 rounded-lg">
                        <Check className="h-4 w-4 shrink-0" />
                        Accepter
                      </Button>
                      <Button variant="outline" onClick={() => { setRejectedReason(devis.rejectedReason ?? ""); setRejectModalOpen(true); }} disabled={saving} className="h-9 gap-2 rounded-lg">
                        <X className="h-4 w-4 shrink-0" />
                        Refuser
                      </Button>
                    </>
                  )}
                  {devis.status === "sent" && (
                    <Button variant="outline" onClick={() => updateStatus("seen")} disabled={saving} className="h-9 gap-2 rounded-lg">
                      Marquer comme vu
                    </Button>
                  )}
                  {(devis.status === "sent" || devis.status === "seen") && devis.validUntil && new Date(devis.validUntil) < new Date() && (
                    <Button variant="outline" onClick={() => updateStatus("expired")} disabled={saving} className="h-9 rounded-lg">
                      Marquer expiré
                    </Button>
                  )}
                  {(devis.status === "rejected" || devis.status === "expired") && (
                    <Button variant="outline" onClick={duplicateDevis} disabled={saving} className="h-9 gap-2 rounded-lg">
                      <Files className="h-4 w-4 shrink-0" />
                      Créer une révision
                    </Button>
                  )}
                  {devis.status === "accepted" && !devis.invoice && (
                    <Button onClick={convertToInvoice} disabled={saving} className="h-9 gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700">
                      Créer la facture
                    </Button>
                  )}
                  {devis.status === "accepted" && devis.invoice && (
                    <Link href={`/dashboard/devis/invoices/${devis.invoice.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline">
                      Facture {devis.invoice.number} créée — Voir la facture
                    </Link>
                  )}
                </CardContent>
              </Card>
              <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Détails</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 sm:grid-cols-2">
                  {devis.issueDate && <p><span className="font-medium text-[var(--gray-500)]">Émis le :</span> {new Date(devis.issueDate).toLocaleDateString("fr-FR")}</p>}
                  {devis.createdAt && <p><span className="font-medium text-[var(--gray-500)]">Créé le :</span> {new Date(devis.createdAt).toLocaleString("fr-FR")}</p>}
                  {devis.clientEmail && <p><span className="font-medium text-[var(--gray-500)]">Email :</span> {devis.clientEmail}</p>}
                  {devis.subject && <p><span className="font-medium text-[var(--gray-500)]">Objet :</span> {devis.subject}</p>}
                  {devis.paymentTerms && <p><span className="font-medium text-[var(--gray-500)]">Conditions de paiement :</span> {devis.paymentTerms}</p>}
                  {devis.clientReference && <p><span className="font-medium text-[var(--gray-500)]">Réf. client :</span> {devis.clientReference}</p>}
                  {devis.language && <p><span className="font-medium text-[var(--gray-500)]">Langue :</span> {devis.language === "EN" ? "English" : "Français"}</p>}
                  {devis.status === "rejected" && devis.rejectedReason && <p className="sm:col-span-2"><span className="font-medium text-[var(--gray-500)]">Motif du refus :</span> {devis.rejectedReason}</p>}
                  {devis.note && <p className="sm:col-span-2 pt-2 text-[var(--gray-600)]">{devis.note}</p>}
                  {devis.sentAt && <p className="text-sm text-[var(--gray-500)]">Envoyé le {new Date(devis.sentAt).toLocaleString("fr-FR")}</p>}
                  {devis.acceptedAt && <p className="text-sm text-[var(--gray-500)]">Accepté le {new Date(devis.acceptedAt).toLocaleString("fr-FR")}</p>}
                  {devis.rejectedAt && <p className="text-sm text-[var(--gray-500)]">Refusé le {new Date(devis.rejectedAt).toLocaleString("fr-FR")}</p>}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "lignes" && (
            <div id="devis-lignes-panel" role="tabpanel" aria-labelledby="devis-lignes-tab">
              <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Lignes</CardTitle>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0 sm:p-6">
                  <table className="w-full min-w-[400px] text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--gray-50)]/80 text-left text-[var(--gray-600)] dark:bg-[var(--gray-900)]/50">
                        <th className="px-4 py-3 font-medium">Description</th>
                        <th className="px-4 py-3 font-medium">Unité</th>
                        <th className="px-4 py-3 text-right font-medium">Qté</th>
                        <th className="px-4 py-3 text-right font-medium">Prix unit.</th>
                        <th className="px-4 py-3 text-right font-medium">TVA %</th>
                        <th className="px-4 py-3 text-right font-medium">Total TTC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((li: LineItem, i: number) => {
                        const htLine = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
                        const tvaLine = htLine * ((li.taxRatePercent ?? 20) / 100);
                        const ttcLine = Math.round(htLine + tvaLine);
                        return (
                          <tr key={i} className={`border-b border-[var(--gray-100)] ${i % 2 === 1 ? "bg-[var(--gray-50)]/30" : ""}`}>
                            <td className="px-4 py-3">{li.description}</td>
                            <td className="px-4 py-3">{li.unit ?? DEFAULT_UNIT}</td>
                            <td className="px-4 py-3 text-right">{Number(li.quantity)}</td>
                            <td className="px-4 py-3 text-right">{formatDevisCurrency(li.unitPriceCents, devis.currency)}</td>
                            <td className="px-4 py-3 text-right">{li.taxRatePercent ?? 20} %</td>
                            <td className="px-4 py-3 text-right">{formatDevisCurrency(ttcLine, devis.currency)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="border-t border-[var(--gray-200)] bg-[var(--primary)]/5 px-4 py-4 sm:px-6">
                    {(devis.totalHtCents != null && devis.totalTvaCents != null) ? (
                      <div className="space-y-0.5 text-right text-sm">
                        <p className="text-[var(--gray-600)]">Total HT : {formatDevisCurrency(devis.totalHtCents, devis.currency)}</p>
                        <p className="text-[var(--gray-600)]">TVA : {formatDevisCurrency(devis.totalTvaCents, devis.currency)}</p>
                        <p className="text-base font-semibold text-[var(--foreground)]">Total TTC : {formatDevisCurrency(devis.totalCents, devis.currency)}</p>
                      </div>
                    ) : (
                      <p className="text-right text-base font-semibold text-[var(--foreground)]">Total : {formatDevisCurrency(devis.totalCents, devis.currency)}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "historique" && (
            <div id="devis-historique-panel" role="tabpanel" aria-labelledby="devis-historique-tab">
              {historyLogs.length > 0 ? (
                <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <History className="h-4 w-4 text-[var(--gray-500)]" />
                      Historique
                    </CardTitle>
                    <p className="text-sm text-[var(--gray-500)]">Traçabilité des modifications et changements de statut.</p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {historyLogs.map((log) => {
                        const label = log.action === "created" ? "Création du devis" : log.action === "status_changed" ? "Changement de statut" : "Modification";
                        const detail = log.action === "status_changed" && log.newValues && typeof log.newValues === "object" && "status" in log.newValues
                          ? ` → ${DEVIS_STATUS_LABELS[(log.newValues as { status: string }).status] ?? (log.newValues as { status: string }).status}`
                          : "";
                        return (
                          <li key={log.id} className="flex items-start gap-3 rounded-lg border border-[var(--gray-100)] px-3 py-2 text-sm">
                            <span className="shrink-0 font-medium text-[var(--gray-500)]">{label}{detail}</span>
                            <span className="shrink-0 text-[var(--gray-400)]">{new Date(log.createdAt).toLocaleString("fr-FR")}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>
              ) : (
                <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
                  <CardContent className="py-12 text-center">
                    <History className="mx-auto h-10 w-10 text-[var(--gray-300)]" />
                    <p className="mt-2 text-sm text-[var(--gray-500)]">Aucun événement dans l’historique.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Supprimer le devis ?" description="Cette action est irréversible.">
        <p className="text-[var(--muted-foreground)]">
          Le devis {devis.reference} sera définitivement supprimé.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>Annuler</Button>
          <Button variant="destructive" onClick={deleteDevis} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Supprimer
          </Button>
        </div>
      </Dialog>

      <Dialog open={sentConfirmOpen} onOpenChange={setSentConfirmOpen} title="Marquer comme envoyé ?" description="Confirmez que ce devis a bien été envoyé au client.">
        <p className="text-[var(--muted-foreground)]">
          Le statut passera à &quot;Envoyé&quot;. Vous pourrez ensuite enregistrer une acceptation ou un refus.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSentConfirmOpen(false)}>Annuler</Button>
          <Button onClick={() => { setSentConfirmOpen(false); updateStatus("sent"); }} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Confirmer
          </Button>
        </div>
      </Dialog>

      <Dialog open={emailModalOpen} onOpenChange={setEmailModalOpen} title="Envoyer le devis par email" description="Le PDF du devis sera envoyé en pièce jointe. L’email est envoyé depuis l’application.">
        <div className="space-y-4">
          <div>
            <Label htmlFor="emailTo">Destinataire *</Label>
            <Input id="emailTo" type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="client@exemple.fr" className="mt-1.5 rounded-lg" autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="emailSubject">Objet</Label>
            <Input id="emailSubject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="mt-1.5 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="emailBody">Message (optionnel)</Label>
            <Textarea id="emailBody" value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={4} className="mt-1.5 rounded-lg" placeholder="Bonjour,&#10;&#10;Veuillez trouver ci-joint notre devis..." />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setEmailModalOpen(false)}>Annuler</Button>
          <Button onClick={sendEmail} disabled={sendingEmail || !emailTo.trim()} className="gap-2">
            {sendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Envoyer l’email
          </Button>
        </div>
      </Dialog>

      <Dialog open={rejectModalOpen} onOpenChange={rejectModalOpen ? setRejectModalOpen : () => {}} title="Refuser le devis" description="Optionnel : indiquez un motif de refus.">
        <div>
          <Label htmlFor="rejectedReason">Motif (optionnel)</Label>
          <Textarea id="rejectedReason" value={rejectedReason} onChange={(e) => setRejectedReason(e.target.value)} rows={3} className="mt-1.5 rounded-lg" placeholder="Ex. budget insuffisant, délais inadaptés..." />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setRejectModalOpen(false)}>Annuler</Button>
          <Button variant="destructive" onClick={() => { setRejectModalOpen(false); updateStatus("rejected", { rejectedReason: rejectedReason.trim() || null }); }} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            Confirmer le refus
          </Button>
        </div>
      </Dialog>

      {error && (
        <div ref={errorBannerRef} className="sticky top-0 z-30 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-sm dark:border-red-800 dark:bg-red-950/30 dark:text-red-200" role="alert" aria-live="assertive">
          {error}
        </div>
      )}

      {editing && isDraft ? (
        <form onSubmit={saveDraft} className="space-y-6" onInput={() => { if (editing && isDraft) { isDirtyRef.current = true; setIsDirty(true); } }}>
          <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Client et en-tête</CardTitle>
              <p className="text-sm text-[var(--gray-500)]">Informations du destinataire et du document.</p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="clientName">Nom du client *</Label>
                <Input id="clientName" value={form.clientName} onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))} className="mt-1.5 rounded-lg" required />
              </div>
              <div>
                <Label htmlFor="clientEmail">Email</Label>
                <Input id="clientEmail" type="email" value={form.clientEmail} onChange={(e) => setForm((f) => ({ ...f, clientEmail: e.target.value }))} className="mt-1.5 rounded-lg" placeholder="client@exemple.fr" />
              </div>
              <div>
                <Label htmlFor="clientCompany">Société</Label>
                <Input id="clientCompany" value={form.clientCompany} onChange={(e) => setForm((f) => ({ ...f, clientCompany: e.target.value }))} className="mt-1.5 rounded-lg" placeholder="Optionnel" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="subject">Objet</Label>
                <div className="mt-1.5 flex gap-2">
                  <Input id="subject" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} className="flex-1 rounded-lg" placeholder="ex. Prestation de recrutement" />
                  <Tooltip content="Suggérer un objet à partir du client (Ollama)">
                    <Button type="button" variant="outline" size="sm" onClick={() => suggestSubjectAi()} disabled={suggestSubjectLoading || !form.clientName.trim()} className="shrink-0 gap-1.5 rounded-lg">
                      {suggestSubjectLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      IA
                    </Button>
                  </Tooltip>
                </div>
              </div>
              <div>
                <Label htmlFor="validUntil">Valide jusqu&apos;au</Label>
                <Input id="validUntil" type="date" value={form.validUntil} onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="issueDate">Date d&apos;émission</Label>
                <Input id="issueDate" type="date" value={form.issueDate} onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))} className="mt-1.5 rounded-lg" />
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
                  className="mt-1.5 rounded-lg max-w-[120px]"
                />
              </div>
              <div>
                <Label htmlFor="paymentTerms">Conditions de paiement</Label>
                <Input id="paymentTerms" value={form.paymentTerms} onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))} className="mt-1.5 rounded-lg" placeholder="ex. 30 jours net" />
              </div>
              <div>
                <Label htmlFor="clientReference">Réf. client / N° BC</Label>
                <Input id="clientReference" value={form.clientReference} onChange={(e) => setForm((f) => ({ ...f, clientReference: e.target.value }))} className="mt-1.5 rounded-lg" placeholder="Optionnel" />
              </div>
              <div>
                <Label htmlFor="language">Langue</Label>
                <select id="language" value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))} className="mt-1.5 w-full rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-3 py-2 text-sm dark:border-[var(--gray-700)]">
                  <option value="FR">Français</option>
                  <option value="EN">English</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="note">Note</Label>
                <Textarea id="note" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="mt-1.5 min-h-[80px] rounded-lg" rows={3} placeholder="Remarques ou conditions..." />
              </div>
            </CardContent>
          </Card>
          <Card ref={linesCardRef} className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardHeader>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Lignes</CardTitle>
                  <p className="text-sm text-[var(--gray-500)]">Description, quantité, prix unitaire HT et TVA par ligne.</p>
                </div>
                <div className="rounded-lg bg-[var(--primary)]/10 px-4 py-2 text-sm">
                  <span className="font-semibold text-[var(--primary)]">
                    Total HT : {formatDevisCurrency(editTotals.totals.totalHtCents)} · TVA : {formatDevisCurrency(editTotals.totals.totalTvaCents)} · TTC : {formatDevisCurrency(editTotals.totals.totalTtcCents)} {devis.currency}
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={addLine} className="rounded-lg">+ Ajouter une ligne</Button>
                <Tooltip content="Suggérer des lignes à partir de l'objet et du client (Ollama)">
                  <Button type="button" variant="outline" size="sm" onClick={() => suggestLinesAi()} disabled={suggestLinesLoading} className="gap-1.5 rounded-lg border-[var(--primary)]/50 text-[var(--primary)]">
                    {suggestLinesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Suggérer avec l&apos;IA
                  </Button>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {lineItems.map((li, i) => (
                <div key={i} className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-sm p-3">
                  <div className="min-w-[200px] flex-1">
                    <Label className="text-xs">Description</Label>
                    <Input value={li.description} onChange={(e) => updateLine(i, "description", e.target.value)} className="mt-1" />
                  </div>
                  <div className="w-20">
                    <Label className="text-xs">Unité</Label>
                    <Input value={li.unit ?? DEFAULT_UNIT} onChange={(e) => updateLine(i, "unit", e.target.value)} className="mt-1" placeholder="unité" />
                  </div>
                  <div className="w-24">
                    <Label className="text-xs">Qté</Label>
                    <Input type="number" min={0.001} step={0.01} value={li.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} className="mt-1" />
                  </div>
                  <div className="w-28">
                    <Label className="text-xs">Prix unit. (€)</Label>
                    <Input
                      type="number"
                      min={0}
                      step={0.01}
                      value={li.unitPriceCents ? (li.unitPriceCents / 100).toFixed(2) : ""}
                      onChange={(e) => updateLine(i, "unitPriceCents", Math.round(parseFloat(e.target.value || "0") * 100))}
                      className="mt-1"
                    />
                  </div>
                  <div className="w-16">
                    <Label className="text-xs">Remise %</Label>
                    <Input type="number" min={0} max={100} step={0.5} value={li.discountPercent ?? 0} onChange={(e) => updateLine(i, "discountPercent", parseFloat(e.target.value || "0") || 0)} className="mt-1" />
                  </div>
                  <div className="w-16">
                    <Label className="text-xs">TVA %</Label>
                    <Input type="number" min={0} max={100} step={0.5} value={li.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT} onChange={(e) => updateLine(i, "taxRatePercent", parseFloat(e.target.value || "20") || 20)} className="mt-1" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(i)} disabled={lineItems.length <= 1}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="sticky bottom-0 left-0 right-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] bg-[var(--card)] px-4 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_12px_rgba(0,0,0,0.2)] sm:px-6">
            {isDirty && (
              <span className="mr-auto text-sm text-amber-600 dark:text-amber-400">Modifications non enregistrées</span>
            )}
            <span className={`text-sm font-medium text-[var(--foreground)] ${isDirty ? "" : "mr-auto"}`}>
              TTC : {formatDevisCurrency(editTotals.totals.totalTtcCents)} {devis.currency}
            </span>
            <Button type="button" variant="outline" onClick={() => { setEditing(false); setIsDirty(false); isDirtyRef.current = false; }} className="rounded-xl" size="lg">Annuler</Button>
            <Button type="submit" disabled={saving} className="gap-2 rounded-xl" size="lg">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Enregistrer
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
