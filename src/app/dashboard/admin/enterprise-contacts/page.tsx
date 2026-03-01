import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminContactLeadsClient } from "./AdminContactLeadsClient";

export default async function AdminEnterpriseContactsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Demandes de contact
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Messages envoyés depuis la page Contact (Enterprise, support, autre).
      </p>
      <div className="mt-6">
        <AdminContactLeadsClient />
      </div>
    </div>
  );
}
