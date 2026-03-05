import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Quiz entretien | Préparation entretien d'embauche | CVthèque",
  description: "Testez votre préparation à l'entretien d'embauche : préparation entreprise, exemples STAR, questions au recruteur.",
  openGraph: {
    title: "Quiz entretien | CVthèque",
    description: "Quiz de préparation à l'entretien d'embauche.",
    url: `${SITE_URL}/quiz/entretien`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/quiz/entretien` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

export default function QuizEntretienLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
