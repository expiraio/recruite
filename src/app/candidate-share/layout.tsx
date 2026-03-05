import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil candidat partagé | CVthèque",
  description: "Voir le profil d'un candidat partagé par lien.",
  robots: { index: false, follow: true },
};

export default function CandidateShareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
