import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vérification email | CVthèque",
  description: "Confirmez votre adresse email pour activer votre compte CVthèque.",
  robots: { index: false, follow: true },
  openGraph: { title: "Vérification email | CVthèque", type: "website" },
};

export default function VerifyEmailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
