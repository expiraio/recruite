import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MyApplicationsList } from "@/components/dashboard/MyApplicationsList";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Briefcase, Building2 } from "lucide-react";

export default async function SavedOffersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col min-h-[calc(100vh-7rem)]">
      <BackLink href="/dashboard/jobs" label="Retour aux offres" />
      <PageHeader
        title="Offres enregistrées"
        description={
          <>
            Les offres que vous avez enregistrées pour postuler plus tard.
            <span className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
              <Link href="/dashboard/jobs" className="text-[var(--primary)] hover:underline inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5" aria-hidden /> Parcourir les offres
              </Link>
              <span className="text-[var(--border)]" aria-hidden>·</span>
              <Link href="/dashboard/companies" className="text-[var(--primary)] hover:underline inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" aria-hidden /> Annuaire des entreprises
              </Link>
            </span>
          </>
        }
      />
      <MyApplicationsList className="mt-6 flex-1 min-h-0" defaultFilter="saved" />
    </div>
  );
}
