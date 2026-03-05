import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminActivityClient } from "./AdminActivityClient";

export default async function AdminActivityPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Journaux d’activité</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Historique des actions de sécurité (connexions, inscriptions, réinitialisation MDP, etc.).</p>
      </div>
      <AdminActivityClient />
    </div>
  );
}
