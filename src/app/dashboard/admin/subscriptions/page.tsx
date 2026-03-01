import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminSubscriptionsClient } from "./AdminSubscriptionsClient";

export default async function AdminSubscriptionsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Abonnements
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Vue d&apos;ensemble des plans recruteurs (Starter, Pro, Enterprise) et statuts de paiement.
      </p>
      <div className="mt-6">
        <AdminSubscriptionsClient />
      </div>
    </div>
  );
}
