import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AccountSettingsBlock } from "@/components/dashboard/AccountSettingsBlock";
import { ChevronLeft } from "lucide-react";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard");

  return (
    <div className="animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        aria-label="Retour au tableau de bord"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Paramètres du compte
        </h1>
        <p className="mt-2 text-[var(--muted-foreground)] max-w-2xl">
          Gérez votre profil, vos préférences, l’export de vos données et la sécurité de votre compte (RGPD).
        </p>
      </header>
      <AccountSettingsBlock />
    </div>
  );
}
