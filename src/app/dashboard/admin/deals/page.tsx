import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BackLink } from "@/components/dashboard/BackLink";
import { AdminDealsClient } from "./AdminDealsClient";

export default async function AdminDealsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <BackLink href="/dashboard/admin" label="Admin" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)]">Gestion des deals membres</h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Créer, modifier et supprimer les offres partenaires affichées sur la page Deals membres (candidats et recruteurs).
      </p>
      <AdminDealsClient />
    </div>
  );
}
