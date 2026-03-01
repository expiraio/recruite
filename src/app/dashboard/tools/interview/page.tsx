"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, Code2, Database, Briefcase, Users, ArrowRight, ExternalLink } from "lucide-react";

const BY_METIER: { id: string; label: string; icon: React.ElementType; questions: string[] }[] = [
  {
    id: "tech",
    label: "Tech / Développement",
    icon: Code2,
    questions: [
      "Expliquez la différence entre une requête GET et POST. Quand utiliser PUT ou PATCH ?",
      "Qu’est-ce qu’une API REST et quels principes suivez-vous ?",
      "Comment gérez-vous les erreurs et le logging en production ?",
      "Décrivez un projet où vous avez pris une décision technique importante sous pression.",
      "Comment avez-vous appris une nouvelle technologie récemment ?",
      "Comment assureriez-vous la sécurité des données (auth, chiffrement, RGPD) ?",
    ],
  },
  {
    id: "data",
    label: "Data / Analytics",
    icon: Database,
    questions: [
      "Comment avez-vous construit ou optimisé un pipeline de données ?",
      "Quels outils utilisez-vous pour la visualisation ou l’analyse ?",
      "Comment gérez-vous la qualité et la gouvernance des données ?",
      "Décrivez une analyse qui a conduit à une décision business importante.",
      "Qu’est-ce que le feature engineering et comment l’appliquez-vous ?",
      "Comment expliquez-vous un résultat complexe à un public non technique ?",
    ],
  },
  {
    id: "commercial",
    label: "Commercial / Business",
    icon: Briefcase,
    questions: [
      "Parlez-moi d’une vente ou négociation difficile que vous avez menée à bien.",
      "Comment prospectez-vous et qualifiez-vous vos leads ?",
      "Comment gérez-vous une objection client récurrente ?",
      "Décrivez une situation où vous avez dépassé un objectif.",
      "Comment travaillez-vous avec le marketing et le produit ?",
      "Quelles sont vos méthodes pour prioriser et planifier votre activité ?",
    ],
  },
  {
    id: "general",
    label: "Général / Comportemental (STAR)",
    icon: Users,
    questions: [
      "Décrivez une situation où vous avez dû gérer un conflit dans votre équipe.",
      "Parlez-moi d’un projet qui a pris du retard. Comment l’avez-vous géré ?",
      "Pourquoi souhaitez-vous rejoindre notre entreprise ?",
      "Où vous voyez-vous dans 3 à 5 ans ?",
      "Parlez-moi d’un échec ou d’une difficulté et de ce que vous en avez retiré.",
      "Quelles questions posez-vous en fin d’entretien pour évaluer le poste ?",
    ],
  },
];

export default function InterviewSimulatorPage() {
  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/tools/salary" className="hover:text-foreground">Outils</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Préparer un entretien</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
        <MessageSquare className="h-7 w-7 text-[var(--primary)]" />
        Simulateur d&apos;entretien par métier
      </h1>
      <p className="mt-1 text-muted-foreground">
        Questions fréquentes par domaine pour vous préparer. Utilisez aussi l’assistant et la préparation ciblée sur une offre.
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {BY_METIER.map((metier) => {
          const Icon = metier.icon;
          return (
            <Card key={metier.id} className="card-linkedin">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-foreground">{metier.label}</h2>
                </div>
                <ul className="mt-4 space-y-2">
                  {metier.questions.map((q, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-foreground">
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                      {q}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="card-linkedin mt-6 border-[var(--primary)]/20">
        <CardContent className="pt-6">
          <h3 className="font-semibold text-foreground">Aller plus loin</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Pour une préparation ciblée sur une offre précise, ouvrez l’offre et utilisez le bouton « Préparer l’entretien » (conseils et questions générés par l’IA). Vous pouvez aussi faire le quiz et consulter la page conseils.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/dashboard/jobs">
                Voir les offres
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/conseils/entretien" target="_blank" rel="noopener noreferrer">
                Questions détaillées (conseils)
                <ExternalLink className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/quiz/entretien" target="_blank" rel="noopener noreferrer">
                Quiz entretien
                <ExternalLink className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
