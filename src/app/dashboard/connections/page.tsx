import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { NetworkPageClient } from "@/components/dashboard/NetworkPageClient";
import { ChevronLeft } from "lucide-react";

export default async function ConnectionsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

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
        Mon réseau
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Gérez vos invitations envoyées et vos connexions. Recherchez des candidats, envoyez des demandes et gardez le contact.
      </p>
      <NetworkPageClient className="mt-6" />
    </div>
  );
}
