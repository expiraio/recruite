import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Quiz métier tech | Quel métier tech pour moi ? | CVthèque",
  description: "Découvrez quel métier tech vous correspond : backend, frontend, QA, product management.",
  openGraph: {
    title: "Quiz métier tech | CVthèque",
    description: "Orientation métiers tech : backend, frontend, QA, PM.",
    url: `${SITE_URL}/quiz/metier-tech`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/quiz/metier-tech` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

export default function QuizMetierTechLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
