import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CompaniesList } from "@/components/dashboard/CompaniesList";
import { Building2, Briefcase } from "lucide-react";

export default async function CompaniesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col min-h-[calc(100vh-7rem)]">
      <header className="mb-6 shrink-0">
        <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
            <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          Annuaire des entreprises
        </h1>
        <p className="mt-2 text-[var(--muted-foreground)] sm:mt-3 sm:text-base max-w-2xl">
          Découvrez les entreprises qui recrutent, filtrez par secteur ou taille et consultez leurs offres.
          <Link href="/dashboard/jobs" className="ml-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
            <Briefcase className="h-3.5 w-3.5" aria-hidden />
            Voir toutes les offres
          </Link>
        </p>
      </header>
      <CompaniesList className="flex-1 min-h-0" />
    </div>
  );
}
