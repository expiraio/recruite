import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Réactiver mon compte | CVthèque",
  description: "Demander un lien pour réactiver votre compte CVthèque.",
  robots: { index: false, follow: true },
  openGraph: { title: "Réactiver mon compte | CVthèque", type: "website" },
};

export default function RequestReactivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
