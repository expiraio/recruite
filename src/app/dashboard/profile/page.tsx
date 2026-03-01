import { ProfileCandidateBlock } from "@/components/dashboard/ProfileCandidateBlock";

export default function ProfilePage() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
      <header className="mb-6 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Mon profil
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Complétez votre profil et déposez votre CV pour apparaître dans les recherches et générer votre CV.
        </p>
      </header>
      <ProfileCandidateBlock className="min-h-0 flex-1" />
    </div>
  );
}
