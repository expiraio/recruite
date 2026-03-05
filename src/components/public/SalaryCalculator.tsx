"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Info, RotateCcw } from "lucide-react";

// Heures travaillées par an (35h/semaine × 52 semaines, base France)
export const HOURS_PER_YEAR = 35 * 52;
const MONTHS_PRIME_OPTIONS = [12, 13, 14, 15, 16] as const;
const WORK_TIME_OPTIONS = [100, 90, 80, 70, 60, 50] as const;
const TAX_RATE_OPTIONS = [0, 5, 10, 11, 15, 20, 25, 30] as const;

export type SalaryStatus = "non-cadre" | "cadre";
const COEFF: Record<SalaryStatus, number> = {
  "non-cadre": 0.78,
  cadre: 0.75,
};

function parseNum(s: string): number | null {
  const v = s.replace(/\s/g, "").replace(",", ".");
  const n = parseFloat(v);
  return typeof n === "number" && !Number.isNaN(n) && n > 0 ? n : null;
}

export function formatSalaryEur(n: number, compact = false): string {
  if (compact && n >= 1000) return `${(n / 1000).toFixed(1)} K€`;
  return `${Math.round(n).toLocaleString("fr-FR")} €`;
}

export interface SalaryCalculatorProps {
  variant?: "public" | "dashboard";
  className?: string;
}

