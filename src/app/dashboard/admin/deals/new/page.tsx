import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CreateDealForm } from "./CreateDealForm";

export default async function NewDealPage() {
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
        <Link href="/dashboard/admin/deals" className="hover:text-foreground">Deals membres</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Nouveau deal</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Saisir un deal</h1>
      <p className="mt-1 text-muted-foreground">
        Créez une nouvelle offre partenaire pour les membres (candidats et/ou recruteurs).
      </p>
      <div className="mt-6">
        <CreateDealForm />
      </div>
    </div>
  );
}
