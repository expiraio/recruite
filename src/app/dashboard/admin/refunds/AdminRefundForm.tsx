"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function AdminRefundForm() {
  const [chargeId, setChargeId] = useState("");
  const [amountCents, setAmountCents] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const charge = chargeId.trim();
    if (!charge || !charge.startsWith("ch_")) {
      toast.error("ID de charge invalide (doit commencer par ch_)");
      return;
    }
    setLoading(true);
    try {
      const body: { chargeId: string; amount?: number; reason?: string } = { chargeId: charge };
      const amountNum = amountCents.trim() ? parseInt(amountCents.trim(), 10) : undefined;
      if (amountNum != null && !Number.isNaN(amountNum) && amountNum > 0) {
        body.amount = amountNum;
      }
      if (reason.trim()) body.reason = reason.trim();

      const res = await fetch("/api/admin/billing/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        toast.success(`Remboursement créé: ${data.id ?? "OK"}`);
        setChargeId("");
        setAmountCents("");
        setReason("");
      } else {
        toast.error(data.error ?? "Erreur lors du remboursement");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="chargeId">ID de la charge Stripe (ch_…)</Label>
            <Input
              id="chargeId"
              value={chargeId}
              onChange={(e) => setChargeId(e.target.value)}
              placeholder="ch_xxxxxxxxxxxxx"
              className="font-mono text-sm"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amountCents">Montant (centimes, optionnel)</Label>
            <Input
              id="amountCents"
              type="number"
              min={1}
              value={amountCents}
              onChange={(e) => setAmountCents(e.target.value)}
              placeholder="Laisser vide = remboursement total"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Raison (optionnel)</Label>
            <select
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">—</option>
              <option value="duplicate">Doublon</option>
              <option value="fraudulent">Fraude</option>
              <option value="requested_by_customer">Demande du client</option>
            </select>
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi…" : "Créer le remboursement"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
