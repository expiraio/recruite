import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BackLink } from "@/components/dashboard/BackLink";
import { ProposeDealForm } from "./ProposeDealForm";
import { MyDealsList } from "./MyDealsList";

export default async function ProposeDealPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (!role || (role !== "candidate" && role !== "recruiter" && role !== "admin")) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/deals" label="Retour aux deals" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">Proposer un deal</h1>
          <p className="mt-1 text-[var(--gray-600)]">
            Soumettez une offre partenaire. Elle sera visible par les membres après validation par un administrateur.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <ProposeDealForm />
      </div>
      <MyDealsList />
    </div>
  );
}
