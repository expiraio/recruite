import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { RecruiterApplicationsList } from "@/components/dashboard/RecruiterApplicationsList";
import { ChevronLeft } from "lucide-react";

export default async function RecruiterApplicationsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="min-h-0 animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Candidatures reçues
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Toutes les candidatures sur vos offres. Filtrez par offre, statut et score de match, triez, consultez le Match Réel et exportez en CSV.
      </p>
      <RecruiterApplicationsList className="mt-6" />
    </div>
  );
}
