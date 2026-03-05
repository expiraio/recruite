import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Politique de confidentialité | CVthèque",
  description: "Politique de confidentialité et protection des données personnelles (RGPD) de la plateforme CVthèque.",
  openGraph: { title: "Confidentialité | CVthèque", description: "Politique de confidentialité et RGPD.", url: `${SITE_URL}/confidentialite`, type: "website", siteName: "CVthèque" },
  alternates: { canonical: `${SITE_URL}/confidentialite` },
  robots: { index: true, follow: true },
};

export default function ConfidentialitePage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            Politique de confidentialité
          </h1>
          <p className="mt-2 text-sm text-[var(--gray-500)]">
            Dernière mise à jour : {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
          </p>

          <div className="prose prose-sm mt-10 max-w-none text-[var(--gray-700)]">
            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">1. Responsable du traitement</h2>
              <p className="mt-2">
                Le responsable du traitement des données personnelles collectées via la plateforme CVthèque est l&apos;éditeur du service. Vous pouvez exercer vos droits (accès, rectification, effacement, limitation, portabilité, opposition) en nous contactant via la page{" "}
                <Link href="/contact" className="text-[var(--primary)] hover:underline">
                  Contact
                </Link>
                .
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">2. Données collectées</h2>
              <p className="mt-2">
                Nous collectons les données nécessaires au fonctionnement du service : identification (nom, prénom, email, mot de passe hashé), profil candidat (CV, compétences, expérience, localisation) ou recruteur (entreprise, offres), données de connexion et d&apos;usage. Les coordonnées des candidats (email, téléphone) ne sont révélées aux recruteurs qu&apos;après une action explicite de révélation de contact, dans le cadre d&apos;une offre et selon le plan souscrit.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">3. Finalités et bases légales</h2>
              <p className="mt-2">
                Les données sont traitées pour : la création et la gestion du compte, la mise en relation candidats–recruteurs, la publication d&apos;offres et la gestion des candidatures, le paiement et la facturation (Stripe), le support, la sécurité et le respect des obligations légales. Les bases légales sont l&apos;exécution du contrat, votre consentement lorsque requis, et le respect des obligations légales.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">4. Durée de conservation</h2>
              <p className="mt-2">
                Les données sont conservées pendant la durée du compte et, après clôture, pendant la durée nécessaire aux obligations légales et au règlement des litiges. Les données de facturation sont conservées selon les obligations comptables. Vous pouvez demander l&apos;effacement de votre compte et des données associées dans les paramètres ou en nous contactant.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">5. Destinataires et sous-traitants</h2>
              <p className="mt-2">
                Les données sont accessibles aux équipes habilitées de CVthèque et, selon les cas, aux recruteurs (profils candidats dans le cadre des offres) ou aux candidats (informations des offres). Nous recourons à des sous-traitants pour l&apos;hébergement, l&apos;envoi d&apos;emails et le paiement (Stripe), soumis à des obligations contractuelles de confidentialité et de sécurité.
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">6. Vos droits (RGPD)</h2>
              <p className="mt-2">
                Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de limitation du traitement, de portabilité et d&apos;opposition. Vous pouvez retirer votre consentement à tout moment. Pour exercer ces droits ou en cas de question, contactez-nous via la page Contact. Vous avez également le droit d&apos;introduire une réclamation auprès de la CNIL (www.cnil.fr).
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">7. Sécurité</h2>
              <p className="mt-2">
                Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données contre l&apos;accès non autorisé, la perte ou l&apos;altération. Les échanges sont sécurisés (HTTPS). Les mots de passe sont stockés de manière irréversible (hash).
              </p>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">8. Cookies et traceurs</h2>
              <p className="mt-2">
                Le site utilise des cookies et traceurs strictement nécessaires au fonctionnement (session, préférences). Nous pouvons utiliser des cookies d&apos;analyse pour mesurer l&apos;audience, sous réserve de votre consentement lorsque la réglementation l&apos;exige. Vous pouvez configurer votre navigateur pour refuser les cookies non essentiels.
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
