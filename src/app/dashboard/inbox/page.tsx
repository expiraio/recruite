import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { InboxBlock } from "@/components/dashboard/InboxBlock";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function InboxPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-0 min-w-0 flex-1 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Notifications"
        description="Demandes de connexion, réponses à vos candidatures et actualités."
      />
      <InboxBlock className="mt-6" />
    </div>
  );
}
