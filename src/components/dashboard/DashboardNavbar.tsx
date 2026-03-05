"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { MessagesHeaderLink } from "@/components/dashboard/MessagesHeaderLink";
import { NotificationHeaderLink } from "@/components/dashboard/NotificationHeaderLink";
import { ProfileDropdown } from "@/components/dashboard/DashboardShell";
import { useDashboardScroll } from "@/contexts/DashboardScrollContext";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Tableau de bord",
  "/dashboard/profile": "Mon profil",
  "/dashboard/settings": "Paramètres",
  "/dashboard/search": "Recherche candidats",
  "/dashboard/favorites": "Favoris",
  "/dashboard/plans": "Plans",
  "/dashboard/invoices": "Mes reçus",
  "/dashboard/chat": "Assistant",
  "/dashboard/analytics": "Statistiques",
  "/dashboard/admin": "Administration",
  "/dashboard/admin/users": "Utilisateurs",
  "/dashboard/admin/subscriptions": "Abonnements",
  "/dashboard/admin/invoices": "Factures",
  "/dashboard/admin/enterprise-contacts": "Demandes contact",
  "/dashboard/admin/activity": "Journaux d'activité",
  "/dashboard/admin/refunds": "Remboursements",
  "/dashboard/admin/deals": "Deals membres",
  "/dashboard/admin/deals/new": "Nouveau deal",
  "/dashboard/candidates": "Candidats",
  "/dashboard/deals": "Deals membres",
  "/dashboard/deals/propose": "Proposer un deal",
  "/dashboard/connections": "Réseau",
  "/dashboard/connection-requests": "Demandes de connexion",
  "/dashboard/offers": "Mes offres",
  "/dashboard/offers/new": "Nouvelle offre",
  "/dashboard/applications": "Candidatures",
  "/dashboard/company": "Fiche entreprise",
  "/dashboard/jobs": "Offres d'emploi",
  "/dashboard/freelance": "Freelance & missions",
  "/dashboard/saved-offers": "Offres enregistrées",
  "/dashboard/jobs/applications": "Mes candidatures",
  "/dashboard/companies": "Entreprises",
  "/dashboard/skills-barometer": "Baromètre compétences",
  "/dashboard/tools": "Outils",
  "/dashboard/tools/salary": "Calculateur salaire",
  "/dashboard/cv": "Mon CV",
  "/dashboard/inbox": "Notifications",
  "/dashboard/messages": "Messages",
  "/dashboard/agency": "Offres ouvertes",
  "/dashboard/agency/offers": "Offres ouvertes",
};

const BREADCRUMB_PARENT: Record<string, { href: string; label: string }> = {
  "/dashboard/profile": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/settings": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/search": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/favorites": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/plans": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/invoices": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/chat": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/analytics": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/connections": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/connection-requests": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/offers": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/offers/new": { href: "/dashboard/offers", label: "Mes offres" },
  "/dashboard/applications": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/company": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/jobs": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/freelance": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/saved-offers": { href: "/dashboard/jobs", label: "Offres d'emploi" },
  "/dashboard/jobs/applications": { href: "/dashboard/jobs", label: "Offres d'emploi" },
  "/dashboard/companies": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/skills-barometer": { href: "/dashboard/jobs", label: "Offres d'emploi" },
  "/dashboard/cv": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/inbox": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/messages": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/deals": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/deals/propose": { href: "/dashboard/deals", label: "Deals membres" },
  "/dashboard/tools": { href: "/dashboard", label: "Tableau de bord" },
  "/dashboard/tools/salary": { href: "/dashboard/tools", label: "Outils" },
  "/dashboard/tools/work-time": { href: "/dashboard/tools", label: "Outils" },
  "/dashboard/tools/tjm": { href: "/dashboard/tools", label: "Outils" },
  "/dashboard/tools/interview": { href: "/dashboard/tools", label: "Outils" },
  "/dashboard/tools/cover-letter": { href: "/dashboard/tools", label: "Outils" },
  "/dashboard/tools/soft-skills": { href: "/dashboard/tools", label: "Outils" },
};

function getBreadcrumbParent(pathname: string): { href: string; label: string } | null {
  if (pathname === "/dashboard") return null;
  const exact = BREADCRUMB_PARENT[pathname];
  if (exact) return exact;
  if (pathname.startsWith("/dashboard/jobs/") && pathname !== "/dashboard/jobs" && pathname !== "/dashboard/jobs/applications")
    return { href: "/dashboard/jobs", label: "Offres d'emploi" };
  if (pathname.startsWith("/dashboard/offers/")) return { href: "/dashboard/offers", label: "Mes offres" };
  if (pathname.startsWith("/dashboard/agency/offers/") && pathname !== "/dashboard/agency") return { href: "/dashboard/agency", label: "Offres ouvertes" };
  if (pathname.startsWith("/dashboard/admin/")) return { href: "/dashboard/admin", label: "Administration" };
  return { href: "/dashboard", label: "Tableau de bord" };
}

