import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminInvoicesClient } from "./AdminInvoicesClient";

export default async function AdminInvoicesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Factures
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Gestion des factures plateforme (bounties, scout payouts, crédits). Créer un brouillon, passer en envoyé ou payé.
      </p>
      <div className="mt-6">
        <AdminInvoicesClient />
      </div>
    </div>
  );
}
