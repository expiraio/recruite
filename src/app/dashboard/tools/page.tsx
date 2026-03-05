"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Calculator, Clock, FileText, MessageSquare, Brain, Euro, Briefcase, Zap, Shield, Target, HelpCircle } from "lucide-react";

const FREELANCE_BENEFITS = [
  { icon: Euro, text: "Estimez votre rémunération (TJM, portage ou freelance) en quelques clics." },
  { icon: Target, text: "Rendez-vous visible : indiquez votre statut et compétences sur votre profil et vos CV." },
  { icon: Zap, text: "Recevez des offres adaptées en complétant votre profil et en ciblant missions et CDI." },
  { icon: Shield, text: "Simulations indicatives ; pour un cadre sécurisé, rapprochez-vous d'une société de portage ou d'un expert comptable." },
];

const EXPERTISE_TAGS = [
  { label: "Tech & Dev", title: "développeur" },
  { label: "Data", title: "data" },
  { label: "Marketing", title: "marketing" },
  { label: "Design & UX", title: "design" },
  { label: "Stratégie & Conseil", title: "consultant" },
  { label: "Gestion de projet", title: "chef de projet" },
  { label: "Cybersécurité", title: "cybersécurité" },
  { label: "DevOps / Cloud", title: "devops" },
];

const TOOLS = [
  {
    href: "/dashboard/tools/salary",
    publicHref: "/outils/calculateur-salaire",
    label: "Calculateur salaire",
    description: "Convertir brut / net annuel (estimation France).",
    icon: Calculator,
  },
  {
    href: "/dashboard/tools/work-time",
    label: "Temps de travail",
    description: "Calculer et comparer temps plein / partiel.",
    icon: Clock,
  },
  {
    href: "/dashboard/tools/tjm",
    label: "Simulateur TJM & portage",
    description: "Estimer le net mensuel (TJM × jours, portage ou freelance).",
    icon: Euro,
  },
  {
    href: "/dashboard/tools/interview",
    label: "Préparer un entretien",
    description: "Questions types et conseils pour réussir.",
    icon: MessageSquare,
  },
  {
    href: "/dashboard/tools/cover-letter",
    label: "Lettre de motivation",
    description: "Rédiger une lettre adaptée à l'offre.",
    icon: FileText,
  },
  {
    href: "/dashboard/tools/soft-skills",
    label: "Test soft skills",
    description: "Évaluer vos compétences relationnelles.",
    icon: Brain,
  },
];

