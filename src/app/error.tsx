"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("Application error:", error);
    }
  }, [error]);

  const handleReset = () => {
    setResetting(true);
    reset();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--feed-bg)] px-4">
      <div className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" role="img" aria-hidden="true">
          <AlertTriangle className="h-10 w-10" />
        </div>
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Une erreur est survenue
        </h1>
        <p className="mt-3 max-w-md text-sm text-[var(--gray-500)]">
          Désolé, une erreur inattendue s&apos;est produite. Vous pouvez réessayer ou retourner à l&apos;accueil.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            aria-busy={resetting}
            aria-label="Réessayer de charger la page"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 disabled:opacity-70 sm:w-auto min-h-[44px]"
          >
            {resetting ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden />
            )}
            {resetting ? "Réessai…" : "Réessayer"}
          </button>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--gray-300)] bg-[var(--white)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--gray-100)] sm:w-auto"
            aria-label="Retour à l'accueil"
          >
            <Home className="h-4 w-4" />
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
