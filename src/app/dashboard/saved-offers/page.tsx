import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MyApplicationsList } from "@/components/dashboard/MyApplicationsList";
import { Briefcase, Building2 } from "lucide-react";

export default async function SavedOffersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col min-h-[calc(100vh-7rem)]">
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard/jobs" className="hover:text-foreground">Offres</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Offres enregistrées</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
        Offres enregistrées
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Les offres que vous avez enregistrées pour postuler plus tard.
        <Link href="/dashboard/jobs" className="ml-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
          <Briefcase className="h-3.5 w-3.5" aria-hidden /> Parcourir les offres
        </Link>
        <span className="mx-1.5 text-[var(--border)]" aria-hidden>·</span>
        <Link href="/dashboard/companies" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline">
          <Building2 className="h-3.5 w-3.5" aria-hidden /> Annuaire des entreprises
        </Link>
      </p>
      <MyApplicationsList className="mt-6 flex-1 min-h-0" defaultFilter="saved" />
    </div>
  );
}
