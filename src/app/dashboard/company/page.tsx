import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { RecruiterCompanyForm } from "@/components/dashboard/RecruiterCompanyForm";
import { CompanyAgenciesBlock } from "@/components/dashboard/CompanyAgenciesBlock";
import { BackLink } from "@/components/dashboard/BackLink";

export default async function RecruiterCompanyPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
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
