import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CandidateChatBlock } from "@/components/dashboard/CandidateChatBlock";
import { RecruiterChatBlock } from "@/components/dashboard/RecruiterChatBlock";

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = (session.user as { role?: string }).role ?? "candidate";

  const isCandidate = role === "candidate";
  const isRecruiter = role === "recruiter";

  if (!isCandidate && !isRecruiter) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">Assistant</h1>
        <p className="mt-2 text-muted-foreground">L’assistant conversationnel est disponible pour les candidats et les recruteurs.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            Assistant
          </h1>
          <p className="mt-1 text-[var(--muted-foreground)]">
            {isCandidate
              ? "Conseils pour votre profil, CV et recherche d'emploi. Réponses personnalisées selon votre profil."
              : "Recherchez des candidats en langage naturel ou posez vos questions sur la plateforme."}
          </p>
        </div>
        {isCandidate && (
          <Link
            href="/dashboard/profile"
            className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--muted)]"
          >
            Mon profil
          </Link>
        )}
        {isRecruiter && (
          <Link
            href="/dashboard/search"
            className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--muted)]"
          >
            Recherche candidats
          </Link>
        )}
      </div>
      <div className="mt-6">
        {isCandidate ? <CandidateChatBlock /> : <RecruiterChatBlock />}
      </div>
    </div>
  );
}
