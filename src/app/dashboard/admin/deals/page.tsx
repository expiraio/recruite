import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminDealsClient } from "./AdminDealsClient";

export default async function AdminDealsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/admin" className="hover:text-foreground">Admin</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Deals membres</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Gestion des deals membres</h1>
      <p className="mt-1 text-muted-foreground">
        Créer, modifier et supprimer les offres partenaires affichées sur la page Deals membres (candidats et recruteurs).
      </p>
      <AdminDealsClient />
    </div>
  );
}
