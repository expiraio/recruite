import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CompaniesList } from "@/components/dashboard/CompaniesList";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Building2, Briefcase } from "lucide-react";

export default async function CompaniesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col min-h-[calc(100vh-7rem)]">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        title="Annuaire des entreprises"
        description={
          <>
            Découvrez les entreprises qui recrutent, filtrez par secteur ou taille et consultez leurs offres.
            <span className="mt-2 block">
              <Link href="/dashboard/jobs" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
                <Briefcase className="h-3.5 w-3.5" aria-hidden />
                Voir toutes les offres
              </Link>
            </span>
          </>
        }
      />
      <CompaniesList className="flex-1 min-h-0 mt-6" />
    </div>
  );
}
