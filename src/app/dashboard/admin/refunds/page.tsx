import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminRefundForm } from "./AdminRefundForm";

export default async function AdminRefundsPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/admin" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
          ← Administration
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--foreground)]">Remboursements</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Remboursement manuel d’un paiement Stripe. Saisissez l’ID de la charge (ch_xxx), visible dans le Dashboard Stripe.
        </p>
      </div>
      <AdminRefundForm />
    </div>
  );
}
