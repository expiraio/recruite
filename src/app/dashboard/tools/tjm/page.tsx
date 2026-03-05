"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackLink } from "@/components/dashboard/BackLink";
import { Euro, Info, Briefcase, FileText, User, FileCheck } from "lucide-react";

// Coefficient indicatif après charges portage / freelance (ordre de grandeur)
const PORTAGE_NET_COEFF = 0.65;
const FREELANCE_NET_COEFF = 0.72;

export default function TJMCalculatorPage() {
  const [tjm, setTjm] = useState("");
  const [daysPerMonth, setDaysPerMonth] = useState("18");

  const setTjmPreset = (value: number) => {
    setTjm(String(value));
  };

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
      <BackLink href="/dashboard/tools" label="Retour aux outils" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)] flex items-center gap-2">
        <Euro className="h-7 w-7 text-[var(--primary)]" />
        Simulateur TJM / portage salarial
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Estimez votre net mensuel à partir de votre taux journalier moyen et du nombre de jours facturés, en portage salarial ou en freelance (EURL, SASU).
      </p>

      {/* Portage vs Freelance — definitions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl border border-[var(--primary)]/10 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-[var(--foreground)]">
              <Briefcase className="h-5 w-5 text-[var(--primary)]" aria-hidden />
              <h2 className="text-base font-semibold">Portage salarial</h2>
            </div>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Vous facturez en votre nom mais une société de portage gère la facturation client, les cotisations sociales et vous verse un salaire net.
              Idéal pour démarrer sans créer de structure, ou pour des missions courtes. Le net reste après charges sociales (ordre de grandeur ~65 % du CA).
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-[var(--foreground)]">
              <FileText className="h-5 w-5 text-[var(--muted-foreground)]" aria-hidden />
              <h2 className="text-base font-semibold">Freelance / EURL · SASU</h2>
            </div>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Vous facturez via votre propre structure (EURL, SASU, auto-entrepreneur). Vous gérez la compta et les cotisations.
              Souvent plus rentable à partir d&apos;un certain volume (ordre de grandeur ~72 % du CA en net, selon statut et optimisation).
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Paramètres</h2>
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
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Taux journalier moyen facturé au client</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[400, 500, 600, 700].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTjmPreset(preset)}
                    className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/5"
                  >
                    {preset} €
                  </button>
                ))}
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
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">En moyenne (ex. 18 à 20 jours/mois)</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[15, 18, 20, 22].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDaysPerMonth(String(d))}
                    className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/5"
                  >
                    {d} j/mois
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Résultat estimé</h2>
            {caMonth != null && tjmNum != null && (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-[var(--muted-foreground)]">
                  CA mensuel : {tjmNum} € × {daysNum} j = <strong>{Math.round(caMonth)} €</strong>
                </p>
                <div className="rounded-lg bg-[var(--primary)]/10 p-4">
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Net mensuel (portage salarial)</p>
                  <p className="text-2xl font-bold text-[var(--primary)]">{netPortage} €</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">~{PORTAGE_NET_COEFF * 100} % du CA après charges société de portage</p>
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Net mensuel (freelance / EURL)</p>
                  <p className="text-xl font-semibold text-[var(--foreground)]">{netFreelance} €</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">~{FREELANCE_NET_COEFF * 100} % du CA (ordre de grandeur, selon statut)</p>
                </div>
                {equivBrutAnnual != null && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Équivalent brut annuel salarié (indicatif) : ~{(equivBrutAnnual / 1000).toFixed(0)} K€
                  </p>
                )}
                {netPortage != null && netFreelance != null && (
                  <p className="text-xs font-medium text-[var(--foreground)]">
                    En freelance (EURL) : environ {netFreelance - netPortage} € de plus par mois qu&apos;en portage (estimation).
                  </p>
                )}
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
                Les coefficients (portage ~65 %, freelance ~72 %) varient selon la société de portage, le statut juridique et la fiscalité.
                Pour une simulation personnalisée, rapprochez-vous d&apos;un expert comptable ou d&apos;une société de portage.
              </p>
              <p className="mt-2 font-medium text-[var(--foreground)]">En pratique</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5 text-[var(--muted-foreground)]">
                <li>Portage : vérifiez les frais de gestion et le pourcentage retenu avant de signer.</li>
                <li>Freelance : prévoyez trésorerie, cotisations et impôts (acomptes, IS ou IR selon structure).</li>
                <li>Indiquez votre TJM ou statut sur votre CV et profil pour cibler les missions adaptées.</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Malt-inspired: visibility CTA */}
      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6 border-[var(--primary)]/15 bg-[var(--primary)]/5">
        <CardContent className="pt-5 pb-5">
          <h3 className="font-semibold text-[var(--foreground)] flex items-center gap-2">
            <User className="h-5 w-5 text-[var(--primary)]" aria-hidden />
            Rendez-vous visible auprès des recruteurs
          </h3>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Indiquez votre TJM ou votre statut (portage, freelance) dans votre profil et sur vos CV pour attirer les missions et offres adaptées.
          </p>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Astuce : ajoutez les centres d&apos;intérêt &quot;Freelance&quot; ou &quot;Portage salarial&quot; dans votre profil pour apparaître dans les recherches missions.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/dashboard/profile"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--primary)]/40 bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/10"
            >
              <User className="h-4 w-4" />
              Compléter mon profil
            </Link>
            <Link
              href="/dashboard/cvs"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
            >
              <FileCheck className="h-4 w-4" />
              Mes CV
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
