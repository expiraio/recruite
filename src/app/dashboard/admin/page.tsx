import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AdminDashboardPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <p className="text-sm text-[var(--gray-500)]">
        Gestion des utilisateurs, abonnements, demandes Enterprise et modération.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li>
          <Link
            href="/dashboard/admin/users"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Utilisateurs</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Recherche et modération des comptes (désactiver / réactiver).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/activity"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Journaux d’activité</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Consultation des logs (à venir).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/subscriptions"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Abonnements</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Plans recruteurs (Starter, Pro, Enterprise) et statuts Stripe.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/invoices"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Factures</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Factures plateforme (bounties, paiements scouts, crédits).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/enterprise-contacts"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Demandes de contact</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Messages Enterprise et support depuis la page Contact.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/refunds"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Remboursements</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Remboursement manuel d’un paiement Stripe (charge ID).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/locations"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Villes & pays</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Données de référence : pays et villes pour les offres et profils.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/deals"
            className="card-linkedin block p-5 transition-shadow duration-150"
          >
            <span className="font-semibold text-[var(--foreground)]">Deals membres</span>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Créer et gérer les offres partenaires (formations, outils, coaching).</p>
          </Link>
        </li>
      </ul>
    </div>
  );
}
