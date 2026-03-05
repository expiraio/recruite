import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function AdminDashboardPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "admin") redirect("/dashboard");

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Administration"
        description="Gestion des utilisateurs, abonnements, demandes Enterprise et modération."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li>
          <Link
            href="/dashboard/admin/users"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Utilisateurs</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Recherche et modération des comptes (désactiver / réactiver).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/activity"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Journaux d’activité</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Consultation des logs (à venir).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/subscriptions"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Abonnements</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Plans recruteurs (Starter, Pro, Enterprise) et statuts Stripe.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/invoices"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Factures</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Factures plateforme (bounties, paiements scouts, crédits).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/enterprise-contacts"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Demandes de contact</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Messages Enterprise et support depuis la page Contact.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/refunds"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Remboursements</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Remboursement manuel d’un paiement Stripe (charge ID).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/locations"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Villes & pays</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Données de référence : pays et villes pour les offres et profils.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/affiliates"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Affiliés</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Partenaires affiliés : codes, liens d&apos;inscription et suivi des inscriptions.</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/deals"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Deals membres</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Créer et gérer les offres partenaires (formations, outils, coaching).</p>
          </Link>
        </li>
        <li>
          <Link
            href="/dashboard/admin/email-campaigns"
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] block p-5 transition-shadow duration-150 hover:shadow-[var(--shadow)]"
          >
            <span className="font-semibold text-[var(--foreground)]">Campagnes email</span>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Envoyer un email à tous les candidats, recruteurs ou l&apos;ensemble des utilisateurs.</p>
          </Link>
        </li>
      </ul>
    </div>
  );
}
