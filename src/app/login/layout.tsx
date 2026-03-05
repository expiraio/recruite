import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace CVthèque — candidat ou recruteur.",
  robots: { index: false, follow: true },
  openGraph: {
    title: "Connexion | CVthèque",
    description: "Connectez-vous à votre espace candidat ou recruteur.",
    url: `${SITE_URL}/login`,
    type: "website",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
