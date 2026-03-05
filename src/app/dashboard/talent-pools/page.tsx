import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { TalentPoolsBlock } from "@/components/dashboard/TalentPoolsBlock";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { HelpCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default async function TalentPoolsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        title="Viviers"
        description="Regroupez des candidats par compétence, localisation ou projet pour les retrouver rapidement et les inclure dans vos séquences d'outreach."
      />

      <Card className="mt-6 rounded-xl border-[var(--primary)]/20 bg-[var(--primary)]/5">
        <CardContent className="flex gap-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10">
            <HelpCircle className="h-5 w-5 text-[var(--primary)]" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="font-medium text-[var(--foreground)]">Comment ça marche ?</p>
            <ul className="list-inside list-disc space-y-0.5 text-[var(--muted-foreground)]">
              <li>Créez un vivier (ex. « Développeurs React », « Candidats Paris »).</li>
              <li>Sur la fiche d&apos;un candidat, cliquez sur <strong>Viviers</strong> puis « Ajouter à un vivier ».</li>
              <li>Revenez ici pour voir les membres, ouvrir un profil ou retirer un candidat.</li>
              <li>Vous pouvez aussi ajouter des candidats d&apos;un vivier à une <Link href="/dashboard/outreach-sequences" className="text-[var(--primary)] underline">séquence d&apos;outreach</Link>.</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <TalentPoolsBlock className="mt-6" />
    </div>
  );
}
