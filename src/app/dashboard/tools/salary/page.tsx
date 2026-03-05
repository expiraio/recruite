"use client";

import Link from "next/link";
import { Calculator } from "lucide-react";
import { BackLink } from "@/components/dashboard/BackLink";
import { SalaryCalculator } from "@/components/public/SalaryCalculator";

export default function SalaryCalculatorPage() {
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/tools" label="Retour aux outils" />

      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[var(--foreground)]">
          <Calculator className="h-7 w-7 text-[var(--primary)]" />
          Calcul salaire brut en net
        </h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Estimation personnalisable pour la France (cotisations salariales). Disponible aussi en{" "}
          <Link href="/outils/calculateur-salaire" className="text-[var(--primary)] hover:underline">
            version publique
          </Link>
          .
        </p>
      </header>

      <SalaryCalculator variant="dashboard" />
    </div>
  );
}
