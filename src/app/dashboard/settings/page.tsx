import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AccountSettingsBlock } from "@/components/dashboard/AccountSettingsBlock";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard");

  return (
    <div>
      <header className="mb-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Paramètres du compte
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Profil utilisateur, préférences, export de vos données et gestion du compte (RGPD).
        </p>
      </header>
      <AccountSettingsBlock className="mt-6" />
    </div>
  );
}
