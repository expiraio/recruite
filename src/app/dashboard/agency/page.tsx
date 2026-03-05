import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AgencyOffersList } from "@/components/dashboard/AgencyOffersList";

export default async function AgencyDashboardPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "agency") redirect("/dashboard");

  return (
    <div className="feed-container space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Offres ouvertes aux agences</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Consultez les offres pour lesquelles vous pouvez soumettre des candidats.
        </p>
      </div>
      <AgencyOffersList />
    </div>
  );
}
