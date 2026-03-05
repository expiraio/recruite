import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Négocier son salaire | CVthèque",
  description:
    "Fourchettes salariales, arguments et bonnes pratiques pour aborder la rémunération en entretien. Préparation négociation salaire, tous secteurs.",
  keywords: [
    "négociation salaire",
    "prétentions salariales",
    "rémunération",
    "entretien embauche salaire",
    "fourchette salariale",
  ],
  openGraph: {
    title: "Négocier son salaire | CVthèque",
    description: "Fourchettes, arguments et bonnes pratiques pour aborder la rémunération en entretien.",
    url: `${SITE_URL}/conseils/salaire`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/conseils/salaire` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Négocier son salaire | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function ConseilsSalairePage() {
  return (
    <PublicLayout
      title="Négocier son salaire"
      description="Quand et comment aborder la rémunération en entretien d'embauche."
    >
      <div className="space-y-8">
        <p className="text-[var(--gray-600)] leading-relaxed">
          Aborder la question du salaire en entretien d&apos;embauche peut être délicat : les fourchettes varient selon l&apos;expérience, le secteur et la région. Cet article vous donne des repères concrets pour vous préparer, choisir le bon moment pour en parler et défendre vos prétentions avec des arguments solides.
        </p>

        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Se préparer avant l’entretien</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Renseignez-vous sur les fourchettes du marché (salaire brut annuel, variable, avantages) pour votre niveau d’expérience, la région et le type d’entreprise. Utilisez les baromètres salariaux, les offres similaires et votre réseau. Définissez un minimum en dessous duquel vous n’irez pas et une fourchette cible que vous pourrez défendre avec des arguments (missions, impact, compétences rares).
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Quand en parler</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Souvent, le recruteur ou le RH aborde le sujet en fin d’échange ou lors d’un second entretien. Si on vous demande vos prétentions trop tôt, vous pouvez répondre par une fourchette large (« entre X et Y selon le périmètre et les avantages ») ou demander la fourchette prévue pour le poste. Évitez de donner un chiffre unique trop bas ; gardez une marge de négociation.
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Arguments utiles</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Mettez en avant la valeur que vous apportez : expérience sur des technologies en tension, résultats mesurables (livraisons, performance, équipe), formation ou certification récente. Le package global compte : prime, intéressement, télétravail, formation, équipement. Si l’entreprise ne peut pas monter sur le fixe, demandez si d’autres éléments sont négociables (variable, RTT, évolution à 6–12 mois).
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">En résumé</h2>
          <ul className="mt-2 list-inside list-disc space-y-1 text-[var(--gray-600)]">
            <li>Renseignez les baromètres salariaux et les offres similaires avant l&apos;entretien.</li>
            <li>Définissez une fourchette cible et un plancher en dessous duquel vous n&apos;irez pas.</li>
            <li>Préférez une fourchette (« entre X et Y ») plutôt qu&apos;un chiffre unique.</li>
            <li>Mettez en avant votre impact et les compétences rares pour justifier vos prétentions.</li>
            <li>Négociez le package global (variable, avantages, télétravail) si le fixe est bloqué.</li>
          </ul>
        </section>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/conseils"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
            Retour au blog
          </Link>
          <Link
            href="/outils/calculateur-salaire"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-95"
          >
            Calculateur salaire brut / net
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
