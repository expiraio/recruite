import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { InboxBlock } from "@/components/dashboard/InboxBlock";
import { ChevronLeft } from "lucide-react";

export default async function InboxPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-0 min-w-0 flex-1 animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Notifications
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Demandes de connexion, réponses à vos candidatures et actualités.
        </p>
      </header>
      <InboxBlock className="mt-2" />
    </div>
  );
}
