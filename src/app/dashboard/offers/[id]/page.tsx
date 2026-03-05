import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { getOfferForEdit } from "@/app/dashboard/offers/[id]/actions";
import { EditJobOfferForm } from "@/components/dashboard/EditJobOfferForm";
import { LazyOfferApplicationsBlock } from "@/components/dashboard/LazyOfferApplicationsBlock";
import { OfferEditTabs } from "@/components/dashboard/OfferEditTabs";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

type OfferForForm = React.ComponentProps<typeof EditJobOfferForm>["offer"];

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
      <BackLink href="/dashboard/offers" label="Retour aux offres" />
      <PageHeader
        className="mt-4"
        title="Modifier l'offre"
        description={offer.title}
      />
      <OfferEditTabs
        formContent={<EditJobOfferForm offer={offer as unknown as OfferForForm} pendingApprovalStepId={pendingApprovalStepId} className="mt-0" />}
        applicationsContent={<LazyOfferApplicationsBlock jobOfferId={id} offerTitle={offer.title} screeningQuestions={offer.screeningQuestions as Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> | null} pipelineStages={(offer as { pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null }).pipelineStages ?? null} anonymousUntilStage={(offer as { anonymousUntilStage?: string | null }).anonymousUntilStage ?? null} schedulingLinkUrl={(offer as { schedulingLinkUrl?: string | null }).schedulingLinkUrl ?? null} className="mt-0" />}
        applicationCount={applicationCount}
      />
    </div>
  );
}
