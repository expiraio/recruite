import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicDealsList } from "./PublicDealsList";
import { Tag } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Deals partenaires | CVthèque — Avantages membres",
  description:
    "Avantages et réductions négociés pour les candidats et recruteurs : formations, outils, coaching. Réservés aux membres CVthèque.",
  keywords: ["deals", "avantages", "réductions", "partenaires", "formation", "coaching", "CVthèque"],
  openGraph: {
    title: "Deals partenaires | CVthèque",
    description: "Avantages et réductions pour les membres CVthèque.",
    url: `${SITE_URL}/deals`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/deals` },
  robots: { index: true, follow: true },
};

export default function DealsPage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="min-h-screen bg-[var(--feed-bg)]">
        <div className="layout-container max-w-6xl py-8 sm:py-12">
          <header className="mb-8">
            <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Tag className="h-6 w-6" />
              </span>
              Deals partenaires
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-[var(--gray-600)]">
              Avantages et réductions négociés pour les <strong>candidats</strong> et <strong>recruteurs</strong> de la plateforme. Pour en profiter,{" "}
              <Link href="/register" className="font-medium text-[var(--primary)] hover:underline">
                créez un compte gratuit
              </Link>
              {" "}ou{" "}
              <Link href="/login" className="font-medium text-[var(--primary)] hover:underline">
                connectez-vous
              </Link>
              .
            </p>
          </header>
          <PublicDealsList />
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
