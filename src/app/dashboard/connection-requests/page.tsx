import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ConnectionRequestsPageClient } from "@/components/dashboard/ConnectionRequestsPageClient";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function ConnectionRequestsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="min-h-0 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Demandes de connexion"
        description="Acceptez ou refusez les demandes des recruteurs, consultez vos connexions et échangez en message."
      />
      <ConnectionRequestsPageClient className="mt-6" />
    </div>
  );
}
