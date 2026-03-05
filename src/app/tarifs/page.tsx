import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PLANS_PUBLIC, FEATURE_MATRIX_PUBLIC } from "@/lib/plans-data";
import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Tarifs | CVthèque — Offres recruteurs Starter, Pro, Enterprise",
  description:
    "Découvrez nos offres recruteurs : Starter gratuit, Pro à 49 €/mois avec essai 14 jours, Enterprise sur devis. Assistant IA, score de match candidat-offre, révélations de contacts. Tous secteurs.",
  keywords: [
    "tarifs CVthèque",
    "offre recruteur",
    "abonnement recrutement",
    "Starter gratuit",
    "Pro 49 euros",
    "Enterprise recrutement",
  ],
  openGraph: {
    title: "Tarifs | CVthèque",
    description: "Offres recruteurs : gratuit, Pro 49 €/mois, Enterprise. Assistant IA et matching inclus.",
    url: `${SITE_URL}/tarifs`,
    type: "website",
    siteName: "CVthèque",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tarifs | CVthèque — Starter, Pro, Enterprise",
    description: "Offres recruteurs : gratuit, Pro 49 €/mois, Enterprise. Assistant IA et matching inclus.",
  },
  alternates: { canonical: `${SITE_URL}/tarifs` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

export default function TarifsPage() {
  const baseUrl = SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tarifs CVthèque",
    description: "Offres recruteurs : Starter gratuit, Pro 49 €/mois, Enterprise sur devis.",
    url: `${baseUrl}/tarifs`,
    itemListElement: PLANS_PUBLIC.map((plan, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: plan.name,
        description: plan.description,
        ...(plan.priceAmount != null
          ? { offers: { "@type": "Offer", price: plan.priceAmount, priceCurrency: "EUR" } }
          : plan.price === "Sur devis"
            ? { offers: { "@type": "Offer", priceCurrency: "EUR" } }
            : {}),
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: baseUrl },
              { "@type": "ListItem", position: 2, name: "Tarifs", item: `${baseUrl}/tarifs` },
            ],
          }),
        }}
      />
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-6xl">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Tarifs</li>
            </ol>
          </nav>
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Tarifs et offres
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-[var(--gray-500)]">
              Choisissez l’offre adaptée à votre activité. Les <strong>contacts</strong> correspondent aux révélations de coordonnées (email, téléphone) des candidats. Chaque plan inclut l’accès à l’Assistant IA.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {PLANS_PUBLIC.map((plan) => (
              <Card
                key={plan.id}
                className={`relative flex flex-col overflow-hidden rounded-2xl border-2 bg-[var(--card)] shadow-[var(--exsit-card-shadow)] transition-all hover:shadow-[var(--exsit-card-shadow-hover)] ${
                  plan.highlighted
                    ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20 scale-[1.02] sm:scale-105"
                    : "border-[var(--border)] hover:border-[var(--primary)]/20"
                }`}
              >
                {plan.badge && (
                  <div className={`px-4 py-1.5 text-center text-xs font-medium uppercase tracking-wide ${
                    plan.highlighted ? "bg-[var(--primary)]/10 text-[var(--primary)]" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                  }`}>
                    {plan.badge}
                  </div>
                )}
                {plan.highlighted && (
                  <div className="absolute right-4 top-4 rounded-full bg-[var(--primary)] px-3 py-0.5 text-xs font-medium text-white">
                    Recommandé
                  </div>
                )}
                <CardContent className="flex flex-1 flex-col pt-6">
                  <h2 className="text-lg font-semibold text-[var(--foreground)]">{plan.name}</h2>
                  <p className="mt-1 text-sm text-[var(--gray-500)]">{plan.description}</p>
                  <div className="mt-4 flex flex-wrap items-baseline gap-1">
                    <span className="text-3xl font-bold text-[var(--foreground)]">
                      {plan.priceLabel ?? plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-sm text-[var(--gray-500)]">{plan.period}</span>
                    )}
                  </div>
                  {plan.trial && (
                    <p className="mt-1 text-xs font-medium text-[var(--primary)]">{plan.trial}</p>
                  )}
                  {plan.valueNote && (
                    <p className="mt-0.5 text-xs text-[var(--gray-500)]">{plan.valueNote}</p>
                  )}
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-[var(--gray-500)]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 space-y-2">
                    <Link
                      href={plan.id === "enterprise" ? "/contact?subject=enterprise" : "/register?role=recruiter"}
                      className={`block w-full rounded-full py-3 text-center text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                        plan.highlighted
                          ? "bg-[var(--primary)] text-white shadow-sm hover:bg-[var(--primary-hover)]"
                          : "border-2 border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--secondary)]"
                      }`}
                    >
                      {plan.id === "enterprise" ? "Nous contacter" : plan.id === "pro" ? "Essayer Pro 14 jours" : "Commencer gratuitement"}
                    </Link>
                    {!plan.highlighted && plan.id !== "enterprise" && (
                      <p className="text-center text-xs text-[var(--gray-500)]">Sans engagement</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="mt-6 text-center text-sm text-[var(--gray-500)]">
            Résiliez à tout moment. Paiement sécurisé par carte.
          </p>

          <Card className="mt-12 overflow-hidden rounded-2xl border border-[var(--border)] shadow-[var(--exsit-card-shadow)]">
            <CardContent className="pt-6">
              <h2 className="section-title-exsit text-lg">Comparatif des offres</h2>
              <p className="mt-1 text-sm text-[var(--gray-500)]">
                Détail des fonctionnalités par plan, dont les outils IA.
              </p>
              <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                      <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Fonctionnalité</th>
                      <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Starter</th>
                      <th className="px-4 py-3 text-center font-medium text-[var(--foreground)] bg-[var(--primary)]/5">Pro</th>
                      <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Enterprise</th>
                    </tr>
                  </thead>
                  <tbody className="text-[var(--gray-500)]">
                    {FEATURE_MATRIX_PUBLIC.map((row) =>
                      row.section ? (
                        <tr key={row.section} className="border-b border-[var(--border)] bg-[var(--muted)]/30">
                          <td colSpan={4} className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--foreground)]">
                            {row.section}
                          </td>
                        </tr>
                      ) : (
                        <tr key={row.feature} className="border-b border-[var(--border)]/50 last:border-b-0">
                          <td className="px-4 py-2.5 text-[var(--foreground)]">{row.feature}</td>
                          <td className="px-4 py-2.5 text-center">{row.starter}</td>
                          <td className="px-4 py-2.5 text-center bg-[var(--primary)]/5 font-medium text-[var(--foreground)]">{row.pro}</td>
                          <td className="px-4 py-2.5 text-center">{row.enterprise}</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <p className="mt-8 text-center">
            <Link href="/register?role=recruiter" className="text-[var(--primary)] font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              Créer un compte recruteur →
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