export function SalaryCalculator({ variant = "public", className }: SalaryCalculatorProps) {
  const [inputMode, setInputMode] = useState<"horaire" | "mensuel" | "annuel">("annuel");
  const [brutHoraire, setBrutHoraire] = useState("");
  const [brutMensuel, setBrutMensuel] = useState("");
  const [brutAnnual, setBrutAnnual] = useState("");
  const [status, setStatus] = useState<SalaryStatus>("non-cadre");
  const [workTimePct, setWorkTimePct] = useState(100);
  const [monthsPrime, setMonthsPrime] = useState<number>(12);
  const [taxRatePct, setTaxRatePct] = useState(0);
  const [netAnnual, setNetAnnual] = useState("");

  const coeff = COEFF[status];

  const brutAnnualNum = useMemo(() => {
    if (inputMode === "annuel") {
      const n = parseNum(brutAnnual);
      return n != null ? (n < 1000 ? n * 1000 : n) : null;
    }
    if (inputMode === "mensuel") {
      const n = parseNum(brutMensuel);
      return n != null ? (n < 1000 ? n * 1000 : n) * 12 : null;
    }
    if (inputMode === "horaire") {
      const n = parseNum(brutHoraire);
      return n != null ? n * HOURS_PER_YEAR : null;
    }
    return null;
  }, [inputMode, brutAnnual, brutMensuel, brutHoraire]);

  const brutAnnualAdjusted =
    brutAnnualNum != null ? (brutAnnualNum * workTimePct) / 100 : null;

  const netAnnualNum =
    brutAnnualAdjusted != null ? Math.round(brutAnnualAdjusted * coeff) : null;
  const netMensuelFromMonths =
    netAnnualNum != null ? netAnnualNum / monthsPrime : null;
  const netHoraireNum =
    netAnnualNum != null ? netAnnualNum / HOURS_PER_YEAR : null;
  const netAfterTax =
    netAnnualNum != null && taxRatePct > 0
      ? Math.round(netAnnualNum * (1 - taxRatePct / 100))
      : netAnnualNum;
  const netMensuelAfterTax =
    netAfterTax != null && taxRatePct > 0
      ? netAfterTax / monthsPrime
      : netMensuelFromMonths;

  const netInputNum = parseNum(netAnnual);
  const netInputAdjusted =
    netInputNum != null ? (netInputNum < 1000 ? netInputNum * 1000 : netInputNum) : null;
  const computedBrut =
    netInputAdjusted != null ? Math.round(netInputAdjusted / coeff) : null;

  const clearBrut = () => {
    setBrutHoraire("");
    setBrutMensuel("");
    setBrutAnnual("");
  };

  const clearNet = () => setNetAnnual("");

  return (
    <div className={className}>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 rounded-xl border-[var(--border)] shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-semibold text-[var(--foreground)]">
                Indiquez votre salaire brut
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearBrut}
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Effacer
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {(["annuel", "mensuel", "horaire"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInputMode(mode)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    inputMode === mode
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "bg-[var(--muted)]/60 text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
                  }`}
                >
                  {mode === "annuel" && "Annuel brut"}
                  {mode === "mensuel" && "Mensuel brut"}
                  {mode === "horaire" && "Horaire brut"}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-4">
              {inputMode === "annuel" && (
                <div>
                  <Label htmlFor="brut-annuel" className="text-sm">
                    Salaire brut annuel (€)
                  </Label>
                  <Input
                    id="brut-annuel"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex. 45000 ou 45"
                    value={brutAnnual}
                    onChange={(e) => setBrutAnnual(e.target.value)}
                    className="mt-1.5 h-10 rounded-lg"
                  />
                </div>
              )}
              {inputMode === "mensuel" && (
                <div>
                  <Label htmlFor="brut-mensuel" className="text-sm">
                    Salaire brut mensuel (€)
                  </Label>
                  <Input
                    id="brut-mensuel"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex. 3750"
                    value={brutMensuel}
                    onChange={(e) => setBrutMensuel(e.target.value)}
                    className="mt-1.5 h-10 rounded-lg"
                  />
                </div>
              )}
              {inputMode === "horaire" && (
                <div>
                  <Label htmlFor="brut-horaire" className="text-sm">
                    Taux horaire brut (€)
                  </Label>
                  <Input
                    id="brut-horaire"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex. 24,73"
                    value={brutHoraire}
                    onChange={(e) => setBrutHoraire(e.target.value)}
                    className="mt-1.5 h-10 rounded-lg"
                  />
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    Base 35 h/semaine × 52 semaines = {HOURS_PER_YEAR} h/an
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-sm">Statut</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as SalaryStatus)}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="non-cadre">
                      Salarié non-cadre (-22 % cotisations)
                    </SelectItem>
                    <SelectItem value="cadre">
                      Salarié cadre (-25 % cotisations)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Temps de travail</Label>
                <Select
                  value={String(workTimePct)}
                  onValueChange={(v) => setWorkTimePct(Number(v))}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WORK_TIME_OPTIONS.map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {p} %
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Mois de prime conventionnelle</Label>
                <Select
                  value={String(monthsPrime)}
                  onValueChange={(v) => setMonthsPrime(Number(v))}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS_PRIME_OPTIONS.map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} mois
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Prélèvement à la source (optionnel)</Label>
                <Select
                  value={String(taxRatePct)}
                  onValueChange={(v) => setTaxRatePct(Number(v))}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TAX_RATE_OPTIONS.map((r) => (
                      <SelectItem key={r} value={String(r)}>
                        {r === 0 ? "Aucun" : `${r} %`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {netAnnualNum != null && (
              <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--primary)]/5 p-4 space-y-3">
                <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Résultat salaire net
                </p>
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">Horaire net</span>
                    <span className="font-medium">{formatSalaryEur(netHoraireNum ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">
                      Mensuel net ({monthsPrime} mois)
                    </span>
                    <span className="font-medium">
                      {formatSalaryEur(netMensuelFromMonths ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">Annuel net</span>
                    <span className="text-lg font-bold text-[var(--primary)]">
                      {formatSalaryEur(netAnnualNum)}
                    </span>
                  </div>
                  {taxRatePct > 0 && (
                    <>
                      <div className="border-t border-[var(--border)] pt-2 mt-2" />
                      <div className="flex justify-between">
                        <span className="text-[var(--muted-foreground)]">
                          Mensuel net après impôts
                        </span>
                        <span className="font-medium">
                          {formatSalaryEur(netMensuelAfterTax ?? 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--muted-foreground)]">
                          Annuel net après impôts
                        </span>
                        <span className="font-bold text-[var(--primary)]">
                          {formatSalaryEur(netAfterTax ?? 0)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-xl border-[var(--border)] shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[var(--foreground)]">
                  Net → Brut
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearNet}
                  className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Salaire net annuel pour estimer le brut (même statut).
              </p>
              <div className="mt-4">
                <Label htmlFor="net-annuel" className="text-sm">
                  Salaire net annuel (€)
                </Label>
                <Input
                  id="net-annuel"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex. 35100"
                  value={netAnnual}
                  onChange={(e) => setNetAnnual(e.target.value)}
                  className="mt-1.5 h-10 rounded-lg"
                />
              </div>
              {computedBrut != null && (
                <p className="mt-4 rounded-lg bg-[var(--primary)]/10 p-3">
                  <span className="text-sm text-[var(--muted-foreground)]">
                    Salaire brut estimé :
                  </span>{" "}
                  <span className="text-xl font-bold text-[var(--primary)]">
                    {formatSalaryEur(computedBrut)}
                  </span>
                  <span className="text-sm text-[var(--muted-foreground)]"> / an</span>
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-[var(--primary)]/20 bg-[var(--muted)]/5">
            <CardContent className="p-6">
              <div className="flex gap-3">
                <Info className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                <div className="text-sm text-[var(--muted-foreground)] space-y-2">
                  <p className="font-medium text-[var(--foreground)]">
                    Estimation indicative
                  </p>
                  <p>
                    Les coefficients (non-cadre ~78 %, cadre ~75 %) donnent une estimation des cotisations salariales.
                    Le résultat peut varier selon votre situation (tranche d&apos;imposition, zone, exonérations).
                    Pour une estimation officielle, utilisez le simulateur Urssaf ou le simulateur de l&apos;impôt sur le revenu (DGFiP).
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
