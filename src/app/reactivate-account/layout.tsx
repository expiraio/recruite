import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Réactiver mon compte | CVthèque",
  description: "Réactiver votre compte CVthèque via le lien envoyé par email.",
  robots: { index: false, follow: true },
  openGraph: { title: "Réactiver mon compte | CVthèque", type: "website" },
};

export default function ReactivateAccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
