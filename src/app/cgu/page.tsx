import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation (CGU) | CVthèque",
  description: "Conditions générales d'utilisation de la plateforme CVthèque.",
  openGraph: { title: "CGU | CVthèque", description: "Conditions générales d'utilisation de la plateforme CVthèque.", url: `${SITE_URL}/cgu`, type: "website", siteName: "CVthèque" },
  alternates: { canonical: `${SITE_URL}/cgu` },
  robots: { index: true, follow: true },
};

export default function CGUPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            Conditions générales d&apos;utilisation
          </h1>
          <p className="mt-2 text-sm text-[var(--gray-500)]">
            Dernière mise à jour : {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
          </p>

          <div className="prose prose-sm mt-10 max-w-none text-[var(--gray-700)]">
            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">1. Objet</h2>
              <p className="mt-2">
                Les présentes Conditions générales d&apos;utilisation (CGU) régissent l&apos;accès et l&apos;utilisation de la plateforme CVthèque, service de recrutement destiné à mettre en relation les candidats (tous secteurs) et les recruteurs. En accédant au site et en créant un compte, l&apos;utilisateur accepte les présentes CGU sans réserve.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">2. Services</h2>
              <p className="mt-2">
                La plateforme propose notamment : pour les candidats, la création de profil, le dépôt de CV, la consultation d&apos;offres et la candidature ; pour les recruteurs, la recherche de profils, la publication d&apos;offres, la consultation des candidatures et la révélation de coordonnées dans le cadre des offres souscrites. Les fonctionnalités et limites dépendent du plan choisi (Starter, Pro, Enterprise).
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">3. Inscription et compte</h2>
              <p className="mt-2">
                L&apos;utilisateur s&apos;engage à fournir des informations exactes et à maintenir la confidentialité de ses identifiants. Il est responsable des actes réalisés depuis son compte. CVthèque se réserve le droit de suspendre ou résilier un compte en cas de manquement aux présentes CGU ou à la loi.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">4. Tarification et facturation</h2>
              <p className="mt-2">
                L&apos;offre Starter est gratuite. Les offres payantes (Pro, Enterprise) font l&apos;objet des conditions tarifaires indiquées sur la page Tarifs. Le paiement est sécurisé (Stripe). En cas d&apos;abonnement, la résiliation peut être effectuée selon les modalités prévues (portail client ou contact).
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">5. Données personnelles</h2>
              <p className="mt-2">
                Le traitement des données personnelles est décrit dans la{" "}
                <Link href="/confidentialite" className="text-[var(--primary)] hover:underline">
                  Politique de confidentialité
                </Link>
                . En utilisant la plateforme, l&apos;utilisateur accepte ce traitement dans le respect du RGPD.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">6. Propriété intellectuelle</h2>
              <p className="mt-2">
                La plateforme, son code, son design et les contenus éditoriaux sont protégés par le droit de la propriété intellectuelle. L&apos;utilisateur conserve la propriété des contenus qu&apos;il publie (CV, offres) et accorde à CVthèque une licence d&apos;utilisation nécessaire à la fourniture du service.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">7. Limitation de responsabilité</h2>
              <p className="mt-2">
                CVthèque s&apos;efforce d&apos;assurer la disponibilité et la sécurité du service mais ne peut garantir une continuité sans interruption. La responsabilité de CVthèque est limitée aux dommages directs prévisibles liés à l&apos;utilisation du service, dans la limite des montants perçus sur les douze derniers mois.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">8. Modifications et droit applicable</h2>
              <p className="mt-2">
                CVthèque peut modifier les présentes CGU. Les utilisateurs seront informés des changements substantiels (email ou notification sur la plateforme). Le droit français est applicable. En cas de litige, les tribunaux français seront compétents.
              </p>
            </section>
          </div>

          <p className="mt-10">
            <Link href="/" className="text-sm font-medium text-[var(--primary)] hover:underline">
              ← Retour à l&apos;accueil
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
