import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Button } from "@/components/ui/button";
import { MessageSquare, ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

const SECTIONS = [
  {
    title: "Questions comportementales (STAR)",
    intro: "Préparez des exemples concrets : Situation, Tâche, Action, Résultat.",
    questions: [
      "Décrivez une situation où vous avez dû gérer un conflit dans votre équipe.",
      "Parlez-moi d’un projet qui a pris du retard. Comment l’avez-vous géré ?",
      "Donnez un exemple où vous avez pris une décision technique importante sous pression.",
      "Comment avez-vous contribué à améliorer un processus ou un outil ?",
      "Décrivez une situation où vous avez dû apprendre une nouvelle technologie rapidement.",
    ],
  },
  {
    title: "Questions techniques (générales)",
    intro: "Adaptez selon le poste (frontend, backend, data, etc.).",
    questions: [
      "Quelle est la différence entre une requête GET et POST ? Et quand utiliser PUT ou PATCH ?",
      "Expliquez ce qu’est une API REST et les principes que vous suivez.",
      "Comment gérez-vous les erreurs et le logging en production ?",
      "Qu’est-ce que le cache et dans quels cas l’utiliser ?",
      "Comment assureriez-vous la sécurité des données (auth, chiffrement, RGPD) ?",
    ],
  },
  {
    title: "Questions sur vous et la motivation",
    intro: "Soyez honnête et aligné avec le poste.",
    questions: [
      "Pourquoi souhaitez-vous rejoindre notre entreprise ?",
      "Où vous voyez-vous dans 3 à 5 ans ?",
      "Qu’est-ce qui vous motive le plus dans votre travail au quotidien ?",
      "Parlez-moi d’un échec ou d’une difficulté et de ce que vous en avez retiré.",
      "Quelles sont vos attentes concernant l’équipe et le management ?",
    ],
  },
  {
    title: "Questions à poser au recruteur",
    intro: "Montrez votre intérêt et évaluez si le poste vous convient.",
    questions: [
      "Comment se déroule une journée type pour ce poste ?",
      "Quels sont les défis techniques prioritaires des prochains mois ?",
      "Comment l’équipe travaille-t-elle (méthodo, outils, remote) ?",
      "Quelles sont les possibilités d’évolution et de formation ?",
      "Quelle est la prochaine étape du processus de recrutement ?",
    ],
  },
];

export const metadata: Metadata = {
  title: "Questions d'entretien d'embauche | CVthèque",
  description:
    "Banque de questions d'entretien : comportementales (STAR), techniques selon le poste et questions à poser au recruteur. Préparation entretien, tous secteurs.",
  keywords: [
    "questions entretien",
    "entretien embauche",
    "préparation entretien",
    "questions STAR",
    "entretien recrutement",
    "questions recruteur",
  ],
  openGraph: {
    title: "Questions d'entretien | CVthèque",
    description: "Questions fréquentes pour préparer un entretien : comportementales, techniques et à poser au recruteur.",
    url: `${SITE_URL}/conseils/entretien`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/conseils/entretien` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Questions d'entretien | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function ConseilsEntretienPage() {
  return (
    <PublicLayout
      title="Questions d'entretien d'embauche"
      description="Une sélection de questions fréquentes pour vous préparer : comportementales, techniques et questions à poser au recruteur."
    >
      <div className="space-y-10">
        <p className="text-[var(--gray-600)] leading-relaxed">
          Bien préparer un entretien d&apos;embauche implique d&apos;anticiper les questions comportementales (méthode STAR), les questions techniques ou métier selon votre domaine, et de préparer vos propres questions pour le recruteur. Voici une liste non exhaustive de questions courantes pour vous entraîner.
        </p>

        {SECTIONS.map((section, i) => (
          <section
            key={i}
            className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8"
          >
            <h2 className="text-xl font-bold text-[var(--foreground)]">
              {section.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--gray-500)]">{section.intro}</p>
            <ul className="mt-4 space-y-2">
              {section.questions.map((q, j) => (
                <li
                  key={j}
                  className="flex items-start gap-2 text-sm text-[var(--foreground)]"
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
                  {q}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="rounded-2xl border-2 border-[var(--primary)]/20 bg-[var(--secondary)]/30 p-6 sm:p-8">
          <h3 className="font-semibold text-[var(--foreground)]">
            Préparez chaque entretien avec l’assistant IA
          </h3>
          <p className="mt-2 text-sm text-[var(--gray-500)]">
            Une fois inscrit(e), utilisez le quiz de préparation et l’assistant chat pour obtenir des conseils et des questions ciblées selon l’offre à laquelle vous postulez.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild className="gap-2">
              <Link href="/quiz/entretien">
                Faire le quiz entretien
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/register?role=candidate">Créer mon profil</Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