function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/dashboard/candidates/")) return "Profil candidat";
  if (pathname.startsWith("/dashboard/deals/") && pathname !== "/dashboard/deals") return "Offre partenaire";
  if (pathname.startsWith("/dashboard/offers/")) return "Offre d'emploi";
  if (pathname.startsWith("/dashboard/agency/")) return "Offre";
  if (pathname.startsWith("/dashboard/jobs/")) return "Offre d'emploi";
  if (pathname.startsWith("/dashboard/companies/")) return "Entreprise";
  if (pathname.startsWith("/dashboard/agency/offers/")) return "Soumettre un candidat";
  if (pathname.startsWith("/dashboard/admin/")) return "Admin";
  return "Tableau de bord";
}

export function DashboardNavbar({
  role,
  userEmail,
}: {
  role: string;
  userEmail: string | null;
}) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname ?? "/dashboard");
  const breadcrumbParent = pathname ? getBreadcrumbParent(pathname) : null;
  const scrollContext = useDashboardScroll();
  const scrolled = (scrollContext?.scrollY ?? 0) > 24;

  return (
    <header className={`talenteo-navbar sticky top-0 left-0 right-0 z-10 hidden shrink-0 lg:block w-full transition-[box-shadow,background-color] duration-200 ${scrolled ? "header-scrolled" : ""}`}>
      <div className="flex h-full min-h-[var(--talenteo-header-h)] w-full items-center">
        {/* Logo — fixed width column aligned with sidebar */}
        <div className="hidden lg:flex lg:w-[var(--talenteo-sidebar-w)] lg:min-w-[var(--talenteo-sidebar-w)] lg:shrink-0 lg:items-center lg:pl-4">
          <Link href="/dashboard" className="flex items-center gap-2" aria-label="Accueil CVthèque">
            <span className="talenteo-logo-box shrink-0">C</span>
            <span className="text-lg font-bold tracking-tight text-[var(--foreground)]">
              <span className="text-[var(--primary)]">CV</span>thèque
            </span>
          </Link>
        </div>
        {/* Menu — aligned with main content (feed-container padding) */}
        <div className="flex min-w-0 flex-1 items-center gap-3 feed-container h-full px-4 py-3 sm:px-6 lg:px-8">
          {pathname && breadcrumbParent ? (
            <div className="talenteo-nav-context hidden lg:block">
              <nav className="talenteo-nav-breadcrumb" aria-label="Fil d'Ariane">
                <Link href={breadcrumbParent.href} className="hover:text-[var(--primary)] hover:underline">
                  {breadcrumbParent.label}
                </Link>
                <span aria-hidden> › </span>
              </nav>
              <div className="talenteo-nav-page-title truncate max-w-[200px]">{pageTitle}</div>
            </div>
          ) : null}
          <div className="flex flex-1 items-center justify-end gap-0">
          <Link
            href={role === "agency" ? "/dashboard/agency" : role === "recruiter" ? "/dashboard" : "/dashboard"}
            className={`talenteo-nav-tab ${pathname === "/dashboard" || (role === "agency" && pathname === "/dashboard/agency") ? "active" : ""}`}
          >
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" /></svg>
            Accueil
          </Link>
          <Link
            href={role === "recruiter" ? "/dashboard/connections" : role === "agency" ? "/dashboard/agency" : "/dashboard/connection-requests"}
            className={`talenteo-nav-tab hidden sm:flex ${pathname?.startsWith("/dashboard/connection") || (role === "agency" && pathname === "/dashboard/agency") ? "active" : ""}`}
          >
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" /></svg>
            Réseau
          </Link>
          <Link
            href={role === "recruiter" ? "/dashboard/offers" : role === "agency" ? "/dashboard/agency" : "/dashboard/jobs"}
            className={`talenteo-nav-tab hidden sm:flex ${(pathname === "/dashboard/offers" || pathname === "/dashboard/jobs" || pathname === "/dashboard/agency" || pathname?.startsWith("/dashboard/offers") || pathname?.startsWith("/dashboard/jobs") || pathname?.startsWith("/dashboard/agency")) ? "active" : ""}`}
          >
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24"><path d="M20 6h-2.18c.07-.44.18-.86.18-1a3 3 0 0 0-6 0c0 .14.11.56.18 1H10c-1.1 0-2 .9-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm-7-1a1 1 0 1 1 2 0c0 .14-.11.56-.18 1h-1.64C13.11 5.56 13 5.14 13 5zm7 15H10V8h2.34c-.23.58-.34 1-.34 1h4c0-.02-.11-.42-.34-1H20v12z" /></svg>
            Offres
          </Link>
          <MessagesHeaderLink showLabelAlways variant="talenteo" />
          <NotificationHeaderLink showLabelAlways variant="talenteo" />
          <ProfileDropdown role={role} userEmail={userEmail} onSignOut={() => signOut({ callbackUrl: "/" })} />
        </div>
        </div>
      </div>
    </header>
  );
}
