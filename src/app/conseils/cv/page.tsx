import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Button } from "@/components/ui/button";
import { FileText, CheckCircle2, ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

const TIPS = [
  {
    title: "Un résumé percutant en haut de page",
    content: "2 à 4 phrases qui résument votre profil, votre niveau d’expérience et ce que vous recherchez. Évitez les formules vagues : soyez concret (domaine, type de poste, compétences clés).",
  },
  {
    title: "Mettre en avant les résultats, pas seulement les missions",
    content: "Pour chaque expérience, ajoutez des verbes d’action et si possible des chiffres ou impacts (ex. « Réduction des délais de 40 % », « Amélioration du chiffre d'affaires », « Projet livré en avance »).",
  },
  {
    title: "Compétences techniques et soft skills",
    content: "Listez les compétences techniques et outils métier pertinents pour le poste visé. Ajoutez quelques compétences relationnelles (travail d’équipe, mentorat, gestion de projet, communication) en cohérence avec l'offre.",
  },
  {
    title: "Adapter le CV à l’offre",
    content: "Un même CV « générique » peut être ajusté : mettez en avant les expériences et compétences les plus en phase avec la fiche de poste. Sur la CVthèque, votre profil est déjà structuré pour que les recruteurs vous trouvent par critères.",
  },
  {
    title: "Clarté et lisibilité",
    content: "Une page pour les juniors, deux maximum pour les seniors. Polices lisibles, titres clairs, pas de bloc de texte trop long. Les recruteurs scannent en quelques secondes.",
  },
  {
    title: "Vérifications de base",
    content: "Relisez pour les fautes, vérifiez les dates et les liens (LinkedIn, GitHub, site perso). Un CV sans erreur montre le soin que vous portez à votre candidature.",
  },
];

export const metadata: Metadata = {
  title: "Conseils CV | CVthèque — Rédiger un CV percutant",
  description:
    "Comment rédiger et améliorer votre CV : résumé percutant, expériences chiffrées, compétences et lisibilité pour les recruteurs. Tous secteurs.",
  keywords: [
    "CV candidat",
    "conseils CV",
    "rédaction CV",
    "modèle CV",
    "CV recruteur",
    "recherche emploi",
  ],
  openGraph: {
    title: "Conseils CV | CVthèque",
    description: "Rédiger un CV efficace : résumé, expériences, compétences et lisibilité. Tous secteurs.",
    url: `${SITE_URL}/conseils/cv`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/conseils/cv` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Conseils CV | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function ConseilsCvPage() {
  return (
    <PublicLayout
      title="Conseils pour un CV qui attire l’attention"
      description="Quelques principes simples pour rendre votre CV plus efficace auprès des recruteurs."
    >
      <div className="space-y-8">
        <p className="text-[var(--gray-600)] leading-relaxed">
          Un CV efficace doit être clair, structuré et orienté résultats. Les recruteurs passent peu de temps sur chaque candidature : voici comment les aider à repérer rapidement votre profil et vos compétences, quel que soit votre secteur.
        </p>

        <div className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <ul className="space-y-6">
            {TIPS.map((tip, i) => (
              <li key={i} className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--foreground)]">
                    {tip.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--gray-500)] leading-relaxed">
                    {tip.content}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border-2 border-[var(--primary)]/20 bg-[var(--secondary)]/30 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10">
              <FileText className="h-6 w-6 text-[var(--primary)]" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--foreground)]">
                Déposez votre CV sur la CVthèque
              </h3>
              <p className="mt-1 text-sm text-[var(--gray-500)]">
                Créez un profil candidat : votre CV est parsé, vos compétences sont structurées et les recruteurs peuvent vous trouver et vous contacter.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild className="gap-2">
              <Link href="/register?role=candidate">
                Créer mon profil candidat
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/conseils/entretien">Voir les questions d&apos;entretien</Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
