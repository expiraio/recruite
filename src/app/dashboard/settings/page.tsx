import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AccountSettingsBlock } from "@/components/dashboard/AccountSettingsBlock";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard");

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4 mb-6"
        title="Paramètres du compte"
        description="Gérez votre profil, vos préférences, l'export de vos données et la sécurité de votre compte (RGPD)."
      />
      <AccountSettingsBlock />
    </div>
  );
}
