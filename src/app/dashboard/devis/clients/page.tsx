"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Search, ChevronLeft, ChevronRight, Building2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

type Client = {
  id: string;
  companyName: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
};

const PAGE_SIZE = 20;

export default function DevisClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    if (search.trim()) params.set("search", search.trim());
    fetch(`/api/recruiters/clients?${params}`)
      .then((r) => (r.ok ? r.json() : { items: [], total: 0 }))
      .then((data: { items?: Client[]; total?: number } | Client[]) => {
        if (Array.isArray(data)) {
          setClients(data);
          setTotalItems(data.length);
        } else {
          setClients(data.items ?? []);
          setTotalItems(data.total ?? 0);
        }
      })
      .catch(() => {
        setClients([]);
        setTotalItems(0);
      })
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis" label="Retour aux devis" />

      <PageHeader
        title="Clients"
        description="Gérez vos clients pour préremplir les devis."
        actions={
          <Link href="/dashboard/devis/clients/new" className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl w-fit">
            <Button className="w-full gap-2 sm:w-auto rounded-xl" size="lg">
              <Plus className="h-4 w-4 shrink-0" />
              Nouveau client
            </Button>
          </Link>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gray-400)]" aria-hidden />
        <Input
          type="search"
          placeholder="Rechercher (société, contact, email…)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border-[var(--gray-200)] bg-[var(--background)] pl-9 dark:border-[var(--gray-700)]"
          aria-label="Rechercher un client"
        />
      </div>
      {!loading && totalItems > 0 && search.trim() && (
        <p className="text-sm text-[var(--gray-500)]" aria-live="polite">
          {totalItems} client{totalItems !== 1 ? "s" : ""} trouvé{totalItems !== 1 ? "s" : ""}
        </p>
      )}

      {loading ? (
        <div className="space-y-4" role="status" aria-live="polite" aria-busy="true">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--muted)]/30">
                  <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Société</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Contact</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--muted-foreground)]">Email</th>
                  <th className="px-4 py-3 w-24" />
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <tr key={i} className="border-b border-[var(--border)]/50">
                    <td className="px-4 py-3"><div className="h-4 w-40 rounded bg-[var(--muted)] animate-pulse" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-28 rounded bg-[var(--muted)]/70 animate-pulse" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-36 rounded bg-[var(--muted)]/70 animate-pulse" /></td>
                    <td className="px-4 py-3"><div className="h-8 w-8 rounded bg-[var(--muted)]/50 animate-pulse" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <span className="sr-only">Chargement des clients…</span>
        </div>
      ) : clients.length === 0 ? (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="flex flex-col items-center justify-center px-6 py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <Building2 className="h-10 w-10" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">
              {search.trim() ? "Aucun client trouvé" : "Aucun client"}
            </h2>
            <p className="mt-2 max-w-sm text-center text-sm text-[var(--muted-foreground)]">
              {search.trim() ? "Modifiez la recherche." : "Créez un client pour le lier à vos devis et préremplir les champs."}
            </p>
            {!search.trim() && (
              <Link href="/dashboard/devis/clients/new" className="mt-8 block w-fit focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl">
                <Button className="gap-2 rounded-xl" size="lg">
                  <Plus className="h-4 w-4" />
                  Nouveau client
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm transition-shadow hover:shadow-md">
          <ul className="divide-y divide-[var(--gray-100)] dark:divide-[var(--gray-800)]" role="list" aria-label="Liste des clients">
            {clients.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/devis/clients/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-inset hover:bg-[var(--gray-50)] dark:hover:bg-[var(--gray-800)]/50 sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--foreground)]">{c.companyName}</p>
                    {c.contactName && <p className="text-sm text-[var(--gray-500)]">{c.contactName}</p>}
                    {c.email && <p className="text-sm text-[var(--gray-500)]">{c.email}</p>}
                  </div>
                  <span className="text-sm font-medium text-[var(--primary)]">Voir</span>
                </Link>
              </li>
            ))}
          </ul>
          {totalItems > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gray-100)] px-4 py-3 sm:px-6">
              <p className="text-sm text-[var(--gray-500)]">
                {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalItems)} sur {totalItems}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="gap-1 rounded-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * PAGE_SIZE >= totalItems}
                  className="gap-1 rounded-lg"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
