"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Globe, Briefcase, Euro, Target, Zap, FileText } from "lucide-react";

/**
 * Block for freelancers and digital nomads: quick links and tips.
 * Shown on the candidate dashboard (lazy-loaded).
 */
export function FreelancersNomadsBlock({ className = "" }: { className?: string }) {
  return (
    <Card className={`rounded-2xl overflow-hidden border border-[var(--primary)]/20 bg-[var(--primary)]/5 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
      <CardContent className="pt-6 pb-6">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/15 text-[var(--primary)]">
            <Globe className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight text-[var(--foreground)]">
              Freelances &amp; nomades digitaux
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Travaillez d&apos;où vous voulez : offres 100% remote, missions payées et outils pour gérer votre activité.
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-sm" role="list">
          <li className="flex items-center gap-2 text-[var(--muted-foreground)]">
            <Briefcase className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            <span>Indiquez <strong className="text-[var(--foreground)]">Télétravail</strong> dans votre profil pour matcher les offres remote.</span>
          </li>
          <li className="flex items-center gap-2 text-[var(--muted-foreground)]">
            <FileText className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            <span><strong className="text-[var(--foreground)]">Pre-Hire</strong> : mini-missions payées (50–150 €) même si vous n&apos;êtes pas retenu.</span>
          </li>
          <li className="flex items-center gap-2 text-[var(--muted-foreground)]">
            <Target className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            <span><strong className="text-[var(--foreground)]">Bounties</strong> : récompenses scout quand un candidat que vous recommandez est embauché.</span>
          </li>
          <li className="flex items-center gap-2 text-[var(--muted-foreground)]">
            <Zap className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            <span><strong className="text-[var(--foreground)]">Deals</strong> : réductions formations, outils et avantages membres.</span>
          </li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild size="sm" className="gap-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
            <Link href="/dashboard/freelance">
              <Briefcase className="h-4 w-4" />
              Freelance &amp; missions
            </Link>
          </Button>
          <Button asChild size="sm" className="gap-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
            <Link href="/dashboard/jobs?workMode=remote">
              <Globe className="h-4 w-4" />
              Offres 100% télétravail
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl">
            <Link href="/dashboard/jobs?employmentType=contract">
              Voir les missions
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl">
            <Link href="/dashboard/tools">
              <Euro className="h-4 w-4" />
              Outils TJM &amp; portage
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl">
            <Link href="/dashboard/deals">
              Voir les deals
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="gap-1.5 rounded-xl text-[var(--muted-foreground)]">
            <Link href="/aide/freelances-nomades">
              Guide complet
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
