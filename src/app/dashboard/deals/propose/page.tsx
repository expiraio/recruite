import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ProposeDealForm } from "./ProposeDealForm";
import { MyDealsList } from "./MyDealsList";

export default async function ProposeDealPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (!role || (role !== "candidate" && role !== "recruiter" && role !== "admin")) {
    redirect("/dashboard");
  }

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/deals" className="hover:text-foreground">Deals membres</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Proposer un deal</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Proposer un deal</h1>
      <p className="mt-1 text-muted-foreground">
        Soumettez une offre partenaire. Elle sera visible par les membres après validation par un administrateur.
      </p>
      <div className="mt-6">
        <ProposeDealForm />
      </div>
      <MyDealsList />
    </div>
  );
}
