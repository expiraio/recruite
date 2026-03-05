import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe | CVthèque",
  description: "Définir un nouveau mot de passe pour votre compte CVthèque.",
  robots: { index: false, follow: true },
  openGraph: {
    title: "Réinitialiser le mot de passe | CVthèque",
    type: "website",
  },
};

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
