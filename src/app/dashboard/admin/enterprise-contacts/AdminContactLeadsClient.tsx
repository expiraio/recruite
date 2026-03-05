"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, Building2, MessageSquare, Check, Circle } from "lucide-react";
import { toast } from "sonner";

type Lead = {
  id: string;
  email: string;
  name: string;
  company: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
};

const SUBJECT_LABELS: Record<string, string> = {
  enterprise: "Enterprise",
  partenaire: "Partenaire",
  support: "Support",
  other: "Autre",
  candidate_devis: "Devis candidat",
};

const STATUS_LABELS: Record<string, string> = {
  new: "Nouveau",
  read: "Lu",
  replied: "Répondu",
};

export function AdminContactLeadsClient() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "enterprise" | "partenaire" | "support" | "other" | "candidate_devis">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (filter !== "all") params.set("subject", filter);
    fetch(`/api/admin/contact-leads?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setLeads(data.leads ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 0);
      })
      .catch(() => setLeads([]))
      .finally(() => setLoading(false));
  }, [page, filter]);

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/contact-leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
        toast.success("Statut mis à jour");
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Demandes de contact</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("all"); setPage(1); }}
          >
            Toutes
          </Button>
          <Button
            variant={filter === "enterprise" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("enterprise"); setPage(1); }}
          >
            Enterprise
          </Button>
          <Button
            variant={filter === "partenaire" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("partenaire"); setPage(1); }}
          >
            Partenaire
          </Button>
          <Button
            variant={filter === "support" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("support"); setPage(1); }}
          >
            Support
          </Button>
          <Button
            variant={filter === "other" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("other"); setPage(1); }}
          >
            Autre
          </Button>
          <Button
            variant={filter === "candidate_devis" ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter("candidate_devis"); setPage(1); }}
          >
            Devis candidat
          </Button>
        </div>
      </div>

      {loading && leads.length === 0 ? (
        <div className="py-12 text-center text-sm text-[var(--gray-500)]">Chargement…</div>
      ) : leads.length === 0 ? (
        <Card className="rounded-2xl border-[var(--border)]">
          <CardContent className="py-12 text-center">
            <MessageSquare className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <p className="mt-2 font-medium text-[var(--foreground)]">Aucune demande</p>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Les messages envoyés depuis la page Contact apparaîtront ici.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-sm text-[var(--gray-500)]">
            {total} demande{total !== 1 ? "s" : ""} au total
          </p>
          <ul className="space-y-4">
            {leads.map((lead) => (
              <li key={lead.id}>
                <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--foreground)]">{lead.name}</span>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            lead.status === "new" ? "bg-[var(--primary)]/15 text-[var(--primary)]" :
                            lead.status === "replied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" :
                            "bg-[var(--muted)] text-[var(--muted-foreground)]"
                          }`}>
                            {STATUS_LABELS[lead.status] ?? lead.status}
                          </span>
                          <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-xs text-[var(--secondary-foreground)]">
                            {SUBJECT_LABELS[lead.subject] ?? lead.subject}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--gray-500)]">
                          <Mail className="h-3.5 w-3.5" />
                          <a href={`mailto:${lead.email}`} className="hover:text-[var(--primary)] hover:underline">
                            {lead.email}
                          </a>
                        </p>
                        {lead.company && (
                          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--gray-500)]">
                            <Building2 className="h-3.5 w-3.5" />
                            {lead.company}
                          </p>
                        )}
                        <p className="mt-2 text-sm text-[var(--foreground)] whitespace-pre-wrap">{lead.message}</p>
                        <p className="mt-2 text-xs text-[var(--gray-500)]">
                          {new Date(lead.createdAt).toLocaleString("fr-FR")}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        {(["new", "read", "replied"] as const).map((s) => (
                          <Button
                            key={s}
                            variant={lead.status === s ? "secondary" : "outline"}
                            size="sm"
                            disabled={updatingId === lead.id || lead.status === s}
                            onClick={() => updateStatus(lead.id, s)}
                          >
                            {lead.status === s ? (s === "replied" ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />) : null}
                            {STATUS_LABELS[s]}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Précédent
              </Button>
              <span className="text-sm text-[var(--gray-500)]">Page {page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Suivant
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
