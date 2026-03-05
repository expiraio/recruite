import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminUsersClient } from "./AdminUsersClient";

export default async function AdminUsersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Utilisateurs</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Recherche et modération des comptes.</p>
      </div>
      <AdminUsersClient />
    </div>
  );
}
