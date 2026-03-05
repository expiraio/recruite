import Link from "next/link";
import { Shield, Mail } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--white)] py-10 pb-safe">
      <div className="layout-container max-w-6xl">
        {/* Newsletter / Restez informé — CTA */}
        <div className="card-exsit bg-[var(--feed-bg)] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">Restez informé</h3>
                <p className="mt-0.5 text-sm text-[var(--gray-500)]">
                  Nouveautés, conseils recrutement et offres. Créez un compte pour ne rien manquer.
                </p>
              </div>
            </div>
            <Link
              href="/register"
              className="shrink-0 rounded-full bg-[var(--primary)] px-6 py-3 min-h-[44px] text-center text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] inline-flex items-center justify-center min-tap-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Créer un compte gratuit
            </Link>
          </div>
        </div>

        {/* Trust line */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-center text-sm text-[var(--gray-500)]">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-[var(--accent-emerald)]" aria-hidden />
            Données RGPD
          </span>
          <span className="inline-flex items-center gap-1.5">Paiement sécurisé (Stripe)</span>
          <span className="inline-flex items-center gap-1.5">Sans engagement</span>
        </div>

        <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link href="/" className="flex items-center gap-2 text-lg font-bold text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--primary)] text-sm font-bold text-white">
                CV
              </span>
              CVthèque
            </Link>
            <p className="mt-2 max-w-xs text-sm text-[var(--gray-500)]">
              Plateforme de recrutement pour candidats et recruteurs, tous secteurs.
            </p>
          </div>
          <nav className="grid gap-6 sm:grid-cols-4" aria-label="Pied de page">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                Plateforme
              </p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/offres" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Offres</Link></li>
                <li><Link href="/missions" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Missions</Link></li>
                <li><Link href="/freelances" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Freelances</Link></li>
                <li><Link href="/tarifs" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Tarifs</Link></li>
                <li><Link href="/fonctionnalites" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Fonctionnalités</Link></li>
                <li><Link href="/partenaires" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Partenaires</Link></li>
                <li><Link href="/aide" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Aide</Link></li>
                <li><Link href="/a-propos" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">À propos</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                Ressources
              </p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/aide/freelances-nomades" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Freelances &amp; nomades</Link></li>
                <li><Link href="/quiz/entretien" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Quiz entretien</Link></li>
                <li><Link href="/quiz/metier-tech" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Orientation métier</Link></li>
                <li><Link href="/conseils/cv" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Conseils CV</Link></li>
                <li><Link href="/conseils/entretien" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Questions entretien</Link></li>
                <li><Link href="/deals" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Deals membres</Link></li>
                <li><Link href="/devis-candidat" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Devis candidat</Link></li>
                <li><Link href="/talent-broker" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Talent Broker</Link></li>
                <li><Link href="/salaires" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Salaires</Link></li>
                <li><Link href="/outils/calculateur-salaire" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Calculateur salaire</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                Compte
              </p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/register" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">S&apos;inscrire</Link></li>
                <li><Link href="/login" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Connexion</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                Légal
              </p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/cgu" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">CGU</Link></li>
                <li><Link href="/confidentialite" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Confidentialité</Link></li>
                <li><Link href="/contact" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Contact</Link></li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="mt-10 border-t border-[var(--border)] pt-8 text-center text-sm text-[var(--gray-500)]">
          © {new Date().getFullYear()} CVthèque · Plateforme recrutement tous secteurs
        </div>
      </div>
    </footer>
  );
}
