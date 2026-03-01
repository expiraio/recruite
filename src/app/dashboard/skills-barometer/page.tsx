import Link from "next/link";
import { SkillsBarometerBlock } from "@/components/dashboard/SkillsBarometerBlock";

export default function SkillsBarometerPage() {
  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Baromètre compétences</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Compétences les plus recherchées
      </h1>
      <p className="mt-1 text-muted-foreground">
        Classement des compétences demandées dans les offres d&apos;emploi publiées.
      </p>
      <SkillsBarometerBlock className="mt-6" />
    </div>
  );
}
