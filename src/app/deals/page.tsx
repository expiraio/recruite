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
  twitter: { card: "summary_large_image", title: "Deals partenaires | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function DealsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Deals partenaires | CVthèque",
    description: "Avantages et réductions pour les membres CVthèque : formations, outils, coaching.",
    url: `${SITE_URL}/deals`,
    inLanguage: "fr-FR",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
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
            <p className="section-label-exsit">Avantages membres</p>
            <h1 className="section-title-exsit mt-2 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Tag className="h-6 w-6" />
              </span>
              Deals partenaires
            </h1>
            <p className="section-subtitle-exsit mt-4 max-w-2xl">
              Avantages et réductions négociés pour les <strong className="text-[var(--foreground)]">candidats</strong> et <strong className="text-[var(--foreground)]">recruteurs</strong>. Pour en profiter,{" "}
              <Link href="/register" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                créez un compte gratuit
              </Link>
              {" "}ou{" "}
              <Link href="/login" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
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
