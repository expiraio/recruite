"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

type ScreeningQuestion = { id: string; text: string; type: string; options?: string[] };

export function AgencyOfferSubmitForm({
  offerId,
  offerTitle,
  screeningQuestions = [],
}: {
  offerId: string;
  offerTitle: string;
  screeningQuestions: ScreeningQuestion[];
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      toast.error("Prénom, nom et email requis");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/agency/offers/${offerId}/submit-candidate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          message: message.trim() || undefined,
          screeningAnswers: Object.keys(screeningAnswers).length > 0 ? screeningAnswers : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data.message ?? "Candidature enregistrée");
        setFirstName("");
        setLastName("");
        setEmail("");
        setPhone("");
        setMessage("");
        setScreeningAnswers({});
      } else {
        if (data.code === "SCREENING_REQUIRED" && data.screeningQuestions) {
          toast.error(data.error ?? "Répondez aux questions de présélection");
          return;
        }
        toast.error(data.error ?? "Erreur lors de l'envoi");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Profil du candidat</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="firstName">Prénom *</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="lastName">Nom *</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="message">Message de présentation (optionnel)</Label>
              <textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {screeningQuestions.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Questions de présélection</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Répondez à ces questions pour le candidat.</p>
            <div className="mt-4 space-y-4">
              {screeningQuestions.map((q) => (
                <div key={q.id}>
                  <Label>{q.text}</Label>
                  {q.type === "multiple_choice" && Array.isArray(q.options) && q.options.length > 0 ? (
                    <select
                      value={screeningAnswers[q.id] ?? ""}
                      onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-[var(--border)] bg-background px-3 py-2 text-sm"
                      required
                    >
                      <option value="">— Choisir —</option>
                      {q.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      value={screeningAnswers[q.id] ?? ""}
                      onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="mt-1"
                      required
                    />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Envoi…" : "Soumettre le candidat"}
        </Button>
        <Link href="/dashboard/agency" className="text-sm text-[var(--muted-foreground)] hover:underline flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Retour aux offres
        </Link>
      </div>
    </form>
  );
}
