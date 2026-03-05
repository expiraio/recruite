import { BackLink } from "@/components/dashboard/BackLink";
import { SkillsBarometerBlock } from "@/components/dashboard/SkillsBarometerBlock";

export default function SkillsBarometerPage() {
  return (
    <div>
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)]">
        Compétences les plus recherchées
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Classement des compétences demandées dans les offres d&apos;emploi publiées.
      </p>
      <SkillsBarometerBlock className="mt-6" />
    </div>
  );
}
