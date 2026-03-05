import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { MessagesBlock } from "@/components/dashboard/MessagesBlock";
import { Suspense } from "react";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-w-0 flex-1 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4 mb-4"
        title="Messages"
        description="Échangez avec vos connexions (recruteurs ou candidats)."
      />
      <Suspense fallback={<div className="h-[400px] animate-pulse rounded-xl bg-[var(--muted)]" role="status" aria-live="polite"><span className="sr-only">Chargement des messages…</span></div>}>
        <MessagesBlock />
      </Suspense>
    </div>
  );
}
