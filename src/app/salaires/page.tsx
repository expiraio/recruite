import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card, CardContent } from "@/components/ui/card";
import { DollarSign } from "lucide-react";
import { SalariesHeatmapAndForm } from "@/components/public/SalariesHeatmapAndForm";

export const metadata: Metadata = {
  title: "Carte salariale | CVthèque — Salary Truth, transparence salariale",
  description:
    "Carte de chaleur salariale par métier, ville et séniorité. Contributions anonymes des membres pour une transparence salariale (Salary Truth).",
  openGraph: {
    title: "Carte salariale | CVthèque",
    description: "Transparence salariale : fourchettes par métier, ville et séniorité.",
  },
};

export default async function SalairesPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <PublicHeader />
      <main className="py-12 sm:py-16">
        <div className="layout-container max-w-4xl">
          <div className="text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--secondary)] text-[var(--primary)]">
              <DollarSign className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Carte salariale (Salary Truth)
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-[var(--gray-500)]">
              Transparence salariale par la communauté : fourchettes K€ brut annuel par métier, ville et séniorité, construites à partir des contributions anonymes des membres et des offres publiées sur la plateforme.
            </p>
          </div>

          <Card className="mt-10 overflow-hidden rounded-2xl border-[var(--gray-200)]">
            <CardContent className="pt-6">
              <h2 className="font-semibold text-[var(--foreground)]">Comment ça marche</h2>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--gray-500)]">
                <li>Chaque offre publiée peut afficher une fourchette salariale ; sinon un badge « Salaire non communiqué » est mis en avant.</li>
                <li>Les membres peuvent contribuer de façon anonyme à la base de fourchettes (métier, ville, séniorité).</li>
                <li>Sur chaque offre, un indicateur « X % sous le marché » sera affiché lorsque les données le permettent.</li>
              </ul>
              <p className="mt-4 text-sm text-[var(--gray-500)]">
                La carte interactive (filtres par métier, ville, séniorité) sera disponible ici dès que suffisamment de données seront collectées. En attendant, consultez les offres avec fourchette affichée sur la plateforme.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/register?role=candidate"
                  className="rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
                >
                  Créer un profil candidat
                </Link>
                <Link
                  href="/fonctionnalites"
                  className="rounded-full border-2 border-[var(--gray-300)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--gray-100)]"
                >
                  Voir la roadmap
                </Link>
              </div>
            </CardContent>
          </Card>

          <SalariesHeatmapAndForm />

          <p className="mt-8 text-center">
            <Link href="/fonctionnalites" className="font-medium text-[var(--primary)] hover:underline">
              ← Retour aux fonctionnalités
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
