import Link from "next/link";
import { FileQuestion, Home, Briefcase, Search } from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--feed-bg)]">
      <PublicHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <a
          href="#main-content"
          className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2"
        >
          Aller au contenu principal
        </a>
        <div id="main-content" className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]">
            <FileQuestion className="h-10 w-10" aria-hidden />
          </div>
          <p className="section-label-exsit mt-6">Erreur 404</p>
          <h1 className="section-title-exsit mt-2">Page introuvable</h1>
          <p className="section-subtitle-exsit mx-auto mt-3 max-w-sm">
            La page que vous recherchez n'existe pas ou a été déplacée.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex w-full min-h-[44px] min-tap-target items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              aria-label="Retour à l'accueil"
            >
              <Home className="h-4 w-4" aria-hidden />
              Accueil
            </Link>
            <Link
              href="/offres"
              className="inline-flex w-full min-h-[44px] min-tap-target items-center justify-center gap-2 rounded-full border-2 border-[var(--primary)] bg-transparent px-6 py-3 text-sm font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--secondary)] sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              aria-label="Voir les offres d'emploi"
            >
              <Briefcase className="h-4 w-4" aria-hidden />
              Offres
            </Link>
            <Link
              href="/fonctionnalites"
              className="inline-flex w-full min-h-[44px] min-tap-target items-center justify-center gap-2 rounded-full border-2 border-[var(--border)] bg-[var(--card)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              aria-label="Découvrir la plateforme"
            >
              <Search className="h-4 w-4" aria-hidden />
              Fonctionnalités
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
