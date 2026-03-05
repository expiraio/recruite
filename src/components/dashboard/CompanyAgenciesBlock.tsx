"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Plus, Trash2, ChevronDown, ChevronRight, Banknote } from "lucide-react";
import { toast } from "sonner";

type Agency = { id: string; name: string; contactEmail: string | null; contactPhone: string | null };

type AgencyContract = {
  id: string;
  jobOfferId: string | null;
  feeType: string;
  percentageValue: number | null;
  amountCents: number | null;
  jobOffer?: { id: string; title: string } | null;
};

export function CompanyAgenciesBlock({ className = "" }: { className?: string }) {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [contractsOpen, setContractsOpen] = useState<Record<string, boolean>>({});
  const [contracts, setContracts] = useState<Record<string, AgencyContract[]>>({});
  const [addingContract, setAddingContract] = useState<string | null>(null);
  const [newContractFeeType, setNewContractFeeType] = useState<"percentage" | "fixed">("percentage");
  const [newContractPct, setNewContractPct] = useState("");
  const [newContractCents, setNewContractCents] = useState("");
  const [newContractJobOfferId, setNewContractJobOfferId] = useState("");
  const [companyOffers, setCompanyOffers] = useState<{ id: string; title: string }[]>([]);

  useEffect(() => {
    fetch("/api/recruiters/company/agencies")
      .then((r) => (r.ok ? r.json() : { agencies: [] }))
      .then((data) => setAgencies(Array.isArray(data.agencies) ? data.agencies : []))
      .catch(() => setAgencies([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/recruiters/job-offers?scope=company")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setCompanyOffers(Array.isArray(data) ? data : []))
      .catch(() => setCompanyOffers([]));
  }, []);

  async function loadContracts(agencyId: string) {
    const res = await fetch(`/api/recruiters/company/agencies/${agencyId}/contracts`);
    if (!res.ok) return;
    const data = await res.json();
    setContracts((prev) => ({ ...prev, [agencyId]: data.contracts ?? [] }));
  }

  function toggleContracts(agencyId: string) {
    const open = !contractsOpen[agencyId];
    setContractsOpen((prev) => ({ ...prev, [agencyId]: open }));
    if (open && !contracts[agencyId]) loadContracts(agencyId);
  }

  async function handleAddContract(agencyId: string) {
    const feeType = newContractFeeType;
    const percentageValue = feeType === "percentage" ? parseInt(newContractPct, 10) : null;
    const amountCents = feeType === "fixed" ? Math.round(parseFloat(newContractCents) * 100) : null;
    if (feeType === "percentage" && (percentageValue == null || percentageValue < 0 || percentageValue > 100)) {
      toast.error("Pourcentage entre 0 et 100.");
      return;
    }
    if (feeType === "fixed" && (amountCents == null || amountCents < 0)) {
      toast.error("Montant invalide.");
      return;
    }
    setAddingContract(agencyId);
    try {
      const res = await fetch(`/api/recruiters/company/agencies/${agencyId}/contracts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobOfferId: newContractJobOfferId.trim() || null,
          feeType,
          percentageValue,
          amountCents,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setContracts((prev) => ({ ...prev, [agencyId]: [...(prev[agencyId] ?? []), data] }));
        setNewContractJobOfferId("");
        setNewContractPct("");
        setNewContractCents("");
        setAddingContract(null);
        toast.success("Contrat ajouté");
      } else {
        toast.error((data as { error?: string }).error ?? "Erreur");
        setAddingContract(null);
      }
    } catch {
      setAddingContract(null);
      toast.error("Erreur réseau");
    }
  }

  async function handleDeleteContract(agencyId: string, contractId: string) {
    const res = await fetch(`/api/recruiters/company/agencies/${agencyId}/contracts/${contractId}`, { method: "DELETE" });
    if (res.ok) {
      setContracts((prev) => ({ ...prev, [agencyId]: (prev[agencyId] ?? []).filter((c) => c.id !== contractId) }));
      toast.success("Contrat supprimé");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error((data as { error?: string }).error ?? "Erreur");
    }
  }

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
        toast.error(err?.error ?? "Une erreur s'est produite. Réessayez.");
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
        const data = await res.json().catch(() => ({}));
        toast.error((data as { error?: string }).error ?? "Impossible de supprimer l'agence. Réessayez.");
      }
    } catch {
      toast.error("Une erreur s'est produite. Réessayez.");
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
                <li key={a.id} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleContracts(a.id)}
                        className="shrink-0 p-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        aria-expanded={contractsOpen[a.id]}
                      >
                        {contractsOpen[a.id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                      <span className="font-medium text-[var(--foreground)]">{a.name}</span>
                      {a.contactEmail && <span className="text-[var(--muted-foreground)]">{a.contactEmail}</span>}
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
                  </div>
                  {contractsOpen[a.id] && (
                    <div className="border-t border-[var(--border)] px-3 py-2">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted-foreground)]">
                        <Banknote className="h-3.5 w-3.5" />
                        Contrats & honoraires
                      </h4>
                      <ul className="mt-1.5 space-y-1">
                        {(contracts[a.id] ?? []).length === 0 && <li className="text-xs text-[var(--muted-foreground)]">Aucun contrat. Ajoutez un contrat par défaut ou par offre.</li>}
                        {(contracts[a.id] ?? []).map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 rounded bg-[var(--card)] px-2 py-1.5 text-xs">
                            <span>
                              {c.jobOfferId ? (c.jobOffer ? `Offre : ${c.jobOffer.title}` : `Offre ${c.jobOfferId}`) : "Par défaut"}
                              {" — "}
                              {c.feeType === "percentage" ? `${c.percentageValue} %` : `${((c.amountCents ?? 0) / 100).toFixed(2)} €`}
                            </span>
                            <Button type="button" variant="ghost" size="sm" className="h-6 w-6 p-0 text-[var(--muted-foreground)] hover:text-[var(--destructive)]" onClick={() => handleDeleteContract(a.id, c.id)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex flex-wrap items-end gap-2 rounded bg-[var(--card)] p-2">
                        <select
                          value={newContractFeeType}
                          onChange={(e) => setNewContractFeeType(e.target.value as "percentage" | "fixed")}
                          className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
                        >
                          <option value="percentage">% du salaire</option>
                          <option value="fixed">Montant fixe (€)</option>
                        </select>
                        {newContractFeeType === "percentage" ? (
                          <Input type="number" min={0} max={100} placeholder="20" value={newContractPct} onChange={(e) => setNewContractPct(e.target.value)} className="h-8 w-16 text-xs" />
                        ) : (
                          <Input type="number" min={0} step={0.01} placeholder="5000" value={newContractCents} onChange={(e) => setNewContractCents(e.target.value)} className="h-8 w-20 text-xs" />
                        )}
                        <select
                          value={newContractJobOfferId}
                          onChange={(e) => setNewContractJobOfferId(e.target.value)}
                          className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs max-w-[180px]"
                        >
                          <option value="">Par défaut (toutes offres)</option>
                          {companyOffers.map((o) => (
                            <option key={o.id} value={o.id}>{o.title}</option>
                          ))}
                        </select>
                        <Button type="button" size="sm" className="h-8 gap-1" disabled={addingContract === a.id} onClick={() => handleAddContract(a.id)}>
                          <Plus className="h-3 w-3" />
                          {addingContract === a.id ? "Ajout…" : "Ajouter"}
                        </Button>
                      </div>
                    </div>
                  )}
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
              <Button type="button" size="sm" onClick={handleAdd} disabled={adding} className="gap-1.5" aria-busy={adding}>
                <Plus className="h-4 w-4" />
                {adding ? <span role="status">Ajout…</span> : "Ajouter"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
