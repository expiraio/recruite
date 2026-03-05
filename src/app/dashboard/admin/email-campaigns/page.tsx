import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/dashboard/BackLink";
import { AdminEmailCampaignsClient } from "./AdminEmailCampaignsClient";

export default async function AdminEmailCampaignsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/admin" label="Retour à l'administration" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Campagnes email
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Envoyer un email à tous les candidats, tous les recruteurs ou l&apos;ensemble des utilisateurs actifs.
        </p>
      </div>
      <AdminEmailCampaignsClient />
    </div>
  );
}
