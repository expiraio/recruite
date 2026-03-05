import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { NetworkPageClient } from "@/components/dashboard/NetworkPageClient";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function ConnectionsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="min-h-0 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Mon réseau"
        description="Gérez vos invitations envoyées et vos connexions. Recherchez des candidats, envoyez des demandes et gardez le contact."
      />
      <NetworkPageClient className="mt-6" />
    </div>
  );
}
