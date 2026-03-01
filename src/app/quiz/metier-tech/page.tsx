"use client";

import { useState } from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Button } from "@/components/ui/button";
import { ChevronRight, Briefcase } from "lucide-react";

const QUESTIONS = [
  {
    id: "1",
    question: "Qu'est-ce qui vous motive le plus au quotidien ?",
    options: [
      { label: "Résoudre des problèmes techniques complexes", role: "backend" },
      { label: "Créer des interfaces que les utilisateurs voient et utilisent", role: "frontend" },
      { label: "Garantir la qualité et la stabilité des systèmes", role: "qa" },
      { label: "Faire le lien entre technique et métier / produit", role: "pm" },
    ],
  },
  {
    id: "2",
    question: "Où préférez-vous passer votre temps ?",
    options: [
      { label: "Architecture, APIs, bases de données", role: "backend" },
      { label: "Design, UX, animations, accessibilité", role: "frontend" },
      { label: "Tests, automatisation, CI/CD", role: "qa" },
      { label: "Roadmap, priorisation, coordination d'équipe", role: "pm" },
    ],
  },
  {
    id: "3",
    question: "Quel type de défi vous attire ?",
    options: [
      { label: "Performance, scalabilité, sécurité", role: "backend" },
      { label: "Expérience utilisateur et réactivité", role: "frontend" },
      { label: "Couverture de tests et détection de régressions", role: "qa" },
      { label: "Clarté des specs et livraison à temps", role: "pm" },
    ],
  },
];

const ROLE_INFO: Record<string, { title: string; desc: string; emoji: string }> = {
  backend: {
    title: "Développeur·se Backend / Full-stack",
    desc: "Vous aimez la logique métier, les APIs et les données. Les rôles backend ou full-stack (Node, Java, Python, Go…) vous correspondent.",
    emoji: "⚙️",
  },
  frontend: {
    title: "Développeur·se Frontend",
    desc: "Vous êtes attiré(e) par l'interface et l'expérience utilisateur. React, Vue, Angular ou le mobile (React Native, Flutter) sont des pistes naturelles.",
    emoji: "🎨",
  },
  qa: {
    title: "QA / Testeur·se / Ingénieur·e qualité",
    desc: "Vous aimez garantir la qualité et automatiser les vérifications. Les rôles QA, test automation ou DevOps vous correspondent.",
    emoji: "✅",
  },
  pm: {
    title: "Product Manager / Tech Lead",
    desc: "Vous aimez structurer les projets et faire le lien entre technique et métier. Product management ou tech lead sont des évolutions possibles.",
    emoji: "📋",
  },
};

export default function QuizMetierTechPage() {
  const [step, setStep] = useState(0);
  const [votes, setVotes] = useState<Record<string, number>>({ backend: 0, frontend: 0, qa: 0, pm: 0 });
  const [showResult, setShowResult] = useState(false);

  const current = QUESTIONS[step];
  const totalSteps = QUESTIONS.length;
  const isLast = step === totalSteps - 1;

  const handleAnswer = (role: string) => {
    setVotes((v) => ({ ...v, [role]: (v[role] ?? 0) + 1 }));
    if (isLast) {
      setShowResult(true);
    } else {
      setStep((s) => s + 1);
    }
  };

  const winnerRole = showResult
    ? (Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "backend")
    : null;
  const roleInfo = winnerRole ? ROLE_INFO[winnerRole] : null;

  return (
    <PublicLayout
      title="Quel métier tech vous correspond ?"
      description="3 questions pour orienter votre profil vers les rôles les plus adaptés."
    >
      <div className="mx-auto max-w-2xl">
        {!showResult ? (
          <>
            <div className="mb-6 flex items-center justify-between text-sm text-[var(--gray-500)]">
              <span>Question {step + 1} sur {totalSteps}</span>
              <div className="h-2 w-32 overflow-hidden rounded-full bg-[var(--gray-200)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-violet)] transition-all duration-300"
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
                      onClick={() => handleAnswer(opt.role)}
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--gray-200)] bg-[var(--white)] px-4 py-3 text-left text-sm font-medium transition-all hover:border-[var(--accent-violet)] hover:bg-[var(--accent-violet-bg)]"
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
            <div className="rounded-2xl border border-[var(--accent-violet)] bg-[var(--accent-violet-bg)] p-6 text-[var(--accent-violet)] sm:p-8">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{roleInfo?.emoji}</span>
                <h2 className="text-2xl font-bold">{roleInfo?.title}</h2>
              </div>
              <p className="mt-4 text-base opacity-90">{roleInfo?.desc}</p>
            </div>

            <div className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm">
              <h3 className="font-semibold text-[var(--foreground)]">Trouvez des offres qui vous correspondent</h3>
              <p className="mt-2 text-sm text-[var(--gray-500)]">
                Inscrivez-vous sur la CVthèque pour voir les offres tech/IT, postuler en un clic et être visible des recruteurs.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="gap-2">
                  <Link href="/register?role=candidate">
                    <Briefcase className="h-4 w-4" />
                    Créer mon profil et voir les offres
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/">Voir la plateforme</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
