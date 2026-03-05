"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Briefcase, MapPin, Building2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type OfferItem = {
  id: string;
  title: string;
  location: string | null;
  employmentType: string | null;
  workMode: string | null;
  publishedAt: string | null;
  companyName: string | null;
};

export function AgencyOffersList() {
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/agency/offers")
      .then((r) => (r.ok ? r.json() : { offers: [] }))
      .then((data) => setOffers(Array.isArray(data.offers) ? data.offers : []))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-lg bg-[var(--muted)]/30" />
        <div className="h-24 animate-pulse rounded-lg bg-[var(--muted)]/30" />
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Briefcase className="mx-auto h-12 w-12 text-[var(--muted-foreground)]" />
          <p className="mt-4 text-[var(--muted-foreground)]">Aucune offre ouverte aux agences pour le moment.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {offers.map((o) => (
        <li key={o.id}>
          <Link href={`/dashboard/agency/offers/${o.id}`}>
            <Card className="h-full transition-colors hover:border-[var(--primary)]/30">
              <CardContent className="p-4">
                <h2 className="font-semibold text-[var(--foreground)] line-clamp-2">{o.title}</h2>
                {o.companyName && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                    <Building2 className="h-4 w-4 shrink-0" />
                    {o.companyName}
                  </p>
                )}
                {o.location && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {o.location}
                  </p>
                )}
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                  {[o.employmentType, o.workMode].filter(Boolean).join(" · ") || "—"}
                </p>
              </CardContent>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