export default function ToolsIndexPage() {
  return (
    <div>
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Outils candidat"
        description="Calculateurs, simulateurs et aides à la candidature."
      />

      {/* Malt-inspired: Freelance hero block */}
      <Card className="dashboard-hero-bg mt-6 overflow-hidden rounded-2xl border border-[var(--border)] shadow-[var(--exsit-card-shadow)]">
        <CardContent className="pt-6 pb-6">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
            Boostez votre activité freelance
          </h2>
          <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
            Estimez votre rémunération, rendez-vous visible et recevez des offres en phase avec vos compétences.
          </p>
          <ul className="mt-4 space-y-2.5">
            {FREELANCE_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-start gap-3 text-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[var(--foreground)]/90">{item.text}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="rounded-xl font-medium shadow-sm">
              <Link href="/dashboard/tools/tjm">Simulateur TJM & portage</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/dashboard/profile">Compléter mon profil</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/dashboard/jobs">Voir les offres</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Expertises recherchées — Malt-style browse by skill */}
      <section className="mt-6" aria-labelledby="expertise-heading">
        <h2 id="expertise-heading" className="text-base font-semibold tracking-tight text-[var(--foreground)]">
          Expertises recherchées
        </h2>
        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
          Consultez les offres par domaine pour trouver des missions ou un poste à votre mesure.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXPERTISE_TAGS.map((tag) => (
            <Link
              key={tag.title}
              href={`/dashboard/jobs?title=${encodeURIComponent(tag.title)}`}
              className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/5 hover:shadow-[var(--shadow-sm)]"
            >
              {tag.label}
            </Link>
          ))}
        </div>
        <p className="mt-3">
          <Link href="/dashboard/jobs" className="text-sm font-medium text-[var(--primary)] hover:underline">
            Voir toutes les offres →
          </Link>
        </p>
      </section>

      {/* Portage & Freelance — highlighted */}
      <section className="mt-8" aria-labelledby="portage-heading">
        <h2 id="portage-heading" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[var(--foreground)]">
          <Euro className="h-5 w-5 text-[var(--primary)]" />
          Portage & Freelance
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Estimez votre rémunération en mission (TJM, portage salarial ou freelance).
        </p>
        <Link href="/dashboard/tools/tjm" className="mt-3 block">
          <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--exsit-card-shadow)] transition-all hover:shadow-[var(--exsit-card-shadow-hover)] hover:border-[var(--primary)]/20">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                  <Briefcase className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--foreground)]">Simulateur TJM / portage salarial</p>
                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                    Saisissez votre TJM et le nombre de jours facturés : estimation du net mensuel en portage ou en freelance (EURL, SASU).
                    Conseils de gestion et rappel portage vs freelance.
                  </p>
                  <span className="mt-2 inline-block text-sm font-medium text-[var(--primary)]">Ouvrir le simulateur →</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* Conseils freelance — FAQ-style */}
      <section className="mt-8" aria-labelledby="conseils-heading">
        <h2 id="conseils-heading" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[var(--foreground)]">
          <HelpCircle className="h-5 w-5 text-[var(--muted-foreground)]" />
          En pratique
        </h2>
        <div className="mt-3 space-y-3">
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardContent className="pt-4 pb-4">
              <p className="font-medium text-[var(--foreground)]">Pourquoi indiquer mon statut (freelance, portage) sur mon profil ?</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Les recruteurs filtrent souvent par type de collaboration. En ajoutant des centres d&apos;intérêt comme &quot;Freelance&quot; ou &quot;Portage salarial&quot; et en précisant votre TJM sur votre CV, vous apparaissez dans les recherches missions et augmentez vos chances d&apos;être contacté pour des missions adaptées.
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardContent className="pt-4 pb-4">
              <p className="font-medium text-[var(--foreground)]">Portage ou freelance (EURL/SASU) : que choisir ?</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Le portage salarial simplifie la facturation et les cotisations sans créer de structure ; idéal pour démarrer ou pour des missions courtes. Une structure en propre (EURL, SASU) demande plus de gestion mais peut être plus rentable sur la durée. Utilisez le simulateur TJM pour comparer le net estimé et consultez un expert comptable ou une société de portage pour une décision adaptée à votre situation.
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardContent className="pt-4 pb-4">
              <p className="font-medium text-[var(--foreground)]">Où indiquer mon TJM et comment être visible pour les missions ?</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Ajoutez votre TJM dans la section expériences ou en en-tête de vos CV (ex. « TJM 550 € »). Dans votre profil, renseignez les centres d&apos;intérêt &quot;Freelance&quot; ou &quot;Portage salarial&quot; pour apparaître dans les recherches des recruteurs. Consultez les offres par expertise (Tech, Data, Cybersécurité…) pour trouver des missions adaptées.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Tous les outils — grille unifiée */}
      <section className="mt-8" aria-labelledby="other-tools-heading">
        <h2 id="other-tools-heading" className="text-lg font-semibold tracking-tight text-[var(--foreground)]">
          Tous les outils
        </h2>
        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
          Calculateurs, simulateurs et aides à la candidature en un coup d&apos;œil.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            const publicHref = (tool as { publicHref?: string }).publicHref;
            return (
              <div key={tool.href} className="flex flex-col">
                <Card className="h-full rounded-2xl border border-[var(--border)] shadow-[var(--exsit-card-shadow)] transition-all hover:shadow-[var(--exsit-card-shadow-hover)] hover:border-[var(--primary)]/20">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link href={tool.href} className="block font-medium text-[var(--foreground)] hover:text-[var(--primary)]">
                          {tool.label}
                        </Link>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{tool.description}</p>
                        {publicHref && (
                          <p className="mt-1.5 text-[11px]">
                            <Link href={publicHref} className="text-[var(--primary)] hover:underline" aria-label={`Version publique de ${tool.label}`}>
                              Version publique →
                            </Link>
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
