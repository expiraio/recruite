"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { BackLink } from "@/components/dashboard/BackLink";

type ScreeningQuestion = { id: string; text: string; type: string; options?: string[] };

type OfferBrief = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  employmentType: string | null;
  workMode: string | null;
  seniority: string | null;
  skillsKeywords: string | null;
  companyName: string | null;
  screeningQuestions: ScreeningQuestion[] | null;
  agencyBrief: string | null;
  agencyBriefDeadline: string | null;
};

export default function AgencyOfferSubmitPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const [offer, setOffer] = useState<OfferBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    fetch(`/api/agency/offers/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then(setOffer)
      .catch(() => setOffer(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!offer || !firstName.trim() || !lastName.trim() || !email.trim()) {
      toast.error("Prénom, nom et email sont obligatoires.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/agency/offers/${id}/submit-candidate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          message: message.trim() || undefined,
          screeningAnswers: Object.keys(screeningAnswers).length > 0 ? screeningAnswers : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data.message ?? "Candidature enregistrée");
        router.push("/dashboard/agency");
        router.refresh();
      } else {
        toast.error(data.error ?? "Erreur lors de l'envoi");
        if (data.code === "SCREENING_REQUIRED" && data.screeningQuestions) {
          setScreeningAnswers({});
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="feed-container py-6" role="status" aria-live="polite">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="h-4 w-64 animate-pulse rounded bg-[var(--muted)]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-10 animate-pulse rounded-lg bg-[var(--muted)]" />
            <div className="h-10 animate-pulse rounded-lg bg-[var(--muted)]" />
          </div>
          <div className="h-10 animate-pulse rounded-lg bg-[var(--muted)]" />
          <div className="h-24 animate-pulse rounded-xl bg-[var(--muted)]" />
        </div>
        <span className="sr-only">Chargement de l&apos;offre…</span>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="feed-container py-6">
        <p className="text-[var(--muted-foreground)]">Offre introuvable.</p>
        <div className="mt-4">
          <BackLink href="/dashboard/agency" label="Retour aux offres" />
        </div>
      </div>
    );
  }

  const questions = offer.screeningQuestions ?? [];

  return (
    <div className="feed-container space-y-6 py-6">
      <BackLink href="/dashboard/agency" label="Offres ouvertes" />

      <Card>
        <CardContent className="p-6">
          <h1 className="text-xl font-bold text-[var(--foreground)]">{offer.title}</h1>
          {offer.companyName && (
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">{offer.companyName}</p>
          )}
          {offer.location && (
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{offer.location}</p>
          )}
          <div
            className="mt-4 prose prose-sm max-w-none text-[var(--foreground)]"
            dangerouslySetInnerHTML={{ __html: offer.description.replace(/\n/g, "<br />") }}
          />
        </CardContent>
      </Card>

      {(offer.agencyBrief || offer.agencyBriefDeadline) && (
        <Card className="border-[var(--primary)]/20 bg-[var(--primary)]/5">
          <CardContent className="p-6">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Brief de mission</h2>
            {offer.agencyBriefDeadline && (
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                Date limite de soumission : {new Date(offer.agencyBriefDeadline + "Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            )}
            {offer.agencyBrief && (
              <div
                className="mt-3 whitespace-pre-wrap text-sm text-[var(--foreground)]"
              >
                {offer.agencyBrief}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Soumettre un candidat</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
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
            </div>
            <div>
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
            <div>
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="message">Message / commentaire</Label>
              <textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-background px-3 py-2 text-sm"
              />
            </div>

            {questions.length > 0 && (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <p className="text-sm font-medium text-[var(--foreground)]">Questions de présélection</p>
                {questions.map((q) => (
                  <div key={q.id}>
                    <Label htmlFor={`q-${q.id}`}>{q.text}</Label>
                    {q.type === "multiple_choice" && q.options?.length ? (
                      <select
                        id={`q-${q.id}`}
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
                        id={`q-${q.id}`}
                        value={screeningAnswers[q.id] ?? ""}
                        onChange={(e) => setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="mt-1"
                        required
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <Button type="submit" disabled={submitting} aria-busy={submitting}>
              {submitting ? <span role="status">Envoi…</span> : "Soumettre la candidature"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
