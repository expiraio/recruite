import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { JobOffersBrowse } from "@/components/dashboard/JobOffersBrowse";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function CandidateJobsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col min-h-[calc(100vh-7rem)] animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4 mb-6 shrink-0"
        title="Offres d'emploi"
        description={
          <>
            Parcourez les offres par poste, lieu, entreprise et type de contrat. Enregistrez vos favoris et postulez en un clic.
            <Link href="/dashboard/companies" className="ml-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
              Parcourir par entreprise
            </Link>
            <span className="mx-1.5 text-[var(--border)]" aria-hidden>·</span>
            <Link href="/aide/recherche-ia" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
              Recherche par IA — comment ça marche ?
            </Link>
          </>
        }
      />
      <Suspense
        fallback={
          <div className="flex min-h-[400px] flex-col gap-4">
            <div className="h-12 w-3/4 max-w-md shrink-0 animate-pulse rounded-xl bg-[var(--muted)]" />
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
              <div className="h-[360px] shrink-0 animate-pulse rounded-2xl bg-[var(--muted)]" />
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl bg-[var(--muted)]" />
                ))}
              </div>
            </div>
          </div>
        }
      >
        <JobOffersBrowse className="flex min-h-0 flex-1 flex-col" />
      </Suspense>
    </div>
  );
}
