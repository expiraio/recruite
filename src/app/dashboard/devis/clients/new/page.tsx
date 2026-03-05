"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default function NewClientPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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
    preferredCurrency: "EUR",
    paymentTerms: "",
    defaultVatRate: "" as string | number,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      toast.error("La raison sociale est requise.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recruiters/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          contactName: form.contactName.trim() || undefined,
          email: form.email.trim() || undefined,
          phone: form.phone.trim() || undefined,
          address:
            form.street || form.postalCode || form.city || form.country
              ? { street: form.street || undefined, postalCode: form.postalCode || undefined, city: form.city || undefined, country: form.country || undefined }
              : undefined,
          taxId: form.taxId.trim() || undefined,
          website: form.website.trim() || undefined,
          notes: form.notes.trim() || undefined,
          preferredCurrency: form.preferredCurrency || "EUR",
          paymentTerms: form.paymentTerms.trim() || undefined,
          defaultVatRate: form.defaultVatRate === "" ? null : Number(form.defaultVatRate),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de la création");
        return;
      }
      toast.success("Client créé");
      router.push(`/dashboard/devis/clients/${data.id}`);
    } catch {
      toast.error("Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis/clients" label="Retour aux clients" />
      <PageHeader title="Nouveau client" />

      <form onSubmit={handleSubmit}>
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Informations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="street">Adresse</Label>
                <Input id="street" value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} placeholder="Rue" className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="postalCode">Code postal</Label>
                <Input id="postalCode" value={form.postalCode} onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="city">Ville</Label>
                <Input id="city" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
              <div>
                <Label htmlFor="country">Pays</Label>
                <Input id="country" value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className="mt-1.5 rounded-lg" />
              </div>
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
              <Label htmlFor="paymentTerms">Conditions de paiement (par défaut)</Label>
              <Input id="paymentTerms" value={form.paymentTerms} onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))} placeholder="ex. 30 jours net" className="mt-1.5 rounded-lg" />
            </div>
            <div>
              <Label htmlFor="defaultVatRate">TVA par défaut (%)</Label>
              <Input id="defaultVatRate" type="number" min={0} max={100} step={0.5} value={form.defaultVatRate} onChange={(e) => setForm((f) => ({ ...f, defaultVatRate: e.target.value }))} className="mt-1.5 max-w-[100px] rounded-lg" placeholder="20" />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="mt-1.5 min-h-[80px] rounded-lg" rows={3} />
            </div>
          </CardContent>
        </Card>
        <div className="mt-6 flex gap-3">
          <Button type="submit" disabled={loading} className="gap-2 rounded-xl" size="lg">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Créer le client
          </Button>
          <Link href="/dashboard/devis/clients">
            <Button type="button" variant="outline" size="lg" className="rounded-xl">
              Annuler
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
