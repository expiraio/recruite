import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import {
  Sparkles,
  Search,
  MapPin,
  Filter,
  Lightbulb,
  HelpCircle,
  ArrowRight,
  Users,
  ChevronLeft,
  Bookmark,
  SlidersHorizontal,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Conseils recherche IA | Candidats & Recruteurs | Aide CVthèque",
  description:
    "Recherche par IA pour candidats (trouver des offres) et recruteurs (trouver des candidats). Conseils, exemples et bonnes pratiques.",
  openGraph: {
    title: "Conseils recherche IA | CVthèque",
    description: "Comment bien utiliser la recherche IA : candidats (offres) et recruteurs (candidats).",
    url: `${SITE_URL}/aide/recherche-ia`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/aide/recherche-ia` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Conseils recherche IA | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function AideRechercheIAPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <Link
            href="/aide"
            className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <ChevronLeft className="h-4 w-4" />
            Retour à l&apos;aide
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
                Conseils recherche IA
              </h1>
              <p className="mt-1 text-[var(--muted-foreground)]">
                Pour les <strong className="text-[var(--foreground)]">recruteurs</strong> (trouver des candidats) et les{" "}
                <strong className="text-[var(--foreground)]">candidats</strong> (trouver des offres).
              </p>
            </div>
          </div>

          <p className="mt-6 text-[var(--muted-foreground)] leading-relaxed">
            La recherche pilotée par l&apos;IA permet d&apos;exprimer ce que vous cherchez avec vos propres mots et d&apos;obtenir des résultats pertinents. Selon votre profil, vous cherchez des <strong className="text-[var(--foreground)]">offres d&apos;emploi</strong> ou des <strong className="text-[var(--foreground)]">candidats</strong> : les conseils ci-dessous s&apos;adaptent à chaque cas.
          </p>

          {/* ——— RECRUTEURS ——— */}
          <section className="mt-12 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]" aria-labelledby="recruteurs-heading">
            <h2 id="recruteurs-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Users className="h-5 w-5 text-[var(--primary)]" />
              Pour les recruteurs : trouver des candidats
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)] leading-relaxed">
              Depuis la page <strong className="text-[var(--foreground)]">Recherche candidats</strong>, utilisez la barre de recherche (mots-clés + lieu) puis les filtres avancés pour cibler les profils. La recherche sémantique et le score de match vous aident à prioriser les candidats les plus alignés avec votre besoin.
            </p>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <Search className="h-4 w-4 text-[var(--primary)]" />
              Mots-clés et localisation
            </h3>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--muted-foreground)]">
              <li><strong className="text-[var(--foreground)]">Mots-clés</strong> : titre de poste, technologies, domaines (ex. &laquo; React Node.js &raquo;, &laquo; Product Manager SaaS &raquo;). Plusieurs termes sont combinés (ET logique).</li>
              <li><strong className="text-[var(--foreground)]">Localisation</strong> : ville, région ou pays pour filtrer par zone géographique.</li>
              <li>Utilisez les <strong className="text-[var(--foreground)]">suggestions</strong> sous la barre (Développeur, Paris, Confirmé, Télétravail…) pour remplir rapidement les champs.</li>
            </ul>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" />
              Filtres avancés
            </h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Ouvrez le panneau &laquo; Filtres &raquo; pour affiner :
            </p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--muted-foreground)]">
              <li><strong className="text-[var(--foreground)]">Compétences</strong> : toutes requises (ET), ou ajoutez des compétences optionnelles (OR) / exclues (NOT).</li>
              <li><strong className="text-[var(--foreground)]">Expérience</strong> : années d&apos;expérience min/max, années dans l&apos;entreprise actuelle.</li>
              <li><strong className="text-[var(--foreground)]">Séniorité</strong>, <strong className="text-[var(--foreground)]">mode de travail</strong> (télétravail, hybride, sur site), <strong className="text-[var(--foreground)]">disponibilité</strong>.</li>
              <li><strong className="text-[var(--foreground)]">Salaire</strong> (fourchette en k€), <strong className="text-[var(--foreground)]">profil mis à jour</strong> (derniers X jours).</li>
            </ul>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              Tri et score de match
            </h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Choisissez le tri dans la liste des résultats : <strong className="text-[var(--foreground)]">Dernière MAJ</strong>, <strong className="text-[var(--foreground)]">Expérience</strong>, <strong className="text-[var(--foreground)]">Pertinence</strong>, <strong className="text-[var(--foreground)]">Similarité (IA)</strong> ou <strong className="text-[var(--foreground)]">Complétion</strong>. Le score de match (quand disponible) indique à quel point le profil correspond à vos critères. Utilisez les facettes &laquo; Affiner par &raquo; (compétences, lieu, expérience) pour restreindre en un clic.
            </p>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <Bookmark className="h-4 w-4 text-[var(--primary)]" />
              Recherches sauvegardées et export
            </h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Enregistrez une recherche (nom + bouton &laquo; Enregistrer &raquo;) pour la retrouver dans &laquo; Charger une recherche &raquo;. Activez les <strong className="text-[var(--foreground)]">alertes</strong> pour recevoir les nouveaux candidats correspondant à la recherche. Exportez la liste des résultats en <strong className="text-[var(--foreground)]">CSV</strong> depuis le bouton &laquo; Exporter CSV &raquo;.
            </p>

            <div className="mt-6">
              <Link
                href="/dashboard/search"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
              >
                <Search className="h-4 w-4" />
                Rechercher des candidats
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* ——— CANDIDATS ——— */}
          <section className="mt-12 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]" aria-labelledby="candidats-heading">
            <h2 id="candidats-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Search className="h-5 w-5 text-[var(--primary)]" />
              Pour les candidats : trouver des offres d&apos;emploi
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)] leading-relaxed">
              Décrivez le poste que vous voulez avec vos propres mots. Le système interprète votre requête et le contenu des annonces pour vous proposer des offres pertinentes.
            </p>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              Démarrer en 3 étapes
            </h3>
            <ol className="mt-3 space-y-4">
              <li className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-sm font-semibold text-[var(--primary)]">1</span>
                <div>
                  <strong className="text-[var(--foreground)]">Décrivez le poste avec vos mots.</strong>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)] italic">
                    Ex. : &laquo; Je veux utiliser mes compétences en marketing pour contribuer à la recherche contre le cancer. &raquo;
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-sm font-semibold text-[var(--primary)]">2</span>
                <div>
                  <strong className="text-[var(--foreground)]">Précisez pour affiner.</strong> Lieu, type de contrat, secteur.
                  <p className="mt-1 text-sm text-[var(--muted-foreground)] italic">
                    Ex. : &laquo; Offres à temps partiel en télétravail, secteur santé. &raquo;
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-sm font-semibold text-[var(--primary)]">3</span>
                <div>
                  <strong className="text-[var(--foreground)]">Utilisez les filtres.</strong> Date de publication, type de contrat, lieu, score de match.
                </div>
              </li>
            </ol>

            <h3 className="mt-6 flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <Filter className="h-4 w-4 text-[var(--primary)]" />
              Ce que vous pouvez inclure
            </h3>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--muted-foreground)]">
              <li>Le <strong className="text-[var(--foreground)]">poste</strong> : intitulé, niveau d&apos;expérience, type de contrat</li>
              <li>Le <strong className="text-[var(--foreground)]">contexte</strong> : secteur, lieu</li>
              <li>Vos <strong className="text-[var(--foreground)]">compétences</strong> ou centres d&apos;intérêt</li>
            </ul>
            <p className="mt-3 text-sm font-medium text-[var(--foreground)]">Exemples de requêtes :</p>
            <ul className="mt-2 space-y-1 text-sm text-[var(--muted-foreground)]">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[var(--muted-foreground)]" />
                &laquo; Emplois commerciaux junior dans la santé, publiés la semaine dernière. &raquo;
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[var(--muted-foreground)]" />
                &laquo; Postes tech passionné jeu vidéo. &raquo;
              </li>
            </ul>

            <div className="mt-6">
              <Link
                href="/dashboard/jobs"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
              >
                <Search className="h-4 w-4" />
                Voir les offres d&apos;emploi
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* Comment ça marche (commun) */}
          <section className="mt-12 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Lightbulb className="h-5 w-5 text-[var(--primary)]" />
              Comment ça marche
            </h2>
            <p className="mt-4 text-[var(--muted-foreground)] leading-relaxed">
              La recherche classique repose sur des mots-clés exacts et des filtres fixes. La recherche par IA s&apos;appuie sur des modèles de langage pour comprendre l&apos;intention derrière votre requête et analyser les contenus (annonces ou profils) en quelques millisecondes. Vous obtenez des correspondances plus pertinentes.
            </p>
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              Exemple : une recherche &laquo; développeur React débutant &raquo; peut remonter des postes comme &laquo; Développeur front-end junior &raquo; ou &laquo; Ingénieur React &raquo;, même si le mot &laquo; débutant &raquo; n&apos;apparaît pas. Le système relie votre intention aux offres ou profils adaptés.
            </p>
          </section>

          {/* Limites et conseils */}
          <section className="mt-12">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <HelpCircle className="h-5 w-5 text-[var(--primary)]" />
              Pour de meilleurs résultats
            </h2>
            <p className="mt-4 text-[var(--muted-foreground)] leading-relaxed">
              Si la requête est trop large ou si les termes ont plusieurs sens, les résultats peuvent être moins ciblés. <strong className="text-[var(--foreground)]">Conseil :</strong> ajoutez du contexte (domaine, stack, type de poste, lieu) pour affiner. Décrivez ce que vous voulez (intérêts, expérience) plutôt que ce que vous ne voulez pas.
            </p>
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-4">
              <p className="font-medium text-[var(--foreground)]">À savoir :</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[var(--muted-foreground)]">
                <li>Les exclusions fines (ex. &laquo; santé sauf infirmier &raquo;) ne sont pas encore supportées.</li>
                <li>Formulations comme &laquo; emplois pour lesquels je suis qualifié &raquo; ne sont pas encore interprétées ; décrivez le poste ou les compétences ciblées.</li>
              </ul>
            </div>
          </section>

          <nav className="mt-12 flex flex-wrap gap-4" aria-label="Actions suivantes">
            <Link
              href="/dashboard/search"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
            >
              <Users className="h-4 w-4" />
              Recherche candidats (recruteur)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard/jobs"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]/50"
            >
              <Search className="h-4 w-4" />
              Offres d&apos;emploi (candidat)
            </Link>
            <Link
              href="/aide"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-6 py-3 text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30"
            >
              Aide & Ressources
            </Link>
          </nav>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
