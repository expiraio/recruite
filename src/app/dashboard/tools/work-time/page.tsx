"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackLink } from "@/components/dashboard/BackLink";
import { Clock, Info } from "lucide-react";

const DEFAULT_DAYS_OFF_PER_YEAR = 25;
const DEFAULT_RTT = 10;
const WEEKDAYS_PER_YEAR = 261;

export default function WorkTimeCalculatorPage() {
  const [hoursPerWeek, setHoursPerWeek] = useState("35");
  const [daysOff, setDaysOff] = useState(String(DEFAULT_DAYS_OFF_PER_YEAR));
  const [rtt, setRtt] = useState(String(DEFAULT_RTT));

  const hWeek = parseFloat(hoursPerWeek.replace(",", "."));
  const dOff = parseFloat(daysOff.replace(",", "."));
  const rttVal = parseFloat(rtt.replace(",", "."));

  const valid = !Number.isNaN(hWeek) && hWeek > 0 && hWeek <= 60
    && !Number.isNaN(dOff) && dOff >= 0 && dOff <= 365
    && !Number.isNaN(rttVal) && rttVal >= 0 && rttVal <= 50;

  const workingDaysPerYear = Math.max(0, WEEKDAYS_PER_YEAR - dOff - rttVal);
  const hoursPerYear = valid ? Math.round(workingDaysPerYear * (hWeek / 5)) : null;
  const hoursPerMonth = hoursPerYear != null ? Math.round((hoursPerYear / 12) * 10) / 10 : null;

  return (
    <div>
      <BackLink href="/dashboard/tools" label="Retour aux outils" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)] flex items-center gap-2">
        <Clock className="h-7 w-7 text-[var(--primary)]" />
        Calculateur de temps de travail
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Estimez le nombre d&apos;heures travaillées par an selon votre temps de travail et vos congés.
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Paramètres</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="hweek">Heures par semaine</Label>
                <Input
                  id="hweek"
                  type="text"
                  inputMode="decimal"
                  placeholder="35"
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Ex. 35 (temps plein), 39, 32</p>
              </div>
              <div>
                <Label htmlFor="daysoff">Jours de congés par an</Label>
                <Input
                  id="daysoff"
                  type="text"
                  inputMode="decimal"
                  placeholder="25"
                  value={daysOff}
                  onChange={(e) => setDaysOff(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Congés payés (hors RTT)</p>
              </div>
              <div>
                <Label htmlFor="rtt">RTT par an</Label>
                <Input
                  id="rtt"
                  type="text"
                  inputMode="decimal"
                  placeholder="10"
                  value={rtt}
                  onChange={(e) => setRtt(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Jours RTT (0 si non concerné)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Résultat</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Jours ouvrés : environ {WEEKDAYS_PER_YEAR} − {dOff} − {rttVal} = <strong>{workingDaysPerYear}</strong> jours travaillés/an.
            </p>
            {hoursPerYear != null && valid && (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg bg-[var(--primary)]/10 p-4">
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Heures travaillées par an</p>
                  <p className="text-2xl font-bold text-[var(--primary)]">{hoursPerYear} h</p>
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Heures travaillées par mois (moyenne)</p>
                  <p className="text-xl font-semibold text-[var(--foreground)]">{hoursPerMonth} h</p>
                </div>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Basé sur {hWeek} h/semaine, {workingDaysPerYear} jours ouvrés (5 j/sem).
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6 border-[var(--primary)]/20">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="h-5 w-5 shrink-0 text-[var(--primary)]" />
            <div className="text-sm text-[var(--muted-foreground)]">
              <p className="font-medium text-[var(--foreground)]">Estimation indicative</p>
              <p className="mt-1">
                Le nombre de jours ouvrés (261) est une moyenne pour la France (hors jours fériés variables).
                Adaptez congés et RTT selon votre convention collective ou contrat.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
