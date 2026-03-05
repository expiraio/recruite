import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BackLink } from "@/components/dashboard/BackLink";
import { CreateDealForm } from "./CreateDealForm";

export default async function NewDealPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <BackLink href="/dashboard/admin/deals" label="Retour à la liste des deals" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)]">Saisir un deal</h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Créez une nouvelle offre partenaire pour les membres (candidats et/ou recruteurs).
      </p>
      <div className="mt-6">
        <CreateDealForm />
      </div>
    </div>
  );
}
