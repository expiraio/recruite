import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { OutreachSequenceDetailBlock } from "@/components/dashboard/OutreachSequenceDetailBlock";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function OutreachSequenceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");
  const { id } = await params;

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard/outreach-sequences" label="Retour aux séquences d'outreach" />
      <PageHeader
        className="mt-4"
        title="Détail de la séquence"
        description="Configurez les étapes (emails et délais), liez une offre pour les placeholders, puis ajoutez des destinataires depuis les fiches candidats."
      />
      <OutreachSequenceDetailBlock sequenceId={id} className="mt-6" />
    </div>
  );
}
