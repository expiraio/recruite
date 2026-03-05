import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { RecruiterApplicationsList } from "@/components/dashboard/RecruiterApplicationsList";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function RecruiterApplicationsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="min-h-0 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Candidatures reçues"
        description="Toutes les candidatures sur vos offres. Filtrez par offre, statut et score de match, triez, consultez le Match Réel et exportez en CSV."
      />
      <RecruiterApplicationsList className="mt-6" />
    </div>
  );
}
