import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { OutreachSequencesBlock } from "@/components/dashboard/OutreachSequencesBlock";
import { ChevronLeft } from "lucide-react";

export default async function OutreachSequencesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Séquences d&apos;outreach
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Envoyez des séquences d&apos;emails personnalisés (relances J+3, J+7…). Ajoutez des candidats depuis leur fiche profil.
      </p>
      <OutreachSequencesBlock className="mt-6" />
    </div>
  );
}
