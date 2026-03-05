import Link from "next/link";
import { ScrollToTopButton } from "@/components/ui/ScrollToTopButton";

export function PublicLayout({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
}) {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--gray-200)] bg-[var(--white)]/95 backdrop-blur-sm shadow-sm">
        <div className="layout-container flex h-16 max-w-6xl items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[var(--foreground)] transition-opacity hover:opacity-90"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--primary)] text-lg font-bold text-white shadow-sm">
              CV
            </span>
            <span className="text-xl font-bold tracking-tight">CVthèque</span>
            <span className="hidden rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--primary)] sm:inline">
              Tous secteurs
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link
              href="/conseils"
              className="hidden rounded-full px-3 py-2 text-sm text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] sm:block"
            >
              Blog & Conseils
            </Link>
            <Link
              href="/conseils/cv"
              className="hidden rounded-full px-3 py-2 text-sm text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] sm:block"
            >
              Conseils CV
            </Link>
            <Link
              href="/conseils/entretien"
              className="hidden rounded-full px-3 py-2 text-sm text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] sm:block"
            >
              Questions entretien
            </Link>
            <Link
              href="/quiz/entretien"
              className="rounded-full px-3 py-2 text-sm font-medium text-[var(--primary)] transition-colors hover:bg-[var(--secondary)]"
            >
              Quiz entretien
            </Link>
            <Link
              href="/login"
              className="rounded-full px-4 py-2.5 text-sm font-medium text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)]"
            >
              Connexion
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md"
            >
              S&apos;inscrire
            </Link>
          </nav>
        </div>
      </header>

      <main className="layout-container max-w-4xl py-10 sm:py-14">
        {title && (
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-lg text-[var(--gray-500)]">{description}</p>
            )}
          </div>
        )}
        {children}
      </main>

      <footer className="border-t border-[var(--gray-200)] bg-[var(--white)] py-10 mt-16">
        <div className="layout-container max-w-6xl">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Link href="/" className="flex items-center gap-2 text-lg font-bold text-[var(--foreground)]">
                <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--primary)] text-sm font-bold text-white">
                  CV
                </span>
                CVthèque
              </Link>
              <p className="mt-2 max-w-xs text-sm text-[var(--gray-500)]">
                Plateforme de recrutement pour candidats et recruteurs, tous secteurs et domaines.
              </p>
            </div>
            <nav className="grid gap-6 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                  Ressources
                </p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <Link href="/conseils" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Blog & Conseils
                    </Link>
                  </li>
                  <li>
                    <Link href="/quiz/entretien" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Quiz préparation entretien
                    </Link>
                  </li>
                  <li>
                    <Link href="/quiz/metier-tech" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Quel métier tech pour moi ?
                    </Link>
                  </li>
                  <li>
                    <Link href="/conseils/entretien" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Questions entretien
                    </Link>
                  </li>
                  <li>
                    <Link href="/conseils/cv" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Conseils CV
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                  Compte
                </p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <Link href="/register" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      S&apos;inscrire
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Connexion
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">
                  Légal
                </p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <Link href="/cgu" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      CGU
                    </Link>
                  </li>
                  <li>
                    <Link href="/confidentialite" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Confidentialité
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="text-sm text-[var(--gray-500)] hover:text-[var(--primary)] hover:underline">
                      Contact
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>
          <div className="mt-10 border-t border-[var(--gray-200)] pt-8 text-center text-sm text-[var(--gray-500)]">
            © {new Date().getFullYear()} CVthèque · Plateforme recrutement tous secteurs
          </div>
        </div>
      </footer>
      <ScrollToTopButton />
    </div>
  );
}
