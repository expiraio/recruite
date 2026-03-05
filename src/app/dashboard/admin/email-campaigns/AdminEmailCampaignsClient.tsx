"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Send, Users, Loader2, AlertTriangle, Eye, TestTube, History, RefreshCw } from "lucide-react";

const AUDIENCE_OPTIONS: { value: "all" | "candidates" | "recruiters" | "agency"; label: string }[] = [
  { value: "all", label: "Tous les utilisateurs (candidats + recruteurs + agences)" },
  { value: "candidates", label: "Candidats uniquement" },
  { value: "recruiters", label: "Recruteurs uniquement" },
  { value: "agency", label: "Agences uniquement" },
];

const AUDIENCE_LABEL: Record<string, string> = {
  all: "tous",
  candidates: "candidats",
  recruiters: "recruteurs",
  agency: "agences",
};

type CampaignResult = {
  id?: string;
  subject: string;
  audience: string;
  sent: number;
  failed: number;
  total: number;
  errors?: string[];
  at: string;
};

const MAX_HISTORY = 30;

type PromoTemplate = { id: string; label: string; subject: string; html: string };

export function AdminEmailCampaignsClient() {
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [audience, setAudience] = useState<"all" | "candidates" | "recruiters" | "agency">("all");
  const [promoTemplates, setPromoTemplates] = useState<PromoTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [countLoading, setCountLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [history, setHistory] = useState<CampaignResult[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const confirmModalRef = useRef<HTMLDivElement>(null);

  const fetchCount = useCallback(() => {
    setCountLoading(true);
    fetch(`/api/admin/email-campaigns?audience=${audience}`)
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((data) => setCount(typeof data.count === "number" ? data.count : 0))
      .catch(() => setCount(null))
      .finally(() => setCountLoading(false));
  }, [audience]);

  useEffect(() => {
    fetchCount();
  }, [fetchCount]);

  const fetchHistory = useCallback(() => {
    setHistoryLoading(true);
    fetch("/api/admin/email-campaigns?history=1")
      .then((r) => (r.ok ? r.json() : { campaigns: [] }))
      .then((data) => {
        const list = Array.isArray(data.campaigns) ? data.campaigns : [];
        setHistory(
          list.map((c: { id: string; subject: string; audience: string; sentCount: number; failedCount: number; totalCount: number; errors?: string[]; createdAt: string }) => ({
            id: c.id,
            subject: c.subject,
            audience: c.audience,
            sent: c.sentCount,
            failed: c.failedCount,
            total: c.totalCount,
            errors: c.errors,
            at: c.createdAt,
          }))
        );
      })
      .catch(() => setHistory([]))
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    fetch("/api/admin/email-campaigns?templates=1")
      .then((r) => (r.ok ? r.json() : { templates: [] }))
      .then((data) => setPromoTemplates(Array.isArray(data.templates) ? data.templates : []))
      .catch(() => setPromoTemplates([]));
  }, []);

  function applyPromoTemplate(templateId: string) {
    const t = promoTemplates.find((x) => x.id === templateId);
    if (t) {
      setSubject(t.subject);
      setBodyHtml(t.html);
      setShowPreview(false);
    }
  }

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  useEffect(() => {
    if (confirmOpen && confirmModalRef.current) {
      const firstFocusable = confirmModalRef.current.querySelector<HTMLElement>("button");
      firstFocusable?.focus();
    }
  }, [confirmOpen]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !bodyHtml.trim()) {
      toast.error("Renseignez l'objet et le contenu du message.");
      return;
    }
    setConfirmOpen(true);
  }

  async function handleSendTest() {
    if (!subject.trim() || !bodyHtml.trim()) {
      toast.error("Renseignez l'objet et le contenu avant d'envoyer un test.");
      return;
    }
    setTestSending(true);
    try {
      const res = await fetch("/api/admin/email-campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), bodyHtml: bodyHtml.trim(), audience, test: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de l'envoi du test.");
        return;
      }
      toast.success("Email test envoyé à votre adresse.");
    } catch {
      toast.error("Erreur réseau. Réessayez.");
    } finally {
      setTestSending(false);
    }
  }

  async function handleConfirmSend() {
    setConfirmOpen(false);
    setSending(true);
    try {
      const res = await fetch("/api/admin/email-campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), bodyHtml: bodyHtml.trim(), audience }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de l'envoi");
        return;
      }
      if (data.failed > 0) {
        toast.warning(`${data.sent} envoyés, ${data.failed} erreurs.`);
      } else {
        toast.success(`${data.sent} email${data.sent !== 1 ? "s" : ""} envoyé${data.sent !== 1 ? "s" : ""}.`);
      }
      if (data.campaign) {
        setHistory((prev) => [
          {
            id: data.campaign.id,
            subject: data.campaign.subject,
            audience: data.campaign.audience,
            sent: data.campaign.sentCount,
            failed: data.campaign.failedCount,
            total: data.campaign.totalCount,
            errors: data.campaign.errors,
            at: data.campaign.createdAt,
          },
          ...prev.filter((r) => r.id !== data.campaign.id).slice(0, MAX_HISTORY - 1),
        ]);
      }
      fetchHistory(true);
      fetchCount();
    } catch {
      toast.error("Erreur réseau. Réessayez.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="card-exsit overflow-hidden">
        <CardContent className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
            <Mail className="h-5 w-5 text-[var(--primary)]" />
            Nouvelle campagne email
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Envoi d&apos;un email à tous les utilisateurs actifs (comptes non supprimés). Maximum 500 destinataires par envoi. Pensez à inclure un lien de désinscription si nécessaire (RGPD).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {promoTemplates.length > 0 && (
              <div>
                <Label htmlFor="campaign-template">Modèle promotionnel</Label>
                <select
                  id="campaign-template"
                  value={selectedTemplateId}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSelectedTemplateId(v);
                    if (v) applyPromoTemplate(v);
                  }}
                  className="mt-1.5 block max-w-xl rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                >
                  <option value="">Aucun (saisie libre)</option>
                  {promoTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Choisir un modèle remplit l&apos;objet et le contenu. Vous pouvez les modifier ensuite.
                </p>
              </div>
            )}
            <div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="campaign-subject">Objet du message</Label>
                <span className={`text-xs ${subject.length >= 450 ? "text-amber-600" : "text-[var(--muted-foreground)]"}`}>
                  {subject.length}/500
                </span>
              </div>
              <Input
                id="campaign-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex. Nouveautés de la CVthèque — mars 2025"
                className="mt-1.5 max-w-xl"
                maxLength={500}
                required
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="campaign-body">Contenu (HTML)</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showPreview ? "Masquer l’aperçu" : "Aperçu"}
                </Button>
              </div>
              <textarea
                id="campaign-body"
                value={bodyHtml}
                onChange={(e) => setBodyHtml(e.target.value)}
                placeholder="<p>Bonjour,</p><p>...</p>"
                rows={10}
                className="mt-1.5 w-full max-w-2xl rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 font-mono text-sm"
                required
              />
              {showPreview && bodyHtml.trim() && (
                <div className="mt-2 max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                  <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">Aperçu du rendu</p>
                  <div
                    className="prose prose-sm max-w-none text-[var(--foreground)]"
                    dangerouslySetInnerHTML={{ __html: bodyHtml }}
                  />
                </div>
              )}
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                HTML accepté. Pensez à un message lisible et à un lien de désinscription si applicable.
              </p>
            </div>

            <div>
              <Label>Destinataires</Label>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                {AUDIENCE_OPTIONS.map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="audience"
                      value={opt.value}
                      checked={audience === opt.value}
                      onChange={() => setAudience(opt.value)}
                      className="h-4 w-4 border-[var(--input)] text-[var(--primary)]"
                    />
                    <span className="text-sm text-[var(--foreground)]">{opt.label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                {countLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
                {countLoading ? "Chargement…" : count != null ? `${count} destinataire${count !== 1 ? "s" : ""}` : "—"}
              </p>
              {count != null && count > 200 && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-amber-600">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Envoi en masse : les fournisseurs d’email peuvent appliquer des limites (ex. Resend). En cas d’échec, renvoyez par segment.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleSendTest}
                disabled={testSending || sending || !subject.trim() || !bodyHtml.trim()}
                className="gap-2"
              >
                {testSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
                {testSending ? "Envoi…" : "Envoyer un email test"}
              </Button>
              <Button type="submit" disabled={sending || !subject.trim() || !bodyHtml.trim()} className="gap-2">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Envoi en cours…" : "Envoyer la campagne"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {confirmOpen && (
        <div
          ref={confirmModalRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-campaign-title"
          onClick={() => setConfirmOpen(false)}
        >
          <Card
            className="card-exsit w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="confirm-campaign-title" className="font-semibold text-[var(--foreground)]">Confirmer l&apos;envoi</h3>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    Vous allez envoyer cet email à <strong>{count ?? 0} destinataire{(count ?? 0) !== 1 ? "s" : ""}</strong> ({AUDIENCE_LABEL[audience] ?? audience}). Cette action est irréversible.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button onClick={() => setConfirmOpen(false)} variant="outline" size="sm">
                      Annuler
                    </Button>
                    <Button onClick={handleConfirmSend} size="sm" className="gap-1.5 bg-amber-600 hover:bg-amber-700">
                      <Send className="h-4 w-4" />
                      Envoyer
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="card-exsit overflow-hidden border-[var(--primary)]/20" aria-live="polite" aria-busy={historyLoading}>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                <History className="h-5 w-5 text-[var(--primary)]" />
                Historique des campagnes
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => fetchHistory(false)}
                disabled={historyLoading}
              >
                {historyLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Rafraîchir
              </Button>
            </div>
            {historyLoading && history.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Chargement…
              </p>
            ) : history.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Aucune campagne envoyée pour l&apos;instant.</p>
            ) : (
              <ul className="mt-3 space-y-3" role="list">
                {history.map((r, i) => (
                  <li key={r.id ?? i} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-sm">
                    <p className="font-medium text-[var(--foreground)]">{r.subject}</p>
                    <p className="mt-0.5 text-[var(--muted-foreground)]">
                      {r.sent} envoyé{r.sent !== 1 ? "s" : ""}, {r.failed} erreur{r.failed !== 1 ? "s" : ""} — {AUDIENCE_LABEL[r.audience] ?? r.audience} · {new Date(r.at).toLocaleString("fr-FR")}
                    </p>
                    {r.errors && r.errors.length > 0 && (
                      <ul className="mt-1.5 max-h-20 overflow-auto rounded bg-[var(--muted)]/50 px-2 py-1 text-xs font-mono text-[var(--muted-foreground)]">
                        {r.errors.slice(0, 3).map((err, j) => (
                          <li key={j}>{err}</li>
                        ))}
                        {r.errors.length > 3 && <li>… et {r.errors.length - 3} autres</li>}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
    </div>
  );
}
