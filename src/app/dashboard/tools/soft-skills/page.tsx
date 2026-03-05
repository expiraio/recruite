"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { BackLink } from "@/components/dashboard/BackLink";
import { toast } from "sonner";
import { Users, MessageSquare, Lightbulb, Shield, ChevronRight, UserPlus } from "lucide-react";

const DIMENSIONS = [
  { id: "teamwork", label: "Travail d'équipe", icon: Users },
  { id: "communication", label: "Communication", icon: MessageSquare },
  { id: "adaptability", label: "Adaptabilité", icon: Lightbulb },
  { id: "stress", label: "Gestion du stress", icon: Shield },
];

const QUESTIONS: { dimension: string; question: string; options: { label: string; score: number }[] }[] = [
  { dimension: "teamwork", question: "En cas de désaccord avec un collègue, comment réagissez-vous ?", options: [{ label: "J'évite le conflit", score: 1 }, { label: "J'exprime mon point de vue et j'écoute", score: 3 }, { label: "Je cherche un compromis constructif", score: 4 }] },
  { dimension: "communication", question: "Présenter un sujet technique à un public non technique :", options: [{ label: "C'est difficile pour moi", score: 1 }, { label: "Je m'adapte avec des exemples", score: 3 }, { label: "J'aime vulgariser et faire passer le message", score: 4 }] },
  { dimension: "adaptability", question: "Face à un changement de priorité ou d'outil en cours de projet :", options: [{ label: "Cela me déstabilise", score: 1 }, { label: "Je m'adapte après un temps d'ajustement", score: 3 }, { label: "Je vois ça comme une opportunité d'apprendre", score: 4 }] },
  { dimension: "stress", question: "En période de forte charge ou deadline serrée :", options: [{ label: "Je perds en efficacité", score: 1 }, { label: "Je priorise et je garde le cap", score: 3 }, { label: "Je reste calme et je communique sur l'avancement", score: 4 }] },
  { dimension: "teamwork", question: "Donner ou recevoir du feedback critique :", options: [{ label: "J'évite pour ne pas froisser", score: 1 }, { label: "Je le fais en restant factuel", score: 3 }, { label: "Je le fais régulièrement et j'en tire des actions", score: 4 }] },
  { dimension: "communication", question: "En réunion, vous préférez :", options: [{ label: "Écouter et noter", score: 2 }, { label: "Intervenir pour clarifier ou proposer", score: 3 }, { label: "Animer et synthétiser si besoin", score: 4 }] },
];

const MAX_SCORE = QUESTIONS.length * 4;

function buildSummary(scoresByDim: Record<string, number>): string {
  const lines: string[] = [];
  for (const d of DIMENSIONS) {
    const raw = scoresByDim[d.id] ?? 0;
    const count = QUESTIONS.filter((q) => q.dimension === d.id).length;
    const max = count * 4;
    const pct = max > 0 ? Math.round((raw / max) * 100) : 0;
    const level = pct >= 75 ? "Fort" : pct >= 50 ? "Correct" : "À développer";
    lines.push(`${d.label}: ${level} (${pct} %)`);
  }
  return lines.join(". ");
}

export default function SoftSkillsPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState(false);
  const [saving, setSaving] = useState(false);

  const current = QUESTIONS[step];
  const totalSteps = QUESTIONS.length;
  const isLast = step === totalSteps - 1;

  const handleAnswer = (score: number) => {
    if (current) setAnswers((a) => ({ ...a, [`${current.dimension}-${step}`]: score }));
    if (isLast) setShowResult(true);
    else setStep((s) => s + 1);
  };

  const scoresByDim: Record<string, number> = {};
  QUESTIONS.forEach((q, i) => {
    const key = `${q.dimension}-${i}`;
    const v = answers[key];
    if (v != null) scoresByDim[q.dimension] = (scoresByDim[q.dimension] ?? 0) + v;
  });
  const totalScore = Object.values(answers).reduce((a, b) => a + b, 0);
  const summary = showResult ? buildSummary(scoresByDim) : "";
  const resultPct = totalScore > 0 ? Math.round((totalScore / MAX_SCORE) * 100) : 0;

  async function addToProfile() {
    const text = `--- Auto-évaluation soft skills ---\n${summary}`;
    setSaving(true);
    try {
      const getRes = await fetch("/api/candidates/profile");
      if (!getRes.ok) throw new Error("Profil non chargé");
      const profile = await getRes.json();
      const currentBio = profile.bio?.trim() ?? "";
      const newBio = currentBio ? `${currentBio}\n\n${text}` : text;
      const patchRes = await fetch("/api/candidates/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio: newBio }),
      });
      if (!patchRes.ok) throw new Error("Erreur");
      toast.success("Résumé ajouté à votre bio.");
    } catch {
      toast.error("Impossible d'ajouter au profil.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <BackLink href="/dashboard/tools" label="Retour aux outils" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)] flex items-center gap-2">
        <UserPlus className="h-7 w-7 text-[var(--primary)]" />
        Test soft skills
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Auto-évaluation sur le travail d&apos;équipe, la communication, l&apos;adaptabilité et la gestion du stress. Vous pouvez ajouter le résumé à votre profil.
      </p>

      {!showResult ? (
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6">
          <CardContent className="pt-6">
            <div className="mb-4 flex items-center justify-between text-sm text-[var(--muted-foreground)]">
              <span>Question {step + 1} sur {totalSteps}</span>
              <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-[var(--primary)] transition-all" style={{ width: `${((step + 1) / totalSteps) * 100}%` }} />
              </div>
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">{current?.question}</h2>
            <ul className="mt-4 space-y-2">
              {current?.options.map((opt, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => handleAnswer(opt.score)}
                    className="flex w-full items-center justify-between rounded-lg border border-input bg-background px-4 py-3 text-left text-sm hover:bg-muted"
                  >
                    {opt.label}
                    <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6 space-y-6">
          <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] border-[var(--primary)]/20">
            <CardContent className="pt-6">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">Résultat</h2>
              <p className="mt-2 text-[var(--muted-foreground)]">Score global : {totalScore} / {MAX_SCORE} ({resultPct} %)</p>
              <div className="mt-4 rounded-lg bg-muted/50 p-4">
                <Label className="text-[var(--muted-foreground)]">Résumé par dimension</Label>
                <p className="mt-2 text-sm text-[var(--foreground)]">{summary}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={addToProfile} disabled={saving} className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  {saving ? "Ajout…" : "Ajouter le résumé à mon profil"}
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/dashboard/profile">Voir mon profil</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
