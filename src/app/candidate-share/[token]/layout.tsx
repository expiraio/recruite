import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil partagé | CVthèque",
  description: "Profil candidat partagé par lien sécurisé.",
  robots: { index: false, follow: true },
};

export default function CandidateShareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
