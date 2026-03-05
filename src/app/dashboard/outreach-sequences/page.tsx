import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { OutreachSequencesBlock } from "@/components/dashboard/OutreachSequencesBlock";
import { HelpCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function OutreachSequencesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Séquences d'outreach"
        description="Envoyez des emails personnalisés en plusieurs étapes (prise de contact, relance J+3, J+7…). Les candidats reçoivent les messages automatiquement selon le délai configuré."
      />

      <Card className="mt-6 rounded-xl border-[var(--primary)]/20 bg-[var(--primary)]/5">
        <CardContent className="flex gap-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10">
            <HelpCircle className="h-5 w-5 text-[var(--primary)]" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="font-medium text-[var(--foreground)]">Comment ça marche ?</p>
            <ul className="list-inside list-disc space-y-0.5 text-[var(--muted-foreground)]">
              <li>Créez une séquence et donnez-lui un nom (ex. « Relance postes tech »).</li>
              <li>Ouvrez la séquence pour ajouter des <strong>étapes</strong> : chaque étape = un email (objet + corps) avec un délai en jours (ex. J+0, J+3, J+7).</li>
              <li>Utilisez les placeholders <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;firstName&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;lastName&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;jobTitle&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;companyName&#125;&#125;</code> dans vos messages.</li>
              <li>Sur la fiche d&apos;un candidat, cliquez sur <strong>Séquences</strong> → « Ajouter à une séquence » pour l&apos;inclure. Un cron envoie les emails aux destinataires selon les délais.</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <OutreachSequencesBlock className="mt-6" />
    </div>
  );
}
