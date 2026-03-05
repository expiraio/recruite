import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Inscrivez-vous sur CVthèque en tant que candidat ou recruteur — inscription gratuite.",
  robots: { index: false, follow: true },
  openGraph: {
    title: "Créer un compte | CVthèque",
    description: "Inscription gratuite : candidat (CV, offres) ou recruteur (recherche, offres).",
    url: `${SITE_URL}/register`,
    type: "website",
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
