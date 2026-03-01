"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Euro, Info } from "lucide-react";

// Coefficient indicatif après charges portage / freelance (ordre de grandeur)
const PORTAGE_NET_COEFF = 0.65;
const FREELANCE_NET_COEFF = 0.72;

export default function TJMCalculatorPage() {
  const [tjm, setTjm] = useState("");
  const [daysPerMonth, setDaysPerMonth] = useState("18");

  const tjmNum = tjm.trim()
    ? (() => {
        const n = parseFloat(tjm.replace(/\s/g, "").replace(",", "."));
        return Number.isNaN(n) || n <= 0 ? null : n;
      })()
    : null;
  const daysNum = daysPerMonth.trim()
    ? (() => {
        const n = parseFloat(daysPerMonth.replace(",", "."));
        return Number.isNaN(n) || n <= 0 || n > 22 ? null : n;
      })()
    : 18;

  const caMonth = tjmNum != null && daysNum != null ? tjmNum * daysNum : null;
  const netPortage = caMonth != null ? Math.round(caMonth * PORTAGE_NET_COEFF) : null;
  const netFreelance = caMonth != null ? Math.round(caMonth * FREELANCE_NET_COEFF) : null;
  const equivBrutAnnual = netPortage != null ? Math.round((netPortage * 12) / 0.78) : null;

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/tools/salary" className="hover:text-foreground">Outils</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Simulateur TJM</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
        <Euro className="h-7 w-7 text-[var(--primary)]" />
        Simulateur TJM / portage salarial
      </h1>
      <p className="mt-1 text-muted-foreground">
        Estimation du net mensuel à partir de votre TJM et du nombre de jours facturés (portage ou freelance).
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="card-linkedin">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-foreground">Paramètres</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="tjm">TJM (€)</Label>
                <Input
                  id="tjm"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex. 500, 650"
                  value={tjm}
                  onChange={(e) => setTjm(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-0.5 text-xs text-muted-foreground">Taux journalier moyen facturé</p>
              </div>
              <div>
                <Label htmlFor="days">Jours facturés par mois</Label>
                <Input
                  id="days"
                  type="text"
                  inputMode="decimal"
                  placeholder="18"
                  value={daysPerMonth}
                  onChange={(e) => setDaysPerMonth(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-0.5 text-xs text-muted-foreground">En moyenne (ex. 18 à 20)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-linkedin">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-foreground">Résultat estimé</h2>
            {caMonth != null && tjmNum != null && (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  CA mensuel : {tjmNum} € × {daysNum} j = <strong>{Math.round(caMonth)} €</strong>
                </p>
                <div className="rounded-lg bg-[var(--primary)]/10 p-4">
                  <p className="text-sm font-medium text-muted-foreground">Net mensuel (portage salarial)</p>
                  <p className="text-2xl font-bold text-[var(--primary)]">{netPortage} €</p>
                  <p className="mt-1 text-xs text-muted-foreground">~{PORTAGE_NET_COEFF * 100} % du CA après charges</p>
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <p className="text-sm font-medium text-muted-foreground">Net mensuel (freelance / EURL)</p>
                  <p className="text-xl font-semibold text-foreground">{netFreelance} €</p>
                  <p className="mt-1 text-xs text-muted-foreground">~{FREELANCE_NET_COEFF * 100} % du CA (ordre de grandeur)</p>
                </div>
                {equivBrutAnnual != null && (
                  <p className="text-xs text-muted-foreground">
                    Équivalent brut annuel salarié (indicatif) : ~{(equivBrutAnnual / 1000).toFixed(0)} K€
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="card-linkedin mt-6 border-[var(--primary)]/20">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="h-5 w-5 shrink-0 text-[var(--primary)]" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Estimation indicative</p>
              <p className="mt-1">
                Les coefficients (portage ~65 %, freelance ~72 %) varient selon la société de portage, le statut et la fiscalité.
                Prenez contact avec un expert comptable ou une société de portage pour une simulation personnalisée.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
