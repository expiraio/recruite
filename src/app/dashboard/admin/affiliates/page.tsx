import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { AdminAffiliatesClient } from "./AdminAffiliatesClient";

export default async function AdminAffiliatesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/admin" label="Admin" />
      <PageHeader
        title="Affiliés"
        description="Gérer les partenaires affiliés : codes, liens d'inscription (candidat et recruteur) et nombre d'inscriptions."
      />
      <AdminAffiliatesClient />
    </div>
  );
}
