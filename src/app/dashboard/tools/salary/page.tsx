"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calculator, Info } from "lucide-react";

// Coefficient indicatif brut → net (cotisations + impôt moyen) — à affiner selon le profil
const BRUT_TO_NET_COEFF = 0.78;

export default function SalaryCalculatorPage() {
  const [brutAnnual, setBrutAnnual] = useState("");
  const [netAnnual, setNetAnnual] = useState("");

  const brutNum = brutAnnual.trim()
    ? (() => {
        const n = parseFloat(brutAnnual.replace(/\s/g, "").replace(",", "."));
        if (Number.isNaN(n) || n <= 0) return null;
        return n < 1000 ? n * 1000 : n; // "45" → 45000, "45000" → 45000
      })()
    : null;
  const netNum = netAnnual.trim()
    ? (() => {
        const n = parseFloat(netAnnual.replace(/\s/g, "").replace(",", "."));
        if (Number.isNaN(n) || n <= 0) return null;
        return n < 1000 ? n * 1000 : n;
      })()
    : null;

  const computedNet = brutNum != null && !Number.isNaN(brutNum) && brutNum > 0
    ? Math.round(brutNum * BRUT_TO_NET_COEFF)
    : null;
  const computedBrut = netNum != null && !Number.isNaN(netNum) && netNum > 0
    ? Math.round(netNum / BRUT_TO_NET_COEFF)
    : null;

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Calculateur salaire</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
        <Calculator className="h-7 w-7 text-[var(--primary)]" />
        Calculateur salaire brut / net
      </h1>
      <p className="mt-1 text-muted-foreground">
        Estimation indicative pour un salaire annuel en France (hors primes, avantages, cas particuliers).
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="card-linkedin">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-foreground">Brut → Net</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Saisissez votre salaire brut annuel (K€ ou €).
            </p>
            <div className="mt-4">
              <Label htmlFor="brut">Salaire brut annuel</Label>
              <Input
                id="brut"
                type="text"
                inputMode="decimal"
                placeholder="Ex. 45 ou 45000"
                value={brutAnnual}
                onChange={(e) => {
                  setBrutAnnual(e.target.value);
                  setNetAnnual("");
                }}
                className="mt-1"
              />
            </div>
            {computedNet != null && (
              <p className="mt-4 rounded-lg bg-[var(--primary)]/10 p-3 text-foreground">
                <span className="text-sm font-medium text-muted-foreground">Salaire net estimé :</span>{" "}
                <span className="text-xl font-bold text-[var(--primary)]">
                  {computedNet >= 1000 ? `${(computedNet / 1000).toFixed(1)} K€` : `${computedNet} €`}
                </span>
                {" "}/ an
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="card-linkedin">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-foreground">Net → Brut</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Saisissez votre salaire net annuel pour estimer le brut.
            </p>
            <div className="mt-4">
              <Label htmlFor="net">Salaire net annuel</Label>
              <Input
                id="net"
                type="text"
                inputMode="decimal"
                placeholder="Ex. 35 ou 35000"
                value={netAnnual}
                onChange={(e) => {
                  setNetAnnual(e.target.value);
                  setBrutAnnual("");
                }}
                className="mt-1"
              />
            </div>
            {computedBrut != null && (
              <p className="mt-4 rounded-lg bg-[var(--primary)]/10 p-3 text-foreground">
                <span className="text-sm font-medium text-muted-foreground">Salaire brut estimé :</span>{" "}
                <span className="text-xl font-bold text-[var(--primary)]">
                  {computedBrut >= 1000 ? `${(computedBrut / 1000).toFixed(1)} K€` : `${computedBrut} €`}
                </span>
                {" "}/ an
              </p>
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
                Le calcul utilise un coefficient moyen (cotisations salariales + impôt sur le revenu).
                Le résultat peut varier selon votre situation (statut, tranche d&apos;imposition, zone, etc.).
                Pour une estimation personnalisée, utilisez le simulateur officiel des urssaf ou de la DGFiP.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
