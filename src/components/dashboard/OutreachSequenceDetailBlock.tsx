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
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
    fetch("/api/recruiters/job-offers")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { id: string; title: string; company: { companyName: string | null } | null }[]) =>
        setJobOffers(Array.isArray(list) ? list : [])
      )
      .catch(() => setJobOffers([]));
  }, []);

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
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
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
        toast.error("Une erreur s'est produite. Réessayez.");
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
        toast.error("Une erreur s'est produite. Réessayez.");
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
        toast.error("Une erreur s'est produite. Réessayez.");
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
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="seq-job-offer" className="text-sm text-[var(--muted-foreground)] shrink-0">
              Offre liée (pour les placeholders) :
            </Label>
            <select
              id="seq-job-offer"
              value={seq.jobOfferId ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                updateJobOffer(v ? v : null);
              }}
              disabled={savingJobOffer}
              className="rounded-lg border border-[var(--input)] bg-background px-3 py-2 text-sm min-w-[200px]"
              aria-describedby="seq-job-offer-help"
            >
              <option value="">Aucune</option>
              {jobOffers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                  {o.company?.companyName ? ` — ${o.company.companyName}` : ""}
                </option>
              ))}
            </select>
          </div>
          {savingJobOffer && <span className="text-xs text-[var(--muted-foreground)]">Enregistrement…</span>}
        </div>
        <p id="seq-job-offer-help" className="mt-1.5 text-xs text-[var(--muted-foreground)]">
          Si vous liez une offre, les placeholders &#123;&#123;jobTitle&#125;&#125; et &#123;&#123;companyName&#125;&#125; seront remplacés par le titre et l&apos;entreprise de cette offre dans les emails.
        </p>
      </div>

      <Card className="mb-6 rounded-xl border-[var(--primary)]/20 bg-[var(--primary)]/5">
        <CardContent className="flex gap-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10">
            <HelpCircle className="h-5 w-5 text-[var(--primary)]" aria-hidden />
          </div>
          <div className="min-w-0 flex-1 text-sm text-[var(--muted-foreground)]">
            <p className="font-medium text-[var(--foreground)]">Placeholders disponibles</p>
            <p className="mt-1">
              Dans l&apos;objet et le corps des étapes, vous pouvez utiliser : <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;firstName&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;lastName&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;jobTitle&#125;&#125;</code>, <code className="rounded bg-[var(--muted)] px-1">&#123;&#123;companyName&#125;&#125;</code>. Ils seront remplacés par les données du candidat et de l&apos;offre liée. Un lien de désinscription est ajouté automatiquement en pied d&apos;email.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-xl border-[var(--border)]">
          <CardHeader className="pb-2">
            <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <ListOrdered className="h-4 w-4" />
              Étapes ({seq.steps.length})
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Délai en jours après l&apos;étape précédente. Étape 1 = premier email (souvent J+0). Les placeholders sont remplacés à l&apos;envoi.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {seq.steps.length === 0 && !addStepOpen && (
              <p className="text-sm text-[var(--muted-foreground)]">
                Aucune étape. Ajoutez au moins une étape (ex. email de prise de contact à J+0, puis relance à J+3 ou J+7).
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
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4 space-y-4">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Nouvelle étape — ordre {seq.steps.length + 1}
                </p>
                <div>
                  <Label htmlFor="step-delay" className="text-xs">Délai (jours après l&apos;étape précédente)</Label>
                  <Input
                    id="step-delay"
                    type="number"
                    min={0}
                    value={newStepDelayDays}
                    onChange={(e) => setNewStepDelayDays(parseInt(e.target.value, 10) || 0)}
                    className="mt-1 h-9 w-24 rounded-lg"
                  />
                </div>
                <div>
                  <Label htmlFor="step-subject" className="text-xs">Objet de l&apos;email *</Label>
                  <Input
                    id="step-subject"
                    type="text"
                    placeholder="Ex. Votre candidature — {{companyName}}"
                    value={newStepSubject}
                    onChange={(e) => setNewStepSubject(e.target.value)}
                    className="mt-1 rounded-lg"
                  />
                </div>
                <div>
                  <Label htmlFor="step-body" className="text-xs">Corps du message * (placeholders autorisés)</Label>
                  <Textarea
                    id="step-body"
                    placeholder="Bonjour {{firstName}}, ..."
                    value={newStepBody}
                    onChange={(e) => setNewStepBody(e.target.value)}
                    rows={4}
                    className="mt-1 rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={addStep} disabled={savingStep}>
                    {savingStep ? "Ajout…" : "Ajouter l'étape"}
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
              Les destinataires sont ajoutés depuis la fiche candidat : <strong>Séquences</strong> → « Ajouter à une séquence » → choisir cette séquence.
            </p>
          </CardHeader>
          <CardContent>
            {recipientsLoading ? (
              <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
            ) : recipients.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                Aucun destinataire. Sur un <Link href="/dashboard/search" className="text-[var(--primary)] underline">profil candidat</Link>, cliquez sur <strong>Séquences</strong> → « Ajouter à une séquence » et choisissez « {seq.name} ». Les emails seront envoyés automatiquement selon les délais des étapes.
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
