import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MessagesBlock } from "@/components/dashboard/MessagesBlock";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-w-0 flex-1 animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <header className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">Messages</h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Échangez avec vos connexions (recruteurs ou candidats).
        </p>
      </header>
      <Suspense fallback={<div className="h-[400px] animate-pulse rounded-xl bg-[var(--muted)]" />}>
        <MessagesBlock />
      </Suspense>
    </div>
  );
}
