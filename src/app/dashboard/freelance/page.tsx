import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { FreelanceHubClient } from "./FreelanceHubClient";

export const metadata = {
  title: "Freelance & missions | Tableau de bord",
  description: "Gérez votre profil freelance, consultez les missions et offres télétravail, simulez votre TJM.",
};

export default async function FreelancePage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4 mb-6 shrink-0"
        title="Freelance & missions"
        description="Consultez et complétez votre profil freelance, accédez aux offres missions et télétravail, et utilisez les outils TJM & portage."
      />
      <FreelanceHubClient />
    </div>
  );
}
