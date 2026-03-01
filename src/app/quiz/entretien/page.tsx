"use client";

import { useState } from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Button } from "@/components/ui/button";
import { ChevronRight, Trophy } from "lucide-react";

const QUESTIONS = [
  {
    id: "1",
    question: "Combien de temps avant l'entretien préparez-vous généralement l'entreprise et le poste ?",
    options: [
      { label: "La veille ou le jour même", score: 1 },
      { label: "2 à 3 jours avant", score: 2 },
      { label: "Une semaine avant", score: 3 },
      { label: "Au moins 2 semaines (recherche approfondie)", score: 4 },
    ],
  },
  {
    id: "2",
    question: "Avez-vous préparé des exemples concrets (STAR : Situation, Tâche, Action, Résultat) pour illustrer vos compétences ?",
    options: [
      { label: "Non, je improvise", score: 1 },
      { label: "Quelques idées en tête", score: 2 },
      { label: "Oui, 2 à 3 exemples préparés", score: 3 },
      { label: "Oui, 5+ exemples bien structurés", score: 4 },
    ],
  },
  {
    id: "3",
    question: "Comment gérez-vous les questions techniques auxquelles vous ne savez pas répondre ?",
    options: [
      { label: "Je dis que je ne sais pas et je passe", score: 1 },
      { label: "J'essaie de deviner", score: 1 },
      { label: "J'explique ce que je connais et propose d'approfondir", score: 3 },
      { label: "Je reformule, montre ma logique et propose des pistes", score: 4 },
    ],
  },
  {
    id: "4",
    question: "Préparez-vous des questions à poser au recruteur en fin d'entretien ?",
    options: [
      { label: "Non", score: 1 },
      { label: "Une ou deux vagues", score: 2 },
      { label: "3 à 5 questions ciblées (équipe, projet, évolution)", score: 4 },
      { label: "Oui, et j'adapte selon le déroulement", score: 4 },
    ],
  },
  {
    id: "5",
    question: "Avez-vous fait des simulations orales (chronométrées) ou des entretiens blancs ?",
    options: [
      { label: "Non", score: 1 },
      { label: "Une fois", score: 2 },
      { label: "Plusieurs fois (amis, miroir)", score: 3 },
      { label: "Oui, avec retour constructif", score: 4 },
    ],
  },
];

const MAX_SCORE = QUESTIONS.length * 4;

function getResult(score: number) {
  const pct = (score / MAX_SCORE) * 100;
  if (pct >= 80) {
    return {
      title: "Vous êtes bien préparé(e) !",
      emoji: "🎯",
      text: "Votre niveau de préparation est solide. Pensez à relire la fiche de poste et à adapter vos exemples au contexte du poste le jour J.",
      color: "text-[var(--status-success)]",
      bg: "bg-[var(--status-success-bg)]",
    };
  }
  if (pct >= 55) {
    return {
      title: "Bonne base, quelques efforts en plus",
      emoji: "📈",
      text: "Vous avez déjà de bons réflexes. Pour gagner en confiance : préparez plus d'exemples STAR et listez 5 questions à poser au recruteur.",
      color: "text-[var(--accent-sky)]",
      bg: "bg-[var(--accent-sky-bg)]",
    };
  }
  return {
    title: "Il reste du potentiel à activer",
    emoji: "💪",
    text: "Pas de stress : la préparation s'apprend. Consultez notre banque de questions d'entretien et nos conseils CV. Inscrivez-vous pour accéder à l'assistant IA qui vous aidera à préparer chaque entretien.",
    color: "text-[var(--accent-amber)]",
    bg: "bg-[var(--accent-amber-bg)]",
  };
}

export default function QuizEntretienPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState(false);

  const current = QUESTIONS[step];
  const totalSteps = QUESTIONS.length;
  const isLast = step === totalSteps - 1;

  const handleAnswer = (score: number) => {
    if (current) setAnswers((a) => ({ ...a, [current.id]: score }));
    if (isLast) {
      setShowResult(true);
    } else {
      setStep((s) => s + 1);
    }
  };

  const totalScore = Object.values(answers).reduce((a, b) => a + b, 0);
  const result = showResult ? getResult(totalScore) : null;

  return (
    <PublicLayout
      title="Quiz : êtes-vous prêt(e) pour votre entretien ?"
      description="5 questions pour évaluer votre préparation et recevoir des conseils personnalisés."
    >
      <div className="mx-auto max-w-2xl">
        {!showResult ? (
          <>
            <div className="mb-6 flex items-center justify-between text-sm text-[var(--gray-500)]">
              <span>Question {step + 1} sur {totalSteps}</span>
              <div className="h-2 w-32 overflow-hidden rounded-full bg-[var(--gray-200)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">
                {current?.question}
              </h2>
              <ul className="mt-6 space-y-3">
                {current?.options.map((opt, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => handleAnswer(opt.score)}
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--gray-200)] bg-[var(--white)] px-4 py-3 text-left text-sm font-medium transition-all hover:border-[var(--primary)] hover:bg-[var(--secondary)]"
                    >
                      {opt.label}
                      <ChevronRight className="h-4 w-4 text-[var(--gray-500)]" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <div className={`rounded-2xl border border-current p-6 sm:p-8 ${result?.bg} ${result?.color}`}>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{result?.emoji}</span>
                <h2 className="text-2xl font-bold">{result?.title}</h2>
              </div>
              <p className="mt-4 text-base opacity-90">{result?.text}</p>
              <p className="mt-4 text-sm opacity-80">
                Score : {totalScore} / {MAX_SCORE}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm">
              <h3 className="font-semibold text-[var(--foreground)]">Passez à l&apos;étape suivante</h3>
              <p className="mt-2 text-sm text-[var(--gray-500)]">
                Créez un profil candidat sur la CVthèque pour déposer votre CV, postuler aux offres tech et utiliser l&apos;assistant IA pour préparer chaque entretien.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="gap-2">
                  <Link href="/register?role=candidate">
                    <Trophy className="h-4 w-4" />
                    Créer mon profil candidat
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/conseils/entretien">Voir les questions d&apos;entretien</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
