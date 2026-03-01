import Link from "next/link";
import { FileQuestion, Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--feed-bg)] px-4">
      <div className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]">
          <FileQuestion className="h-10 w-10" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
          Page introuvable
        </h1>
        <p className="mt-3 max-w-sm text-[var(--gray-500)]">
          La page que vous recherchez n’existe pas ou a été déplacée.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] sm:w-auto"
          >
            <Home className="h-4 w-4" />
            Retour à l’accueil
          </Link>
          <Link
            href="/fonctionnalites"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--gray-300)] bg-[var(--white)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--gray-100)] sm:w-auto"
          >
            <Search className="h-4 w-4" />
            Découvrir la plateforme
          </Link>
        </div>
      </div>
    </div>
  );
}
