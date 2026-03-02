import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { CandidateAnalyticsBlock } from "@/components/dashboard/CandidateAnalyticsBlock";
import { RecruiterAnalyticsBlock } from "@/components/dashboard/RecruiterAnalyticsBlock";
import { RecruitmentDashboardBlock } from "@/components/dashboard/RecruitmentDashboardBlock";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = (session.user as { role?: string }).role ?? "candidate";

  if (role === "recruiter") {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
        <Link
          href="/dashboard"
          className="mb-4 shrink-0 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ChevronLeft className="h-4 w-4" />
          Retour au tableau de bord
        </Link>
        <header className="mb-6 shrink-0">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            Statistiques
          </h1>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Recherches, vues de profils, favoris et compétences recherchées sur la période.
          </p>
        </header>
        <div className="min-h-0 flex-1 space-y-10">
          <section>
            <h2 className="mb-4 text-lg font-semibold text-[var(--foreground)]">Recrutement</h2>
            <RecruitmentDashboardBlock />
          </section>
          <section>
            <h2 className="mb-4 text-lg font-semibold text-[var(--foreground)]">Recherche de profils</h2>
            <RecruiterAnalyticsBlock />
          </section>
        </div>
      </div>
    );
  }

  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 shrink-0 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <header className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Statistiques
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Vues de votre profil, évolution et entreprises intéressées.
        </p>
      </header>
      <div className="min-h-0 flex-1">
        <CandidateAnalyticsBlock />
      </div>
    </div>
  );
}
