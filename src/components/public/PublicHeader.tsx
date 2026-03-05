"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Menu, X, LayoutDashboard } from "lucide-react";

const NAV_LINKS = [
  { href: "/offres", label: "Offres" },
  { href: "/missions", label: "Missions" },
  { href: "/freelances", label: "Freelances" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/fonctionnalites", label: "Fonctionnalités" },
  { href: "/aide", label: "Aide" },
  { href: "/partenaires", label: "Partenaires" },
  { href: "/a-propos", label: "À propos" },
];

export function PublicHeader() {
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isAuthenticated = status === "authenticated" && !!session?.user;

  useEffect(() => {
    const onScroll = () => setScrolled(typeof window !== "undefined" ? window.scrollY > 24 : false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`public-header sticky top-0 left-0 right-0 z-20 flex h-[var(--public-header-h)] min-h-[56px] items-center border-b border-[var(--border)] bg-[var(--white)] shadow-[var(--exsit-card-shadow)] pt-[var(--safe-top)] transition-[box-shadow,background-color] duration-200 ${scrolled ? "header-scrolled" : ""}`}
    >
      <div className="layout-container flex h-full w-full max-w-[var(--layout-max)] items-center justify-between gap-4 mx-auto">
        {/* Logo — fixed left alignment, same row as nav */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-[var(--foreground)] transition-opacity hover:opacity-90 min-h-[44px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          onClick={() => setMobileOpen(false)}
          aria-label="CVthèque Accueil"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-lg font-bold text-white shadow-sm">
            CV
          </span>
          <span className="text-xl font-bold tracking-tight">
            <span className="text-[var(--primary)]">CV</span>thèque
          </span>
          <span className="hidden rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--primary)] sm:inline">
            Tous secteurs
          </span>
        </Link>

        {/* Desktop nav — aligned same row, fixed position from right */}
        <nav
          className="hidden items-center gap-0.5 sm:flex sm:gap-1"
          aria-label="Navigation principale"
        >
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              {label}
            </Link>
          ))}
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md min-h-[44px] inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Mon espace
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-[var(--gray-700)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                Connexion
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md min-h-[44px] inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </nav>

        {/* Mobile: hamburger + CTA */}
        <div className="flex shrink-0 items-center gap-2 sm:hidden">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              aria-label="Mon espace"
            >
              <LayoutDashboard className="h-5 w-5" aria-hidden />
            </Link>
          ) : (
            <Link
              href="/register"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              S&apos;inscrire
            </Link>
          )}
            <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-3 text-[var(--gray-700)] hover:bg-[var(--gray-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu overlay */}
      <div
        id="mobile-menu"
        className={`sm:hidden overflow-hidden transition-[height] duration-200 ease-out ${
          mobileOpen ? "h-[min(70vh,400px)]" : "h-0"
        }`}
        aria-hidden={!mobileOpen}
      >
        <nav
          className="border-t border-[var(--border)] bg-[var(--white)] py-4"
          aria-label="Menu mobile"
        >
          <ul className="flex flex-col gap-0">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="block px-6 py-3 text-base font-medium text-[var(--foreground)] hover:bg-[var(--gray-100)] min-h-[44px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-inset"
                  onClick={() => setMobileOpen(false)}
                >
                  {label}
                </Link>
              </li>
            ))}
            <li className="mt-2 border-t border-[var(--border)] pt-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="flex min-h-[44px] items-center gap-2 px-6 py-3.5 text-base font-medium text-[var(--foreground)] hover:bg-[var(--gray-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-inset"
                  onClick={() => setMobileOpen(false)}
                >
                  <LayoutDashboard className="h-5 w-5 shrink-0" aria-hidden />
                  Mon espace
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="flex min-h-[44px] items-center px-6 py-3.5 text-base font-medium text-[var(--foreground)] hover:bg-[var(--gray-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-inset"
                  onClick={() => setMobileOpen(false)}
                >
                  Connexion
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
