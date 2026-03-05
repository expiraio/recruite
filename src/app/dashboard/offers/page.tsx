import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { JobOffersList } from "@/components/dashboard/JobOffersList";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function RecruiterOffersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in max-w-6xl">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Mes offres"
        description="Créez et publiez des offres pour recevoir des candidatures. Cliquez sur une offre pour un aperçu rapide."
        actions={
          <Button asChild className="shrink-0 rounded-xl">
            <Link href="/dashboard/offers/new">Nouvelle offre</Link>
          </Button>
        }
      />
      <JobOffersList className="mt-8" />
    </div>
  );
}
