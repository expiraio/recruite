import { ProfileCandidateBlock } from "@/components/dashboard/ProfileCandidateBlock";
import Link from "next/link";
import { Briefcase, Building2 } from "lucide-react";

export default function ProfilePage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in">
      <header className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Mon profil
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Complétez votre profil et déposez votre CV pour apparaître dans les recherches et générer votre CV.
          <Link href="/dashboard/jobs" className="ml-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
            <Briefcase className="h-3.5 w-3.5" aria-hidden /> Parcourir les offres
          </Link>
          <span className="mx-1.5 text-[var(--border)]" aria-hidden>·</span>
          <Link href="/dashboard/companies" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
            <Building2 className="h-3.5 w-3.5" aria-hidden /> Annuaire des entreprises
          </Link>
        </p>
      </header>
      <ProfileCandidateBlock className="min-h-0 flex-1" />
    </div>
  );
}
