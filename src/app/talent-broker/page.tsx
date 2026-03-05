import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import {
  DollarSign,
  Users,
  Target,
  Zap,
  Shield,
  Clock,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  Gift,
  TrendingUp,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Talent Broker | Devenir scout — CVthèque",
  description:
    "Recommandez des candidats et gagnez au succès : micro-récompenses à chaque étape (5 €, 25 €, 75 €), commission après embauche, bounties recruteurs. Refer & Earn tech.",
  openGraph: {
    title: "Talent Broker | Devenir scout — CVthèque",
    description: "Refer & Earn : recommandez des talents tech, soyez rémunéré à chaque étape du recrutement.",
    url: `${SITE_URL}/talent-broker`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/talent-broker` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Talent Broker | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function TalentBrokerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--gray-50)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="layout-container py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              Refer & Earn
            </p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-[var(--foreground)] md:text-5xl">
              Devenez scout Talent Broker
            </h1>
            <p className="mt-4 text-lg text-[var(--gray-600)]">
              Recommandez des candidats tech et gagnez à chaque étape : dès la soumission du profil, puis à l&apos;entretien, à l&apos;offre acceptée, et enfin après la période d&apos;essai. Un seul lien de consentement à envoyer au candidat, des récompenses claires et un dashboard dédié.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/login?callbackUrl=/dashboard/talent-broker"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-base font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md"
              >
                Accéder au dashboard scout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/fonctionnalites"
                className="rounded-full border border-[var(--gray-300)] bg-white px-6 py-3 text-base font-medium text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-50)]"
              >
                Voir les fonctionnalités
              </Link>
            </div>
          </div>
        </section>

        {/* Pourquoi devenir scout */}
        <section className="border-t border-[var(--gray-200)] bg-white py-16">
          <div className="layout-container">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)]">
              Pourquoi devenir scout ?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-[var(--gray-600)]">
              Vous connaissez des profils tech qui correspondent à des offres ? Monétisez votre réseau sans être recruteur.
            </p>
            <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Gift,
                  title: "Récompenses à chaque étape",
                  text: "Pas besoin d'attendre l'embauche : 5 € à la soumission, 25 € à l'entretien RH, 75 € à l'entretien final, puis 20 % à l'offre et 80 % à J+90.",
                },
                {
                  icon: Target,
                  title: "Offre ou bounty",
                  text: "Référez pour une offre d'emploi ou pour un bounty (récompense fixe versée à l'embauche du candidat, déposée par l'entreprise).",
                },
                {
                  icon: TrendingUp,
                  title: "Niveaux et avantages",
                  text: "Plus vous placez de candidats, plus votre taux de commission augmente (de 5 % à 12 %) et plus vous débloquez d'avantages (badge, alertes, analytics).",
                },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-[var(--gray-200)] bg-[var(--gray-50)] p-6 transition-shadow hover:shadow-md">
                  <Icon className="h-10 w-10 text-[var(--primary)]" />
                  <h3 className="mt-3 font-semibold text-[var(--foreground)]">{title}</h3>
                  <p className="mt-2 text-sm text-[var(--gray-600)]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comment ça marche */}
        <section className="border-t border-[var(--gray-200)] bg-[var(--gray-50)] py-16">
          <div className="layout-container">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)]">
              Comment ça marche
            </h2>
            <div className="mx-auto mt-12 grid max-w-4xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Users,
                  title: "1. Recommandez",
                  text: "Choisissez une offre ou un bounty, indiquez le profil candidat (avec son accord). Un lien de consentement valable 48 h est généré — envoyez-le au candidat.",
                },
                {
                  icon: CheckCircle2,
                  title: "2. Consentement",
                  text: "Le candidat accepte ou refuse en un clic. S'il accepte, vous pouvez soumettre son profil au recruteur.",
                },
                {
                  icon: Target,
                  title: "3. Micro-gains",
                  text: "5 € à la soumission, 25 € à l'entretien RH, 75 € à l'entretien final. Paiement sous 48 h après validation de l'étape.",
                },
                {
                  icon: DollarSign,
                  title: "4. Commission",
                  text: "20 % de votre part à l'offre acceptée, 80 % après 90 jours en poste. Le montant dépend du niveau scout et du salaire annuel du poste.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-[var(--gray-200)] bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                  <Icon className="h-10 w-10 text-[var(--primary)]" />
                  <h3 className="mt-3 font-semibold text-[var(--foreground)]">{title}</h3>
                  <p className="mt-2 text-sm text-[var(--gray-600)]">{text}</p>
                </div>
              ))}
            </div>
            <div className="mx-auto mt-14 max-w-3xl">
              <h3 className="text-center text-lg font-semibold text-[var(--foreground)]">Calendrier de paiement scout</h3>
              <div className="mt-6 overflow-hidden rounded-xl border border-[var(--gray-200)] bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--gray-200)] bg-[var(--gray-50)]">
                      <th className="px-4 py-3 font-semibold text-[var(--foreground)]">Étape</th>
                      <th className="px-4 py-3 font-semibold text-[var(--foreground)]">Délai</th>
                      <th className="px-4 py-3 font-semibold text-[var(--foreground)]">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--gray-100)]"><td className="px-4 py-3">Profil soumis & vérifié</td><td className="px-4 py-3">Sous 48 h</td><td className="px-4 py-3 font-medium">5 €</td></tr>
                    <tr className="border-b border-[var(--gray-100)]"><td className="px-4 py-3">Entretien RH décroché</td><td className="px-4 py-3">48 h</td><td className="px-4 py-3 font-medium">25 €</td></tr>
                    <tr className="border-b border-[var(--gray-100)]"><td className="px-4 py-3">Entretien final passé</td><td className="px-4 py-3">48 h</td><td className="px-4 py-3 font-medium">75 €</td></tr>
                    <tr className="border-b border-[var(--gray-100)]"><td className="px-4 py-3">Offre acceptée</td><td className="px-4 py-3">48 h</td><td className="px-4 py-3 font-medium">20 % de la commission scout</td></tr>
                    <tr><td className="px-4 py-3">Période d&apos;essai validée (J+90)</td><td className="px-4 py-3">Automatique</td><td className="px-4 py-3 font-medium">80 % restant</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-center text-sm text-[var(--gray-600)]">
                Exemple pour un recrutement à 65 k€ (niveau Confirmé 7 %) : micro-gains 105 € + commission à l&apos;offre ~455 € + à J+90 ~1 820 € ≈ <strong className="text-[var(--foreground)]">2 380 €</strong> au total.
              </p>
            </div>
          </div>
        </section>

        {/* Niveaux scout */}
        <section className="border-t border-[var(--gray-200)] bg-white py-16">
          <div className="layout-container">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)]">
              Niveaux scout
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-[var(--gray-600)]">
              Plus vous placez de candidats, plus votre taux de commission et vos avantages augmentent.
            </p>
            <div className="mx-auto mt-10 flex flex-wrap items-stretch justify-center gap-4">
              {[
                { label: "Débutant", range: "0–2 placements", rate: "5 %", bonus: "Accès au dashboard et aux bounties" },
                { label: "Confirmé", range: "3–9 placements", rate: "7 %", bonus: "Badge scout, accès CVthèque" },
                { label: "Expert", range: "10–24 placements", rate: "9 %", bonus: "Alertes offres urgentes, analytics" },
                { label: "Pro", range: "25+ placements", rate: "12 %", bonus: "Support dédié, avantages prioritaires" },
              ].map((item) => (
                <div key={item.label} className="w-full max-w-[200px] rounded-xl border border-[var(--primary)]/20 bg-[var(--secondary)]/30 p-5 text-center">
                  <span className="block text-lg font-bold text-[var(--foreground)]">{item.label}</span>
                  <span className="mt-1 block text-xs font-medium text-[var(--gray-600)]">{item.range}</span>
                  <span className="mt-2 inline-block rounded-full bg-[var(--primary)]/20 px-3 py-1 text-sm font-semibold text-[var(--primary)]">{item.rate}</span>
                  <p className="mt-3 text-xs text-[var(--gray-600)]">{item.bonus}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Règles et transparence */}
        <section className="border-t border-[var(--gray-200)] bg-[var(--gray-50)] py-16">
          <div className="layout-container">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)]">
              Règles et transparence
            </h2>
            <div className="mx-auto mt-10 flex max-w-3xl flex-col gap-4">
              {[
                "Consentement obligatoire : le candidat doit accepter d'être recommandé via le lien envoyé (valable 48 h).",
                "Un seul scout par candidat et par offre ou bounty. En cas de doublon, le premier enregistré est retenu.",
                "Auto-recommandation interdite : vous ne pouvez pas vous recommander vous-même pour une offre ou un bounty.",
                "Commission annulée si le candidat quitte l'entreprise avant 90 jours, en cas de fraude ou si le candidat était déjà connu du recruteur.",
                "Profil candidat : complétude minimale requise pour la soumission (règles détaillées dans le dashboard).",
              ].map((rule, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border border-[var(--gray-200)] bg-white p-4">
                  <Shield className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                  <p className="text-sm text-[var(--gray-700)]">{rule}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-[var(--gray-200)] bg-white py-16">
          <div className="layout-container">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)]">
              Questions fréquentes
            </h2>
            <div className="mx-auto mt-10 max-w-2xl space-y-6">
              {[
                {
                  q: "Qui peut devenir scout ?",
                  a: "Tout utilisateur inscrit sur CVthèque (candidat ou recruteur) peut créer un compte scout et recommander des candidats. Aucun statut professionnel particulier n'est requis.",
                },
                {
                  q: "Comment le candidat reçoit-il le lien de consentement ?",
                  a: "Après avoir créé une référence, vous recevez un lien unique (valable 48 h). Vous devez l'envoyer vous-même au candidat (email, messagerie, etc.). Le candidat clique et choisit Accepter ou Refuser.",
                },
                {
                  q: "Quelle est la différence entre une offre et un bounty ?",
                  a: "Une offre est un poste publié par un recruteur. Un bounty est une récompense fixe (ex. 500 €) versée au scout à l'embauche du candidat recommandé, pour un recrutement prioritaire. Vous choisissez l'un ou l'autre quand vous recommandez un candidat.",
                },
                {
                  q: "Quand suis-je payé ?",
                  a: "Les micro-gains (5 €, 25 €, 75 €) sont versés sous 48 h après validation de l'étape par le recruteur. La part à l'offre acceptée (20 %) sous 48 h après signature. Les 80 % restants après 90 jours en poste (période d'essai validée). Les modalités de virement (Stripe Connect, IBAN) sont gérées dans votre profil scout.",
                },
                {
                  q: "Que se passe-t-il si le candidat refuse ?",
                  a: "La référence passe au statut « Annulé ». Vous pouvez recommander un autre candidat pour la même offre ou bounty.",
                },
              ].map((faq, i) => (
                <div key={i} className="rounded-xl border border-[var(--gray-200)] bg-[var(--gray-50)] p-5">
                  <div className="flex items-start gap-3">
                    <HelpCircle className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                    <div>
                      <h3 className="font-semibold text-[var(--foreground)]">{faq.q}</h3>
                      <p className="mt-2 text-sm text-[var(--gray-600)]">{faq.a}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="border-t border-[var(--gray-200)] py-16">
          <div className="layout-container text-center">
            <Clock className="mx-auto h-12 w-12 text-[var(--primary)]" />
            <h2 className="mt-4 text-xl font-bold text-[var(--foreground)]">
              Prêt à recommander ?
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-[var(--gray-600)]">
              Connectez-vous pour accéder à votre dashboard scout : créez une référence, envoyez le lien au candidat et suivez vos gains.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/login?callbackUrl=/dashboard/talent-broker"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 font-semibold text-white hover:bg-[var(--primary-hover)]"
              >
                Ouvrir mon dashboard scout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="rounded-full border-2 border-[var(--gray-300)] px-6 py-3 font-medium text-[var(--gray-700)] hover:bg-[var(--gray-50)]"
              >
                Créer un compte
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
