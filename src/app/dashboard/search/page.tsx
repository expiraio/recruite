import { Suspense } from "react";
import Link from "next/link";
import { SearchCandidatesBlock } from "@/components/dashboard/SearchCandidatesBlock";
import { ChevronLeft } from "lucide-react";

export default function SearchPage() {
  return (
    <div className="flex h-full min-h-0 max-h-[calc(100vh-56px-2.5rem)] flex-1 flex-col animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Recherche candidats
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Trouvez des profils par mots-clés, localisation, compétences et expérience. Enregistrez vos recherches et activez les alertes.
          <Link href="/aide/recherche-ia" className="ml-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
            Conseils recherche IA
          </Link>
        </p>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[400px] flex-col gap-4">
            <div className="h-12 w-3/4 max-w-md shrink-0 animate-pulse rounded-xl bg-[var(--muted)]" />
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
              <div className="h-[420px] shrink-0 animate-pulse rounded-2xl bg-[var(--muted)]" />
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl bg-[var(--muted)]" />
                ))}
              </div>
            </div>
          </div>
        }
      >
        <SearchCandidatesBlock className="flex min-h-0 flex-1 flex-col" />
      </Suspense>
    </div>
  );
}
