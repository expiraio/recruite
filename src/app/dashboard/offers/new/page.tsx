import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { NewJobOfferForm } from "@/components/dashboard/NewJobOfferForm";

export default async function NewOfferPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
      <Link
        href="/dashboard/offers"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] underline-offset-4 hover:underline"
      >
        <span aria-hidden>←</span> Retour aux offres
      </Link>
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Nouvelle offre d&apos;emploi
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Remplissez les champs puis enregistrez en brouillon ou publiez. Une offre complète attire plus de candidats.
        </p>
      </div>
      <NewJobOfferForm className="min-h-0 flex-1" />
    </div>
  );
}
