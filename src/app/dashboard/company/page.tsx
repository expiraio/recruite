import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { RecruiterCompanyForm } from "@/components/dashboard/RecruiterCompanyForm";
import { CompanyAgenciesBlock } from "@/components/dashboard/CompanyAgenciesBlock";
import { ChevronLeft } from "lucide-react";

export default async function RecruiterCompanyPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Fiche entreprise</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Fiche entreprise
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Consultez et modifiez les informations de votre entreprise (visible par les candidats).
      </p>
      <RecruiterCompanyForm className="mt-6" />
      <CompanyAgenciesBlock className="mt-6" />
    </div>
  );
}
