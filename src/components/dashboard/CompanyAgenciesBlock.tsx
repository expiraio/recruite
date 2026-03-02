"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Agency = { id: string; name: string; contactEmail: string | null; contactPhone: string | null };

export function CompanyAgenciesBlock({ className = "" }: { className?: string }) {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");

  useEffect(() => {
    fetch("/api/recruiters/company/agencies")
      .then((r) => (r.ok ? r.json() : { agencies: [] }))
      .then((data) => setAgencies(Array.isArray(data.agencies) ? data.agencies : []))
      .catch(() => setAgencies([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd() {
    const name = newName.trim();
    if (!name) {
      toast.error("Nom requis");
      return;
    }
    setAdding(true);
    try {
      const res = await fetch("/api/recruiters/company/agencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contactEmail: newEmail.trim() || null,
          contactPhone: newPhone.trim() || null,
        }),
      });
      if (res.ok) {
        const agency = await res.json();
        setAgencies((prev) => [...prev, agency]);
        setNewName("");
        setNewEmail("");
        setNewPhone("");
        toast.success("Agence ajoutée");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.error ?? "Erreur");
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/recruiters/company/agencies/${id}`, { method: "DELETE" });
      if (res.ok) {
        setAgencies((prev) => prev.filter((a) => a.id !== id));
        toast.success("Agence supprimée");
      } else {
        toast.error("Impossible de supprimer");
      }
    } catch {
      toast.error("Erreur");
    }
  }

  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
          <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
          Agences de recrutement
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Listez les agences avec lesquelles vous travaillez. Vous pourrez attribuer une agence à chaque candidature dans la fiche candidat.
        </p>
        {loading ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Chargement…</p>
        ) : (
          <>
            <ul className="mt-4 space-y-2">
              {agencies.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[var(--foreground)]">{a.name}</span>
                    {a.contactEmail && <span className="ml-2 text-[var(--muted-foreground)]">{a.contactEmail}</span>}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                    onClick={() => handleDelete(a.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-3">
              <div className="min-w-[180px]">
                <Label htmlFor="agency-name" className="text-xs">Nom de l&apos;agence</Label>
                <Input
                  id="agency-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="ex. Cabinet RecrutPro"
                  className="mt-1"
                />
              </div>
              <div className="min-w-[180px]">
                <Label htmlFor="agency-email" className="text-xs">Email (optionnel)</Label>
                <Input
                  id="agency-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="contact@agence.fr"
                  className="mt-1"
                />
              </div>
              <div className="min-w-[140px]">
                <Label htmlFor="agency-phone" className="text-xs">Téléphone (optionnel)</Label>
                <Input
                  id="agency-phone"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="01 23 45 67 89"
                  className="mt-1"
                />
              </div>
              <Button type="button" size="sm" onClick={handleAdd} disabled={adding} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {adding ? "Ajout…" : "Ajouter"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
