import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ConnectionRequestsPageClient } from "@/components/dashboard/ConnectionRequestsPageClient";
import { ChevronLeft } from "lucide-react";

export default async function ConnectionRequestsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="min-h-0 animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Demandes de connexion
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Acceptez ou refusez les demandes des recruteurs, consultez vos connexions et échangez en message.
      </p>
      <ConnectionRequestsPageClient className="mt-6" />
    </div>
  );
}
