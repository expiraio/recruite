"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Save, Percent, FileText, Hash } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

type VatRate = { label: string; ratePercent: number; code?: string };
type DevisSettings = {
  id: string;
  referencePrefix: string | null;
  defaultCurrency: string | null;
  defaultVatRatePercent: number | null;
  defaultPaymentTerms: string | null;
  vatRates: VatRate[] | null;
  paymentTermsList: string[] | null;
};

const DEFAULT_VAT: VatRate[] = [
  { label: "TVA 20%", ratePercent: 20, code: "20" },
  { label: "TVA 10%", ratePercent: 10, code: "10" },
  { label: "TVA 5.5%", ratePercent: 5.5, code: "5.5" },
  { label: "TVA 0%", ratePercent: 0, code: "0" },
];
const DEFAULT_TERMS = ["À réception", "30 jours net", "45 jours fin de mois", "60 jours net"];
const CURRENCIES = [
  { value: "EUR", label: "EUR (€)" },
  { value: "USD", label: "USD ($)" },
  { value: "GBP", label: "GBP (£)" },
  { value: "CHF", label: "CHF" },
];

export default function DevisSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [referencePrefix, setReferencePrefix] = useState("DEVIS");
  const [defaultCurrency, setDefaultCurrency] = useState("EUR");
  const [defaultVatRatePercent, setDefaultVatRatePercent] = useState<number>(20);
  const [defaultPaymentTerms, setDefaultPaymentTerms] = useState("");
  const [vatRates, setVatRates] = useState<VatRate[]>(DEFAULT_VAT);
  const [paymentTermsList, setPaymentTermsList] = useState<string[]>(DEFAULT_TERMS);
  const [newVatLabel, setNewVatLabel] = useState("");
  const [newVatPercent, setNewVatPercent] = useState("");
  const [newTerm, setNewTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"numero" | "devise" | "tva" | "paiement">("numero");

  useEffect(() => {
    fetch("/api/recruiters/devis-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((s: DevisSettings | null) => {
        if (s) {
          setReferencePrefix((s.referencePrefix ?? "DEVIS").trim() || "DEVIS");
          setDefaultCurrency((s.defaultCurrency ?? "EUR").trim() || "EUR");
          setDefaultVatRatePercent(s.defaultVatRatePercent ?? 20);
          setDefaultPaymentTerms(s.defaultPaymentTerms ?? "");
          setVatRates(Array.isArray(s.vatRates) && s.vatRates.length > 0 ? (s.vatRates as VatRate[]) : DEFAULT_VAT);
          setPaymentTermsList(Array.isArray(s.paymentTermsList) && s.paymentTermsList.length > 0 ? (s.paymentTermsList as string[]) : DEFAULT_TERMS);
        }
      })
      .catch(() => toast.error("Erreur chargement"))
      .finally(() => setLoading(false));
  }, []);

  const addVatRate = () => {
    const pct = parseFloat(newVatPercent);
    if (!newVatLabel.trim() || isNaN(pct) || pct < 0 || pct > 100) return;
    setVatRates((prev) => [...prev, { label: newVatLabel.trim(), ratePercent: pct, code: String(pct) }]);
    setNewVatLabel("");
    setNewVatPercent("");
  };
  const removeVatRate = (i: number) => setVatRates((prev) => prev.filter((_, idx) => idx !== i));
  const addPaymentTerm = () => {
    if (!newTerm.trim()) return;
    setPaymentTermsList((prev) => (prev.includes(newTerm.trim()) ? prev : [...prev, newTerm.trim()]));
    setNewTerm("");
  };
  const removePaymentTerm = (i: number) => setPaymentTermsList((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/recruiters/devis-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referencePrefix: referencePrefix.trim() || null,
          defaultCurrency: defaultCurrency.trim() || null,
          defaultVatRatePercent: defaultVatRatePercent,
          defaultPaymentTerms: defaultPaymentTerms.trim() || null,
          vatRates,
          paymentTermsList,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur");
        return;
      }
      await res.json();
      toast.success("Paramètres enregistrés");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement des paramètres devis…</span>
        <div className="h-10 w-32 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-4 w-72 rounded bg-[var(--muted)]/70 animate-pulse" />
          </div>
        </div>
        <Card className="overflow-hidden rounded-xl border-[var(--border)]">
          <CardHeader className="border-b border-[var(--border)]">
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-9 w-24 rounded-lg bg-[var(--muted)] animate-pulse" />
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <div className="h-4 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-10 w-full max-w-xs rounded-lg bg-[var(--muted)] animate-pulse" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-28 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-10 w-full max-w-[200px] rounded-lg bg-[var(--muted)] animate-pulse" />
            </div>
            <div className="pt-4">
              <div className="h-10 w-28 rounded-lg bg-[var(--muted)] animate-pulse" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis" label="Retour aux devis" />
      <PageHeader
        title="Paramètres Devis"
        description="Taux TVA et conditions de paiement par défaut."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-sm" role="tablist" aria-label="Sections des paramètres">
          <button type="button" role="tab" aria-selected={activeTab === "numero"} onClick={() => setActiveTab("numero")} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${activeTab === "numero" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}><Hash className="h-4 w-4 shrink-0" />Numérotation</button>
          <button type="button" role="tab" aria-selected={activeTab === "devise"} onClick={() => setActiveTab("devise")} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${activeTab === "devise" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}>Devise</button>
          <button type="button" role="tab" aria-selected={activeTab === "tva"} onClick={() => setActiveTab("tva")} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${activeTab === "tva" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}><Percent className="h-4 w-4 shrink-0" />TVA</button>
          <button type="button" role="tab" aria-selected={activeTab === "paiement"} onClick={() => setActiveTab("paiement")} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${activeTab === "paiement" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "text-[var(--muted-foreground)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}><FileText className="h-4 w-4 shrink-0" />Paiement</button>
        </div>
        {activeTab === "numero" && (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Hash className="h-4 w-4 text-[var(--gray-500)]" />
              Numérotation des devis
            </CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Préfixe utilisé pour les références (ex. DEVIS-2025-001, QUOTE-2025-001).</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="referencePrefix">Préfixe</Label>
              <Input
                id="referencePrefix"
                type="text"
                maxLength={20}
                placeholder="DEVIS"
                value={referencePrefix}
                onChange={(e) => setReferencePrefix(e.target.value.replace(/[^A-Za-z0-9_-]/g, ""))}
                className="mt-1.5 max-w-[180px] rounded-lg font-mono"
              />
              <p className="mt-1 text-xs text-[var(--gray-500)]">Lettres, chiffres, tirets et underscores uniquement. Ex. : DEVIS, QUOTE, PROFORMA</p>
            </div>
          </CardContent>
        </Card>
        )}
        {activeTab === "devise" && (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="text-[var(--gray-500)]" aria-hidden>€</span>
              Devise par défaut
            </CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Devise utilisée pour les nouveaux devis.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="defaultCurrency">Devise</Label>
              <select
                id="defaultCurrency"
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className="mt-1.5 flex h-10 max-w-[180px] rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] dark:border-[var(--gray-700)]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
        )}
        {activeTab === "tva" && (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="h-4 w-4 text-[var(--gray-500)]" />
              TVA par défaut
            </CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Taux appliqué par défaut sur les nouvelles lignes de devis.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="defaultVat">Taux par défaut (%)</Label>
              <Input
                id="defaultVat"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={defaultVatRatePercent}
                onChange={(e) => setDefaultVatRatePercent(parseFloat(e.target.value || "0") || 0)}
                className="mt-1.5 max-w-[120px] rounded-lg"
              />
            </div>
            <div>
              <Label className="mb-2 block">Taux disponibles (liste)</Label>
              <ul className="space-y-2">
                {vatRates.map((v, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-lg border border-[var(--gray-200)] px-3 py-2 text-sm">
                    <span className="flex-1 font-medium">{v.label}</span>
                    <span className="text-[var(--gray-500)]">{v.ratePercent} %</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeVatRate(i)} className="text-red-600 hover:text-red-700">
                      Supprimer
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="Libellé (ex. TVA 20%)"
                  value={newVatLabel}
                  onChange={(e) => setNewVatLabel(e.target.value)}
                  className="max-w-[180px] rounded-lg"
                />
                <Input
                  type="number"
                  placeholder="%"
                  min={0}
                  max={100}
                  step={0.5}
                  value={newVatPercent}
                  onChange={(e) => setNewVatPercent(e.target.value)}
                  className="w-20 rounded-lg"
                />
                <Button type="button" variant="outline" size="sm" onClick={addVatRate} className="rounded-lg">
                  Ajouter
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}
        {activeTab === "paiement" && (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-[var(--gray-500)]" />
              Conditions de paiement
            </CardTitle>
            <p className="text-sm text-[var(--gray-500)]">Liste proposée sur les devis (sélection ou saisie libre).</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="defaultPaymentTerms">Condition par défaut</Label>
              <Input
                id="defaultPaymentTerms"
                value={defaultPaymentTerms}
                onChange={(e) => setDefaultPaymentTerms(e.target.value)}
                placeholder="ex. 30 jours net"
                className="mt-1.5 rounded-lg"
              />
            </div>
            <div>
              <Label className="mb-2 block">Liste des conditions</Label>
              <ul className="space-y-2">
                {paymentTermsList.map((t, i) => (
                  <li key={i} className="flex items-center justify-between rounded-lg border border-[var(--gray-200)] px-3 py-2 text-sm">
                    {t}
                    <Button type="button" variant="ghost" size="sm" onClick={() => removePaymentTerm(i)} className="text-red-600 hover:text-red-700">
                      Supprimer
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="ex. 45 jours fin de mois"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPaymentTerm())}
                  className="max-w-[240px] rounded-lg"
                />
                <Button type="button" variant="outline" size="sm" onClick={addPaymentTerm} className="rounded-lg">
                  Ajouter
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={saving} className="gap-2 rounded-xl" size="lg">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Link href="/dashboard/devis">
            <Button type="button" variant="outline" size="lg" className="rounded-xl">
              Annuler
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
