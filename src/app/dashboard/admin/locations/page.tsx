import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminLocationsClient } from "./AdminLocationsClient";

export default async function AdminLocationsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Villes & pays</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Données de référence pour les lieux (offres, profils). Créez des pays et des villes ou exécutez le seed.
          </p>
        </div>
        <Link
          href="/dashboard/admin"
          className="text-sm font-medium text-[var(--primary)] hover:underline"
        >
          ← Retour admin
        </Link>
      </div>
      <AdminLocationsClient />
    </div>
  );
}
