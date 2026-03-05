"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UserPlus, Building2, MessageSquare } from "lucide-react";

type ConnectionItem = {
  id: string;
  recruiterUserId: string;
  recruiterName: string;
  companyName: string | null;
};

type RequestItem = {
  id: string;
  message: string | null;
  requestedAt: string;
  recruiterName: string;
  companyName: string | null;
};

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function ConnectionRequestsBlock({ className = "" }: { className?: string }) {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  function load() {
    setLoading(true);
    Promise.all([
      fetch("/api/candidates/connection-requests").then((r) => (r.ok ? r.json() : { requests: [] })),
      fetch("/api/candidates/connections").then((r) => (r.ok ? r.json() : { connections: [] })),
    ])
      .then(([reqData, connData]) => {
        setRequests(reqData.requests ?? []);
        setConnections(connData.connections ?? []);
      })
      .catch(() => {
        setRequests([]);
        setConnections([]);
        toast.error("Impossible de charger");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function respond(id: string, action: "accept" | "decline") {
    setRespondingId(id);
    try {
      const res = await fetch(`/api/candidates/connection-requests/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRequests((prev) => prev.filter((r) => r.id !== id));
        if (action === "accept") load();
        toast.success(action === "accept" ? "Connexion acceptée" : "Demande refusée");
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setRespondingId(null);
    }
  }

  if (loading) {
    return (
      <div className={className}>
        <div className="h-10 w-56 animate-pulse rounded bg-muted" />
        <div className="mt-4 space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {connections.length > 0 && (
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mb-6">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Vos connexions</h2>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
              Recruteurs avec qui vous êtes connecté. Vous pouvez leur envoyer un message.
            </p>
            <ul className="mt-4 space-y-2">
              {connections.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
                  <div>
                    <p className="font-medium text-[var(--foreground)]">{c.recruiterName}</p>
                    {c.companyName && (
                      <p className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                        <Building2 className="h-3.5 w-3.5" /> {c.companyName}
                      </p>
                    )}
                  </div>
                  <Button variant="outline" size="sm" asChild className="shrink-0 gap-1">
                    <Link href={`/dashboard/messages?with=${encodeURIComponent(c.recruiterUserId)}`}>
                      <MessageSquare className="h-3.5 w-3.5" /> Message
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {requests.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
              <UserPlus className="h-7 w-7 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-4 font-medium text-[var(--foreground)]">Aucune demande de connexion en attente</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
              Les recruteurs peuvent vous envoyer une demande depuis votre profil. Vous pourrez accepter ou refuser ici.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
              <Link href="/dashboard/profile">Compléter mon profil</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="mb-3 text-sm text-[var(--muted-foreground)]">
            {requests.length} recruteur{requests.length > 1 ? "s" : ""} souhaite{requests.length === 1 ? "" : "nt"} vous connecter.
          </p>
          <ul className="space-y-2">
            {requests.map((r) => (
              <li key={r.id}>
                <Card className="rounded-2xl border-l-4 border-l-[var(--accent-violet)] border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)]">{r.recruiterName}</p>
                        {r.companyName && (
                          <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                            <Building2 className="h-3.5 w-3.5 shrink-0" />
                            {r.companyName}
                          </p>
                        )}
                        {r.message && (
                          <p className="mt-2 text-sm italic text-[var(--muted-foreground)]">&quot;{r.message}&quot;</p>
                        )}
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          {formatRelativeDate(r.requestedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          onClick={() => respond(r.id, "accept")}
                          disabled={respondingId === r.id}
                        >
                          {respondingId === r.id ? "…" : "Accepter"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => respond(r.id, "decline")}
                          disabled={respondingId === r.id}
                        >
                          Refuser
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
