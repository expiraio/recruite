import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getOfferForEdit } from "@/app/dashboard/offers/[id]/actions";
import { EditJobOfferForm } from "@/components/dashboard/EditJobOfferForm";
import { OfferApplicationsBlock } from "@/components/dashboard/OfferApplicationsBlock";
import { OfferEditTabs } from "@/components/dashboard/OfferEditTabs";
import { ChevronLeft } from "lucide-react";

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  const { id } = await params;
  const { offer, pendingApprovalStepId } = await getOfferForEdit(id);
  if (!offer) notFound();

  const applicationCount = offer._count?.applications ?? 0;

  return (
    <div className="animate-fade-in max-w-6xl">
      <Link
        href="/dashboard/offers"
        className="mb-4 inline-flex items-center gap-1 rounded-lg text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour aux offres
      </Link>
      <nav className="mb-2 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" aria-label="Fil d'Ariane">
        <Link href="/dashboard/offers" className="hover:text-[var(--foreground)]">
          Offres
        </Link>
        <span aria-hidden>/</span>
        <span className="text-[var(--foreground)] truncate" title={offer.title}>{offer.title}</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
        Modifier l&apos;offre
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">{offer.title}</p>
      <OfferEditTabs
        formContent={<EditJobOfferForm offer={offer} pendingApprovalStepId={pendingApprovalStepId} className="mt-0" />}
        applicationsContent={<OfferApplicationsBlock jobOfferId={id} offerTitle={offer.title} screeningQuestions={offer.screeningQuestions as Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> | null} pipelineStages={(offer as { pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null }).pipelineStages ?? null} anonymousUntilStage={(offer as { anonymousUntilStage?: string | null }).anonymousUntilStage ?? null} schedulingLinkUrl={(offer as { schedulingLinkUrl?: string | null }).schedulingLinkUrl ?? null} className="mt-0" />}
        applicationCount={applicationCount}
      />
    </div>
  );
}
