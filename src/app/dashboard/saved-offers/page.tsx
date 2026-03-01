import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MyApplicationsList } from "@/components/dashboard/MyApplicationsList";

export default async function SavedOffersPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard/jobs" className="hover:text-foreground">Offres</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Offres enregistrées</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
        Offres enregistrées
      </h1>
      <p className="mt-1 text-[var(--muted)]">
        Les offres que vous avez enregistrées pour postuler plus tard.
      </p>
      <MyApplicationsList className="mt-6" defaultFilter="saved" />
    </div>
  );
}
