import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { JobOffersList } from "@/components/dashboard/JobOffersList";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function RecruiterOffersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in max-w-6xl">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 rounded-lg text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            Mes offres
          </h1>
          <p className="mt-1.5 text-[var(--muted-foreground)]">
            Créez et publiez des offres pour recevoir des candidatures. Cliquez sur une offre pour un aperçu rapide.
          </p>
        </div>
        <Button asChild className="shrink-0 rounded-xl">
          <Link href="/dashboard/offers/new">Nouvelle offre</Link>
        </Button>
      </div>
      <JobOffersList className="mt-8" />
    </div>
  );
}
