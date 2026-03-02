"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Plus,
  Trash2,
  Mail,
  User,
  ExternalLink,
  ListOrdered,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { toast } from "sonner";

type Step = { id: string; stepOrder: number; delayDays: number; subject: string; body: string };
type Recipient = {
  id: string;
  candidateId: string;
  candidate: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  };
  status: string;
  currentStepIndex: number;
  nextStepAt: string | null;
  lastSentAt: string | null;
  createdAt: string;
  eventCount: number;
};

type SequenceDetail = {
  id: string;
  name: string;
  jobOfferId: string | null;
  jobOffer: { id: string; title: string; companyName: string | null } | null;
  createdAt: string;
  updatedAt: string;
  steps: Step[];
  recipientCount: number;
};

export function OutreachSequenceDetailBlock({
  sequenceId,
  className = "",
}: {
  sequenceId: string;
  className?: string;
}) {
  const [seq, setSeq] = useState<SequenceDetail | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [recipientsLoading, setRecipientsLoading] = useState(false);
  const [addStepOpen, setAddStepOpen] = useState(false);
  const [newStepOrder, setNewStepOrder] = useState(0);
  const [newStepDelayDays, setNewStepDelayDays] = useState(3);
  const [newStepSubject, setNewStepSubject] = useState("");
  const [newStepBody, setNewStepBody] = useState("");
  const [savingStep, setSavingStep] = useState(false);
  const [removingRecipientId, setRemovingRecipientId] = useState<string | null>(null);
  const [deletingStepId, setDeletingStepId] = useState<string | null>(null);
  const [jobOffers, setJobOffers] = useState<{ id: string; title: string; company: { companyName: string | null } | null }[]>([]);
  const [savingJobOffer, setSavingJobOffer] = useState(false);

  const fetchSequence = useCallback(() => {
    setLoading(true);
    fetch(`/api/recruiters/outreach-sequences/${sequenceId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setSeq)
      .catch(() => setSeq(null))
      .finally(() => setLoading(false));
  }, [sequenceId]);

  useEffect(() => {
    fetchSequence();
  }, [fetchSequence]);

  useEffect(() => {
    if (!sequenceId) return;
    setRecipientsLoading(true);
    fetch(`/api/recruiters/outreach-sequences/${sequenceId}/recipients`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRecipients(Array.isArray(data) ? data : []))
      .catch(() => setRecipients([]))
      .finally(() => setRecipientsLoading(false));
  }, [sequenceId]);

  async function addStep() {
    const subject = newStepSubject.trim();
    const body = newStepBody.trim();
    if (!subject || !body) {
      toast.error("Objet et corps du message requis");
      return;
    }
    setSavingStep(true);
    try {
      const res = await fetch(`/api/recruiters/outreach-sequences/${sequenceId}/steps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepOrder: newStepOrder,
          delayDays: newStepDelayDays,
          subject,
          body,
        }),
      });
      if (res.ok) {
        setAddStepOpen(false);
        setNewStepSubject("");
        setNewStepBody("");
        setNewStepDelayDays(3);
        fetchSequence();
        toast.success("Étape ajoutée");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur");
      }
    } finally {
      setSavingStep(false);
    }
  }

  async function deleteStep(stepId: string) {
    if (!confirm("Supprimer cette étape ?")) return;
    setDeletingStepId(stepId);
    try {
      const res = await fetch(
        `/api/recruiters/outreach-sequences/${sequenceId}/steps/${stepId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        fetchSequence();
        toast.success("Étape supprimée");
      } else {
        toast.error("Erreur");
      }
    } finally {
      setDeletingStepId(null);
    }
  }

  async function removeRecipient(recipientId: string) {
    setRemovingRecipientId(recipientId);
    try {
      const res = await fetch(
        `/api/recruiters/outreach-sequences/${sequenceId}/recipients/${recipientId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setRecipients((prev) => prev.filter((r) => r.id !== recipientId));
        setSeq((prev) =>
          prev ? { ...prev, recipientCount: Math.max(0, prev.recipientCount - 1) } : null
        );
        toast.success("Destinataire retiré");
      } else {
        toast.error("Erreur");
      }
    } finally {
      setRemovingRecipientId(null);
    }
  }

  async function updateJobOffer(jobOfferId: string | null) {
    setSavingJobOffer(true);
    try {
      const res = await fetch(`/api/recruiters/outreach-sequences/${sequenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobOfferId }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSeq((prev) => (prev ? { ...prev, jobOfferId: updated.jobOfferId, jobOffer: updated.jobOffer } : null));
        toast.success("Offre liée mise à jour");
      } else {
        toast.error("Erreur");
      }
    } finally {
      setSavingJobOffer(false);
    }
  }

  if (loading || !seq) {
    return (
      <div className={className}>
        <p className="text-sm text-[var(--muted-foreground)]">
          {loading ? "Chargement…" : "Séquence introuvable."}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="mb-4 flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/outreach-sequences">
            <ChevronLeft className="h-4 w-4 mr-1" />
            Retour
          </Link>
        </Button>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">{seq.name}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="text-sm text-[var(--muted-foreground)]">Offre liée (placeholders) :</label>
          <select
            value={seq.jobOfferId ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              updateJobOffer(v ? v : null);
            }}
            disabled={savingJobOffer}
            className="rounded-md border border-[var(--input)] bg-background px-3 py-1.5 text-sm"
          >
            <option value="">Aucune</option>
            {jobOffers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
                {o.company?.companyName ? ` — ${o.company.companyName}` : ""}
              </option>
            ))}
          </select>
          {savingJobOffer && <span className="text-xs text-[var(--muted-foreground)]">Enregistrement…</span>}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-xl border-[var(--border)]">
          <CardHeader className="pb-2">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <ListOrdered className="h-4 w-4" />
              Étapes ({seq.steps.length})
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Placeholders : &#123;&#123;firstName&#125;&#125;, &#123;&#123;lastName&#125;&#125;, &#123;&#123;jobTitle&#125;&#125;, &#123;&#123;companyName&#125;&#125;
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {seq.steps.length === 0 && !addStepOpen && (
              <p className="text-sm text-[var(--muted-foreground)]">
                Aucune étape. Ajoutez au moins une étape (ex. email J+0, relance J+3).
              </p>
            )}
            {seq.steps.map((st) => (
              <div
                key={st.id}
                className="rounded-lg border border-[var(--border)]/50 bg-[var(--muted)]/20 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    Étape {st.stepOrder + 1} — J+{st.delayDays}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-destructive hover:text-destructive"
                    onClick={() => deleteStep(st.id)}
                    disabled={deletingStepId === st.id}
                    aria-label="Supprimer l'étape"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="mt-1 text-[var(--foreground)] font-medium">{st.subject}</p>
                <p className="mt-0.5 text-[var(--muted-foreground)] line-clamp-2">{st.body}</p>
              </div>
            ))}
            {addStepOpen ? (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-4 space-y-3">
                <label className="block text-xs font-medium text-[var(--foreground)]">
                  Nouvelle étape (ordre : {seq.steps.length}, délai en jours)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newStepDelayDays}
                  onChange={(e) => setNewStepDelayDays(parseInt(e.target.value, 10) || 0)}
                  className="h-8 w-20 rounded border border-[var(--input)] bg-background px-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Objet de l'email"
                  value={newStepSubject}
                  onChange={(e) => setNewStepSubject(e.target.value)}
                  className="w-full h-8 rounded border border-[var(--input)] bg-background px-3 text-sm"
                />
                <textarea
                  placeholder="Corps du message (placeholders autorisés)"
                  value={newStepBody}
                  onChange={(e) => setNewStepBody(e.target.value)}
                  rows={4}
                  className="w-full rounded border border-[var(--input)] bg-background px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={addStep} disabled={savingStep}>
                    {savingStep ? "Ajout…" : "Ajouter"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setAddStepOpen(false);
                      setNewStepSubject("");
                      setNewStepBody("");
                    }}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setNewStepOrder(seq.steps.length);
                  setAddStepOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Ajouter une étape
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-[var(--border)]">
          <CardHeader className="pb-2">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <User className="h-4 w-4" />
              Destinataires ({recipients.length})
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Ajoutez des candidats depuis leur fiche profil (« Ajouter à une séquence »).
            </p>
          </CardHeader>
          <CardContent>
            {recipientsLoading ? (
              <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : recipients.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                Aucun destinataire. Sur un profil candidat, cliquez sur « Ajouter à une séquence » et choisissez cette séquence.
              </p>
            ) : (
              <ul className="space-y-2">
                {recipients.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)]/50 bg-[var(--muted)]/20 px-3 py-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium">
                        {[r.candidate.firstName, r.candidate.lastName].filter(Boolean).join(" ") || "Candidat"}
                      </span>
                      <span className="ml-2 text-[var(--muted-foreground)]">
                        {r.status} · étape {r.currentStepIndex + 1}
                        {r.eventCount > 0 ? ` · ${r.eventCount} envoi(s)` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button asChild variant="ghost" size="sm" className="h-8">
                        <Link href={`/dashboard/candidates/${r.candidateId}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        onClick={() => removeRecipient(r.id)}
                        disabled={removingRecipientId === r.id}
                        aria-label="Retirer de la séquence"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
