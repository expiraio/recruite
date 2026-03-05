import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CandidateChatBlock } from "@/components/dashboard/CandidateChatBlock";
import { RecruiterChatBlock } from "@/components/dashboard/RecruiterChatBlock";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = (session.user as { role?: string }).role ?? "candidate";

  const isCandidate = role === "candidate";
  const isRecruiter = role === "recruiter";

  if (!isCandidate && !isRecruiter) {
    return (
      <div className="space-y-6 max-w-4xl">
        <BackLink href="/dashboard" label="Retour au tableau de bord" />
        <PageHeader
          title="Assistant"
          description="L'assistant conversationnel est disponible pour les candidats et les recruteurs."
        />
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]">
          <p className="text-sm text-[var(--muted-foreground)]">
            Créez un compte <strong className="text-[var(--foreground)]">candidat</strong> ou <strong className="text-[var(--foreground)]">recruteur</strong> pour accéder à l&apos;assistant et aux conseils personnalisés.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Paramètres du compte
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        title="Assistant"
        description={
          isCandidate
            ? "Conseils pour votre profil, CV et recherche d'emploi. Réponses personnalisées selon votre profil."
            : "Recherchez des candidats en langage naturel ou posez vos questions sur la plateforme."
        }
        actions={
          isCandidate ? (
            <Link
              href="/dashboard/profile"
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] hover:shadow-[var(--shadow-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Mon profil
            </Link>
          ) : (
            <Link
              href="/dashboard/search"
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] hover:shadow-[var(--shadow-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Recherche candidats
            </Link>
          )
        }
      />
      <div className="mt-6" role="region" aria-label="Conversation avec l'assistant">
        {isCandidate ? <CandidateChatBlock /> : <RecruiterChatBlock />}
      </div>
    </div>
  );
}
