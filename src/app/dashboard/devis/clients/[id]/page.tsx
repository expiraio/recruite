"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Pencil, Trash2, Building2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { BackLink } from "@/components/dashboard/BackLink";

type Address = { street?: string; postalCode?: string; city?: string; country?: string };
type Client = {
  id: string;
  companyName: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: Address | null;
  taxId: string | null;
  website: string | null;
  notes: string | null;
  preferredCurrency: string | null;
  paymentTerms: string | null;
  defaultVatRate: number | string | null;
};

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    street: "",
    postalCode: "",
    city: "",
    country: "",
    taxId: "",
    website: "",
    notes: "",
    paymentTerms: "",
    defaultVatRate: "" as string | number,
  });

  useEffect(() => {
    if (!id) return;
    fetch(`/api/recruiters/clients/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((c: Client | null) => {
        setClient(c);
        if (c) {
          const addr = (c.address || {}) as Address;
          setForm({
            companyName: c.companyName,
            contactName: c.contactName ?? "",
            email: c.email ?? "",
            phone: c.phone ?? "",
            street: addr.street ?? "",
            postalCode: addr.postalCode ?? "",
            city: addr.city ?? "",
            country: addr.country ?? "",
            taxId: c.taxId ?? "",
            website: c.website ?? "",
            notes: c.notes ?? "",
            paymentTerms: c.paymentTerms ?? "",
            defaultVatRate: c.defaultVatRate != null ? Number(c.defaultVatRate) : "",
          });
        }
      })
      .catch(() => setClient(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !form.companyName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          contactName: form.contactName.trim() || null,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          address: { street: form.street || undefined, postalCode: form.postalCode || undefined, city: form.city || undefined, country: form.country || undefined },
          taxId: form.taxId.trim() || null,
          website: form.website.trim() || null,
          notes: form.notes.trim() || null,
          paymentTerms: form.paymentTerms.trim() || null,
          defaultVatRate: form.defaultVatRate === "" ? null : Number(form.defaultVatRate),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur");
        return;
      }
      setClient(data);
      setEditing(false);
      toast.success("Client mis à jour");
    } catch {
      toast.error("Erreur");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!client) return;
    setDeleteOpen(false);
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiters/clients/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Erreur lors de la suppression");
        return;
      }
      toast.success("Client supprimé");
      router.push("/dashboard/devis/clients");
    } catch {
      toast.error("Erreur");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement du client…</span>
        <div className="h-10 w-36 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-[var(--muted)] animate-pulse" />
          <div className="space-y-2">
            <div className="h-6 w-48 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-4 w-64 rounded bg-[var(--muted)]/70 animate-pulse" />
          </div>
        </div>
        <Card className="overflow-hidden rounded-xl border-[var(--border)]">
          <CardContent className="p-6 space-y-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-4 w-24 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-[var(--muted)] animate-pulse" />
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <div className="h-10 w-24 rounded-lg bg-[var(--muted)] animate-pulse" />
              <div className="h-10 w-28 rounded-lg bg-[var(--muted)]/70 animate-pulse" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-6">
        <BackLink href="/dashboard/devis/clients" label="Retour aux clients" />
        <Card className="mt-6 rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="py-16 text-center">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Client introuvable</h2>
            <BackLink href="/dashboard/devis/clients" label="Retour aux clients" className="mt-4 inline-block" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const addr = (client.address || {}) as Address;
  const addressLine = [addr.street, [addr.postalCode, addr.city].filter(Boolean).join(" "), addr.country].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis/clients" label="Retour aux clients" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--foreground)]">{client.companyName}</h1>
            {client.contactName && <p className="text-sm text-[var(--gray-500)]">{client.contactName}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          {!editing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditing(true)} className="gap-2 rounded-lg">
                <Pencil className="h-4 w-4" />
                Modifier
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)} disabled={saving} className="gap-2 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30">
                <Trash2 className="h-4 w-4" />
                Supprimer
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditing(false)} className="rounded-lg">Annuler</Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="gap-2 rounded-lg">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enregistrer"}
              </Button>
            </>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave}>
          <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label htmlFor="companyName">Raison sociale *</Label>
                <Input id="companyName" value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} className="mt-1.5 rounded-lg" required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="contactName">Contact</Label>
                  <Input id="contactName" value={form.contactName} onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))} className="mt-1.5 rounded-lg" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="mt-1.5 rounded-lg" />
                </div>
              </div>
              <div>
                <Label htmlFor="phone">Téléphone</Label>
                <Input id="phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="street">Adresse</Label>
                <Input id="street" value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} placeholder="Rue" className="mt-1.5 rounded-lg" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="postalCode">Code postal</Label>
                  <Input id="postalCode" value={form.postalCode} onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))} className="mt-1.5 rounded-lg" />
                </div>
                <div>
                  <Label htmlFor="city">Ville</Label>
                  <Input id="city" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="mt-1.5 rounded-lg" />
                </div>
              </div>
              <div>
                <Label htmlFor="country">Pays</Label>
                <Input id="country" value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="taxId">SIRET / N° TVA</Label>
                <Input id="taxId" value={form.taxId} onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="website">Site web</Label>
                <Input id="website" type="url" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="paymentTerms">Conditions de paiement</Label>
                <Input id="paymentTerms" value={form.paymentTerms} onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="defaultVatRate">TVA par défaut (%)</Label>
                <Input id="defaultVatRate" type="number" min={0} max={100} step={0.5} value={form.defaultVatRate} onChange={(e) => setForm((f) => ({ ...f, defaultVatRate: e.target.value }))} className="mt-1.5 max-w-[100px] rounded-lg" />
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="mt-1.5 min-h-[80px] rounded-lg" rows={3} />
              </div>
            </CardContent>
          </Card>
        </form>
      ) : (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Détails</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {client.email && <p><span className="font-medium text-[var(--gray-500)]">Email :</span> {client.email}</p>}
            {client.phone && <p><span className="font-medium text-[var(--gray-500)]">Téléphone :</span> {client.phone}</p>}
            {addressLine && <p><span className="font-medium text-[var(--gray-500)]">Adresse :</span> {addressLine}</p>}
            {client.taxId && <p><span className="font-medium text-[var(--gray-500)]">SIRET / TVA :</span> {client.taxId}</p>}
            {client.website && <p><span className="font-medium text-[var(--gray-500)]">Site :</span> <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline">{client.website}</a></p>}
            {client.paymentTerms && <p><span className="font-medium text-[var(--gray-500)]">Conditions de paiement :</span> {client.paymentTerms}</p>}
            {client.defaultVatRate != null && <p><span className="font-medium text-[var(--gray-500)]">TVA par défaut :</span> {Number(client.defaultVatRate)} %</p>}
            {client.notes && <p className="pt-2 text-[var(--gray-600)]">{client.notes}</p>}
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Link href={`/dashboard/devis/new?clientId=${client.id}`}>
          <Button className="rounded-xl">Créer un devis pour ce client</Button>
        </Link>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Supprimer ce client ?" description="Cette action est irréversible.">
        <p className="text-[var(--muted-foreground)]">Le client &quot;{client.companyName}&quot; sera définitivement supprimé. Les devis déjà créés ne seront pas modifiés.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>Annuler</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Supprimer
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
