"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState, useRef, useEffect } from "react";
import { Users, Briefcase } from "lucide-react";
import { MessagesHeaderLink } from "@/components/dashboard/MessagesHeaderLink";
import { NotificationHeaderLink } from "@/components/dashboard/NotificationHeaderLink";
import { DashboardSidebarNav } from "@/components/dashboard/DashboardSidebarNav";
import { useContactModal } from "@/components/dashboard/ContactModal";
import { useDashboardScroll } from "@/contexts/DashboardScrollContext";
import { ScrollToTopButton } from "@/components/ui/ScrollToTopButton";

const headerLinkClass =
  "relative flex items-center gap-2 rounded-lg px-3 py-2  font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2";

export function ProfileDropdown({
  role,
  userEmail,
  onSignOut,
  className = "",
}: {
  role: string;
  userEmail: string | null;
  onSignOut: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { openContactModal } = useContactModal();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const initial = userEmail?.slice(0, 1).toUpperCase() ?? "?";
  const roleLabel = role === "admin" ? "Admin" : role === "recruiter" ? "Recruteur" : "Candidat";

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Menu compte"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]  font-semibold text-white">
          {initial}
        </span>
        <span className="hidden max-w-[140px] truncate text-left  font-medium text-[var(--foreground)] sm:block">
          {userEmail}
        </span>
        <svg className={`h-4 w-4 shrink-0 text-[var(--muted-foreground)] transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-[var(--shadow-lg)]">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <p className="truncate  font-medium text-[var(--foreground)]">{userEmail}</p>
            <p className="mt-0.5  text-[var(--muted-foreground)]">{roleLabel}</p>
          </div>
          <div className="py-1">
            <Link href="/dashboard" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
              <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z" /></svg>
              Tableau de bord
            </Link>
            {role === "candidate" && (
              <>
                <Link href="/dashboard/profile" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
                  <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  Mon profil
                </Link>
                <Link href="/dashboard/chat" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
                  <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                  Assistant
                </Link>
              </>
            )}
            {role === "recruiter" && (
              <>
                <Link href="/dashboard/search" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
                  <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Recherche
                </Link>
                <Link href="/dashboard/favorites" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
                  <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                  Favoris
                </Link>
                <button type="button" className="flex w-full items-center gap-2 px-4 py-2 text-left text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => { setOpen(false); openContactModal(); }}>
                  <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  Contact
                </button>
              </>
            )}
            {role === "admin" && (
              <Link href="/dashboard/admin" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
                <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Administration
              </Link>
            )}
            <Link href="/dashboard/settings" className="flex items-center gap-2 px-4 py-2  text-[var(--foreground)] hover:bg-[var(--secondary)]" onClick={() => setOpen(false)}>
              <svg className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Paramètres
            </Link>
          </div>
          <div className="border-t border-[var(--border)] py-1">
            <button
              type="button"
              onClick={() => { setOpen(false); onSignOut(); }}
              className="flex w-full items-center gap-2 px-4 py-2 text-left  font-medium text-[var(--destructive)] hover:bg-red-50 dark:hover:bg-red-950/20"
            >
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({
  role,
  userEmail,
  children,
}: {
  role: string;
  userEmail: string | null;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollContext = useDashboardScroll();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !scrollContext) return;
    const onScroll = () => scrollContext.setScrollY(el.scrollTop);
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [scrollContext]);

  const scrolled = (scrollContext?.scrollY ?? 0) > 24;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-[var(--primary-foreground)] focus:outline-none focus:ring-2 focus:ring-offset-2"
      >
        Aller au contenu principal
      </a>
      {/* Mobile sidebar overlay + panel */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 transition-opacity"
            aria-hidden
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            className="talenteo-sidebar-scroll absolute inset-y-0 left-0 w-[280px] flex flex-col gap-3 overflow-y-auto bg-[var(--feed-bg)] p-4 shadow-xl"
            style={{ transform: "translateX(0)" }}
          >
            <div className="flex items-center justify-between gap-2 px-2 py-1">
              <span className="text-sm font-semibold text-[var(--foreground)]">Menu</span>
              <button
                type="button"
                className="rounded-lg p-2.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] min-h-[44px] min-w-[44px] min-tap-target inline-flex items-center justify-center"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="talenteo-sidebar-card flex-shrink-0">
              <div className="talenteo-profile-banner" />
              <div className="px-3 pt-0">
                <div className="talenteo-profile-avatar">
                  {(userEmail ?? "?").slice(0, 2).toUpperCase()}
                </div>
              </div>
              <div className="px-3 pb-3 pt-0">
                <p className="text-sm font-semibold text-[var(--foreground)] truncate">{userEmail}</p>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {role === "admin" ? "Admin" : role === "recruiter" ? "Recruteur" : "Candidat"}
                </span>
              </div>
            </div>
            <div className="talenteo-sidebar-card flex-1 min-h-0 overflow-y-auto p-1">
              <DashboardSidebarNav role={role} onNavigate={() => setMobileMenuOpen(false)} variant="talenteo" />
            </div>
          </aside>
        </div>
      )}

      <div>
        <header
          className={`sticky top-0 left-0 right-0 z-10 flex h-14 min-h-[56px] items-center justify-between border-b border-[var(--border)] bg-[var(--white)] px-4 shadow-[var(--shadow-sm)] transition-[box-shadow,background-color] duration-200 sm:px-6 lg:hidden ${scrolled ? "header-scrolled" : ""}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2 truncate text-lg font-semibold text-[var(--foreground)]" onClick={() => setMobileMenuOpen(false)}>
              <span className="talenteo-logo-box shrink-0 text-lg">C</span>
              <span className="tracking-tight truncate"><span className="text-[var(--primary)]">CV</span>thèque</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {role === "recruiter" && (
              <Link href="/dashboard/search" className="rounded-full p-2 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] sm:flex" aria-label="Recherche">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </Link>
            )}
            <div className="hidden sm:flex sm:items-center sm:gap-1">
              <MessagesHeaderLink />
              <Link
                href={role === "recruiter" ? "/dashboard/connections" : "/dashboard/connection-requests"}
                className={headerLinkClass}
                aria-label="Réseau"
                title="Réseau"
              >
                <Users className="h-5 w-5 shrink-0" />
                <span className="hidden sm:inline">Réseau</span>
              </Link>
              <Link
                href={role === "recruiter" ? "/dashboard/offers" : "/dashboard/jobs"}
                className={headerLinkClass}
                aria-label="Offres"
                title="Offres"
              >
                <Briefcase className="h-5 w-5 shrink-0" />
                <span className="hidden sm:inline">Offres</span>
              </Link>
            </div>
            <NotificationHeaderLink />
            <ProfileDropdown role={role} userEmail={userEmail} onSignOut={() => signOut({ callbackUrl: "/" })} />
          </div>
        </header>

        <main id="main-content" className="flex min-h-[calc(100vh-56px)] w-full flex-col bg-[var(--content-bg)] pb-[var(--safe-bottom)]" tabIndex={-1}>
          <div ref={scrollRef} className="scroll-panel flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div className="feed-container flex min-h-0 flex-1 flex-col w-full px-4 py-5 sm:px-6 lg:px-8 pb-safe">
              {children}
            </div>
          </div>
        </main>
        <ScrollToTopButton scrollContainerRef={scrollRef} />
      </div>
    </>
  );
}
