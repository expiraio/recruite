"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  User,
  MessageSquare,
  Briefcase,
  FileText,
  Building2,
  Bell,
  BarChart3,
  Search,
  Heart,
  Users,
  CreditCard,
  Settings,
  ChevronDown,
  ChevronRight,
  Bookmark,
  BotMessageSquare,
  TrendingUp,
  Shield,
  Calculator,
  Tag,
  Mail,
  DollarSign,
  Target,
  LayoutTemplate,
  HelpCircleIcon,
  Receipt,
} from "lucide-react";
import { useContactModal } from "@/components/dashboard/ContactModal";

const baseClass =
  "flex items-center gap-3 rounded-lg px-3 py-2.5  font-medium text-[var(--sidebar-foreground)] transition-colors duration-150 hover:bg-[var(--sidebar-bg-hover)] hover:text-white";
const activeClass = "bg-[var(--sidebar-bg-hover)] text-white";

function NavLink({
  href,
  icon: Icon,
  label,
  className = "",
  onNavigate,
  variant,
  subItem,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  className?: string;
  onNavigate?: () => void;
  variant?: "talenteo";
  subItem?: boolean;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/dashboard" && pathname?.startsWith(href));
  const isTalenteo = variant === "talenteo";
  const base = isTalenteo ? (subItem ? "talenteo-li-sub-item" : "talenteo-li-nav-item") : baseClass;
  const active = isTalenteo ? "active" : activeClass;
  return (
    <Link
      href={href}
      className={`${base} ${isActive ? active : ""} ${className}`.trim()}
      onClick={onNavigate}
    >
      <Icon className={subItem ? "h-[15px] w-[15px] shrink-0" : "h-5 w-5 shrink-0"} />
      {label}
    </Link>
  );
}

function AccordionGroup({
  title,
  icon: Icon,
  defaultOpen = true,
  children,
  variant,
}: {
  title: string;
  icon: React.ElementType;
  defaultOpen?: boolean;
  children: React.ReactNode;
  variant?: "talenteo";
}) {
  const [open, setOpen] = useState(defaultOpen);
  const isTalenteo = variant === "talenteo";
  if (isTalenteo) {
    return (
      <div className="space-y-0">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`talenteo-li-group-trigger ${open ? "open" : ""}`}
        >
          <Icon />
          <span>{title}</span>
          <ChevronDown className="talenteo-li-chevron" />
        </button>
        <div className="talenteo-li-sub" style={{ maxHeight: open ? "500px" : "0" }}>
          <div className="talenteo-li-sub-inner">{children}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${baseClass} w-full justify-between`}
      >
        <span className="flex items-center gap-3">
          <Icon className="h-5 w-5 shrink-0" />
          {title}
        </span>
        {open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
      </button>
      {open && <div className="ml-4 mt-0.5 space-y-0.5 border-l border-white/10 pl-2">{children}</div>}
    </div>
  );
}

function ContactNavButton({ onNavigate, variant }: { onNavigate?: () => void; variant?: "talenteo" }) {
  const { openContactModal } = useContactModal();
  const isTalenteo = variant === "talenteo";
  const className = isTalenteo ? "talenteo-li-nav-item" : `${baseClass} w-full justify-start`;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        openContactModal();
        onNavigate?.();
      }}
    >
      <Mail className="h-5 w-5 shrink-0" />
      Contact
    </button>
  );
}

function InboxLink({
  className,
  onNavigate,
  variant,
  subItem,
}: {
  className?: string;
  onNavigate?: () => void;
  variant?: "talenteo";
  subItem?: boolean;
}) {
  const pathname = usePathname();
  const isActive = pathname === "/dashboard/inbox";
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    fetch("/api/notifications?limit=1")
      .then((r) => r.json())
      .then((data) => setUnreadCount(data.unreadCount ?? 0))
      .catch(() => {});
  }, []);
  const isTalenteo = variant === "talenteo";
  const base = isTalenteo ? (subItem ? "talenteo-li-sub-item" : "talenteo-li-nav-item") : baseClass;
  const active = isTalenteo ? "active" : activeClass;
  return (
    <Link
      href="/dashboard/inbox"
      className={`${base} ${isActive ? active : ""} ${className}`.trim()}
      onClick={onNavigate}
    >
      <Bell className="h-5 w-5 shrink-0" />
      Notifications
      {unreadCount > 0 && (
        <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}

export function DashboardSidebarNav({
  role,
  onNavigate,
  variant,
}: {
  role: string;
  onNavigate?: () => void;
  variant?: "talenteo";
}) {
  const v = variant;
  const simpleNav = process.env.NEXT_PUBLIC_SIMPLE_NAV === "true";

  if (role === "admin") {
    return (
      <nav className="flex flex-1 flex-col space-y-0.5 p-2">
        <NavLink href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin" icon={Shield} label="Administration" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/users" icon={Users} label="Utilisateurs" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/subscriptions" icon={CreditCard} label="Abonnements" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/invoices" icon={FileText} label="Factures" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/enterprise-contacts" icon={MessageSquare} label="Demandes contact" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/refunds" icon={CreditCard} label="Remboursements" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/admin/activity" icon={LayoutDashboard} label="Activité" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
      </nav>
    );
  }

  if (role === "agency") {
    return (
      <nav className="flex flex-1 flex-col space-y-0 p-2">
        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/dashboard/agency" icon={LayoutDashboard} label="Accueil" onNavigate={onNavigate} variant={v} />
        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/aide" icon={HelpCircleIcon} label="Aide" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
      </nav>
    );
  }

  if (role === "recruiter") {
    if (simpleNav) {
      return (
        <nav className="flex flex-1 flex-col space-y-0 p-2">
          {v === "talenteo" && <div className="talenteo-li-divider" />}
          <NavLink href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/search" icon={Search} label="Recherche" onNavigate={onNavigate} variant={v} />
          <NavLink href="/freelances" icon={Users} label="Annuaire freelances" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/offers" icon={Briefcase} label="Mes offres" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/applications" icon={FileText} label="Candidatures" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/devis" icon={Receipt} label="Devis" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/deals" icon={Tag} label="Deals membres" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/company" icon={Building2} label="Fiche entreprise" onNavigate={onNavigate} variant={v} />
          {v === "talenteo" && <div className="talenteo-li-divider" />}
          <NavLink href="/aide" icon={HelpCircleIcon} label="Aide" onNavigate={onNavigate} variant={v} />
          <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
        </nav>
      );
    }
    return (
      <nav className="flex flex-1 flex-col space-y-0 p-2">
        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" onNavigate={onNavigate} variant={v} />

        <AccordionGroup title="Recherche & réseau" icon={Search} defaultOpen={true} variant={v}>
          <NavLink href="/dashboard/search" icon={Search} label="Recherche" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/freelances" icon={Users} label="Annuaire freelances" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/favorites" icon={Heart} label="Favoris" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/talent-pools" icon={Users} label="Viviers" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/outreach-sequences" icon={Mail} label="Séquences d'outreach" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/connections" icon={Users} label="Réseau" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/messages" icon={MessageSquare} label="Messages" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/chat" icon={BotMessageSquare} label="Assistant IA" onNavigate={onNavigate} variant={v} subItem />
        </AccordionGroup>

        <AccordionGroup title="Offres & candidatures" icon={Briefcase} defaultOpen={true} variant={v}>
          <NavLink href="/dashboard/offers" icon={Briefcase} label="Mes offres" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/applications" icon={FileText} label="Candidatures reçues" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/bounties" icon={DollarSign} label="Bounties" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/devis" icon={Receipt} label="Devis" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/deals" icon={Tag} label="Deals membres" onNavigate={onNavigate} variant={v} subItem />
        </AccordionGroup>

        <NavLink href="/dashboard/talent-broker" icon={Target} label="Talent Broker" onNavigate={onNavigate} variant={v} />

        <AccordionGroup title="Activité" icon={BarChart3} defaultOpen={false} variant={v}>
          <InboxLink onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/invoices" icon={FileText} label="Reçus & factures" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/analytics" icon={BarChart3} label="Statistiques" onNavigate={onNavigate} variant={v} subItem />
        </AccordionGroup>

        <AccordionGroup title="Compte" icon={Building2} defaultOpen={false} variant={v}>
          <NavLink href="/dashboard/company" icon={Building2} label="Fiche entreprise" onNavigate={onNavigate} variant={v} subItem />
          <NavLink href="/dashboard/plans" icon={CreditCard} label="Plans" onNavigate={onNavigate} variant={v} subItem />
          <ContactNavButton onNavigate={onNavigate} variant={v} />
        </AccordionGroup>

        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/aide" icon={HelpCircleIcon} label="Aide & Ressources" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
      </nav>
    );
  }

  // Candidat
  if (simpleNav) {
    return (
      <nav className="flex flex-1 flex-col space-y-0 p-2">
        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/profile" icon={User} label="Mon profil" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/cv" icon={FileText} label="Mon CV" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/cvs" icon={LayoutTemplate} label="Mes CV" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/jobs" icon={Briefcase} label="Offres d'emploi" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/freelance" icon={DollarSign} label="Freelance & missions" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/jobs/applications" icon={FileText} label="Mes candidatures" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/tools" icon={Calculator} label="Outils" onNavigate={onNavigate} variant={v} />
        {v === "talenteo" && <div className="talenteo-li-divider" />}
        <NavLink href="/aide" icon={HelpCircleIcon} label="Aide" onNavigate={onNavigate} variant={v} />
        <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
      </nav>
    );
  }
  return (
    <nav className="flex flex-1 flex-col space-y-0 p-2">
      {v === "talenteo" && <div className="talenteo-li-divider" />}
      <NavLink href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/profile" icon={User} label="Mon profil" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/cv" icon={FileText} label="Mon CV" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/cvs" icon={LayoutTemplate} label="Mes CV" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/chat" icon={BotMessageSquare} label="Assistant IA" onNavigate={onNavigate} variant={v} />

      <AccordionGroup title="Emploi" icon={Briefcase} defaultOpen={true} variant={v}>
        <NavLink href="/dashboard/jobs" icon={Briefcase} label="Offres d'emploi" onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/freelance" icon={DollarSign} label="Freelance & missions" onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/saved-offers" icon={Bookmark} label="Offres enregistrées" onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/jobs/applications" icon={FileText} label="Mes candidatures" onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/skills-barometer" icon={TrendingUp} label="Baromètre compétences" onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/companies" icon={Building2} label="Annuaire entreprises" onNavigate={onNavigate} variant={v} subItem />
      </AccordionGroup>

      <NavLink href="/dashboard/talent-broker" icon={Target} label="Talent Broker" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/deals" icon={Tag} label="Deals membres" onNavigate={onNavigate} variant={v} />

      <AccordionGroup title="Activité" icon={Bell} defaultOpen={false} variant={v}>
        <InboxLink onNavigate={onNavigate} variant={v} subItem />
        <NavLink href="/dashboard/analytics" icon={BarChart3} label="Statistiques" onNavigate={onNavigate} variant={v} subItem />
      </AccordionGroup>

      <NavLink href="/dashboard/tools" icon={Calculator} label="Outils" onNavigate={onNavigate} variant={v} />

      {v === "talenteo" && <div className="talenteo-li-divider" />}
      <NavLink href="/aide" icon={HelpCircleIcon} label="Aide & Ressources" onNavigate={onNavigate} variant={v} />
      <NavLink href="/dashboard/settings" icon={Settings} label="Paramètres" onNavigate={onNavigate} variant={v} />
    </nav>
  );
}
