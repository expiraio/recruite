"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { MessageSquare, Heart, UserPlus, Mail, Phone, Sparkles, Copy, Check, CreditCard, Share2, Users } from "lucide-react";
import { dispatchFavoriteChange } from "@/components/dashboard/CandidateProfileSidebar";

export function CandidateProfileActions({
  candidateId,
  candidateUserId,
  candidateFirstName = "",
  candidateLastName,
  candidateTitle,
  initialRevealed = null,
}: {
  candidateId: string;
  candidateUserId?: string | null;
  candidateFirstName?: string | null;
  candidateLastName?: string | null;
  candidateTitle?: string | null;
  initialRevealed?: { email: string; phone: string | null } | null;
}) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [loadingFav, setLoadingFav] = useState(false);
  const [revealed, setRevealed] = useState<{ email: string; phone: string | null } | null>(initialRevealed ?? null);
  const [loadingReveal, setLoadingReveal] = useState(false);
  const [usage, setUsage] = useState<{ contactsUsedThisMonth: number; monthlyContactLimit: number | null } | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<"none" | "pending" | "accepted" | "declined">("none");
  const [sendingRequest, setSendingRequest] = useState(false);
  const [connectionModalOpen, setConnectionModalOpen] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [messageAiOpen, setMessageAiOpen] = useState(false);
  const [messageAiIntent, setMessageAiIntent] = useState<"outreach" | "followUp">("outreach");
  const [messageAiRole, setMessageAiRole] = useState("");
  const [messageAiCompany, setMessageAiCompany] = useState("");
  const [messageAiContext, setMessageAiContext] = useState("");
  const [messageAiLoading, setMessageAiLoading] = useState(false);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [messageCopied, setMessageCopied] = useState(false);
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);
  const [shareLinkOpen, setShareLinkOpen] = useState(false);
  const [shareLinkExpiresDays, setShareLinkExpiresDays] = useState(14);
  const [shareLinkCreating, setShareLinkCreating] = useState(false);
  const [shareLinkUrl, setShareLinkUrl] = useState<string | null>(null);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [poolDialogOpen, setPoolDialogOpen] = useState(false);
  const [poolsForCandidate, setPoolsForCandidate] = useState<{ id: string; name: string; memberCount: number }[]>([]);
  const [candidatePoolIds, setCandidatePoolIds] = useState<string[]>([]);
  const [poolDialogLoading, setPoolDialogLoading] = useState(false);
  const [addingToPoolId, setAddingToPoolId] = useState<string | null>(null);
  const [sequenceDialogOpen, setSequenceDialogOpen] = useState(false);
  const [sequencesForCandidate, setSequencesForCandidate] = useState<{ id: string; name: string; stepCount: number; recipientCount: number }[]>([]);
  const [sequenceDialogLoading, setSequenceDialogLoading] = useState(false);
  const [addingToSequenceId, setAddingToSequenceId] = useState<string | null>(null);

  function copyToClipboard(value: string, field: "email" | "phone") {
    navigator.clipboard.writeText(value).then(() => {
      setCopiedField(field);
      toast.success("Copié dans le presse-papier");
      setTimeout(() => setCopiedField(null), 2000);
    });
  }

  useEffect(() => {
    fetch(`/api/recruiters/candidates/${candidateId}/connection-status`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.status) setConnectionStatus(data.status);
      });
  }, [candidateId]);

  useEffect(() => {
    fetch("/api/recruiters/favorites?ids=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.candidateIds?.includes(candidateId)) setIsFavorite(true);
      });
    fetch("/api/recruiters/usage")
      .then((r) => (r.ok ? r.json() : null))
      .then(setUsage);
  }, [candidateId]);

  useEffect(() => {
    if (!poolDialogOpen) return;
    setPoolDialogLoading(true);
    Promise.all([
      fetch("/api/recruiters/talent-pools").then((r) => (r.ok ? r.json() : [])),
      fetch(`/api/recruiters/candidates/${candidateId}/talent-pools`).then((r) => (r.ok ? r.json() : { poolIds: [] })),
    ])
      .then(([pools, data]) => {
        setPoolsForCandidate(Array.isArray(pools) ? pools : []);
        setCandidatePoolIds(Array.isArray(data?.poolIds) ? data.poolIds : []);
      })
      .finally(() => setPoolDialogLoading(false));
  }, [poolDialogOpen, candidateId]);

  useEffect(() => {
    if (!sequenceDialogOpen) return;
    setSequenceDialogLoading(true);
    fetch("/api/recruiters/outreach-sequences")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSequencesForCandidate(Array.isArray(data) ? data : []))
      .finally(() => setSequenceDialogLoading(false));
  }, [sequenceDialogOpen]);

  async function addCandidateToSequence(sequenceId: string) {
    setAddingToSequenceId(sequenceId);
    try {
      const res = await fetch(`/api/recruiters/outreach-sequences/${sequenceId}/recipients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      if (res.ok) {
        toast.success("Candidat ajouté à la séquence");
        setSequenceDialogOpen(false);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error === "Candidate already in this sequence" ? "Déjà dans cette séquence" : data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingToSequenceId(null);
    }
  }

  async function addCandidateToPool(poolId: string) {
    setAddingToPoolId(poolId);
    try {
      const res = await fetch(`/api/recruiters/talent-pools/${poolId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      if (res.ok) {
        setCandidatePoolIds((prev) => (prev.includes(poolId) ? prev : [...prev, poolId]));
        toast.success("Candidat ajouté au vivier");
      } else {
        toast.error("Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setAddingToPoolId(null);
    }
  }

  async function toggleFavorite() {
    if (isFavorite && !confirm("Retirer ce candidat des favoris ?")) return;
    setLoadingFav(true);
    if (isFavorite) {
      const res = await fetch(`/api/recruiters/favorites/${candidateId}`, { method: "DELETE" });
      if (res.ok) {
        setIsFavorite(false);
        dispatchFavoriteChange(candidateId);
      }
    } else {
      const res = await fetch(`/api/recruiters/favorites/${candidateId}`, { method: "POST" });
      if (res.ok) {
        setIsFavorite(true);
        dispatchFavoriteChange(candidateId);
      }
    }
    setLoadingFav(false);
  }


  async function sendConnectionRequest() {
    setSendingRequest(true);
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/connection-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: connectionMessage.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setConnectionStatus("pending");
        setConnectionModalOpen(false);
        setConnectionMessage("");
        toast.success("Demande envoyée");
      } else {
        toast.error(data.error ?? "Impossible d’envoyer la demande.");
      }
    } finally {
      setSendingRequest(false);
    }
  }

  async function revealContact() {
    if (revealed) return;
    setLoadingReveal(true);
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/reveal-contact`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setRevealed({ email: data.email ?? "", phone: data.phone ?? null });
      else toast.error(data.error ?? "Impossible de révéler le contact.");
    } finally {
      setLoadingReveal(false);
    }
  }

  const limitReached = usage && usage.monthlyContactLimit != null && usage.contactsUsedThisMonth >= usage.monthlyContactLimit;

  async function generateMessageAi() {
    setMessageAiLoading(true);
    setGeneratedMessage(null);
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: messageAiIntent,
          role: messageAiRole.trim() || undefined,
          companyName: messageAiCompany.trim() || undefined,
          recruiterContext: messageAiContext.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Génération indisponible. Vérifiez que l'assistant IA est configuré.");
        return;
      }
      if (data.message) setGeneratedMessage(data.message);
      else toast.error("Aucun message généré.");
    } finally {
      setMessageAiLoading(false);
    }
  }

  function copyGeneratedMessage() {
    if (!generatedMessage) return;
    navigator.clipboard.writeText(generatedMessage).then(() => {
      setMessageCopied(true);
      toast.success("Message copié.");
      setTimeout(() => setMessageCopied(false), 2000);
    });
  }

  return (
    <div className="mt-6 space-y-4">
      {/* Card: Connection + primary actions */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-[0_0_0_1px_rgba(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.06)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          {connectionStatus === "accepted" && (
            <>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden />
                Connecté
              </span>
              {candidateUserId && (
                <Button asChild size="sm" className="gap-2 rounded-full">
                  <Link href={`/dashboard/messages?with=${encodeURIComponent(candidateUserId)}`}>
                    <MessageSquare className="h-4 w-4" />
                    Envoyer un message
                  </Link>
                </Button>
              )}
            </>
          )}
          {connectionStatus === "pending" && (
            <span className="text-sm text-[var(--muted-foreground)]">Demande envoyée · En attente de réponse</span>
          )}
          {connectionStatus === "none" && (
            <>
              <Button type="button" variant="default" size="sm" onClick={() => setConnectionModalOpen(true)} disabled={sendingRequest} className="gap-2 rounded-full">
                <UserPlus className="h-4 w-4" />
                {sendingRequest ? "…" : "Demander à se connecter"}
              </Button>
              <Dialog open={connectionModalOpen} onOpenChange={setConnectionModalOpen} title="Demande de connexion">
                <div className="space-y-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Un message optionnel accompagnera votre demande (comme sur LinkedIn).
                  </p>
                  <div>
                    <Label htmlFor="connection-msg" className="text-sm font-medium">Message (optionnel)</Label>
                    <textarea
                      id="connection-msg"
                      value={connectionMessage}
                      onChange={(e) => setConnectionMessage(e.target.value)}
                      placeholder="Ex. : Bonjour, votre profil nous intéresse pour un poste…"
                      className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm min-h-[80px] focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      maxLength={500}
                      rows={3}
                    />
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">{connectionMessage.length}/500</p>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setConnectionModalOpen(false)} className="rounded-full">Annuler</Button>
                    <Button type="button" onClick={sendConnectionRequest} disabled={sendingRequest} className="rounded-full">
                      {sendingRequest ? "Envoi…" : "Envoyer la demande"}
                    </Button>
                  </div>
                </div>
              </Dialog>
            </>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={toggleFavorite} disabled={loadingFav} className={`gap-2 rounded-full ${isFavorite ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400" : ""}`}>
              <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
              {isFavorite ? "Favori" : "Favoris"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPoolDialogOpen(true)}
              className="gap-2 rounded-full"
            >
              <Users className="h-4 w-4" />
              Viviers
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSequenceDialogOpen(true)}
              className="gap-2 rounded-full"
            >
              <Mail className="h-4 w-4" />
              Séquences
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => { setMessageAiOpen(true); setGeneratedMessage(null); }}
              className="gap-2 rounded-full"
            >
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              Message IA
            </Button>
          </div>
        </div>

        {/* Contact révélé or Révéler + Crédits */}
        <div className="px-4 py-4">
          {revealed ? (
            <>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                <Sparkles className="h-4 w-4" />
                Contact révélé
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-md bg-white/80 py-2 pl-3 pr-2 dark:bg-[var(--card)]">
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                    <a href={`mailto:${revealed.email}`} className="truncate text-[var(--foreground)] hover:underline">{revealed.email}</a>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 rounded-full"
                    onClick={() => copyToClipboard(revealed.email, "email")}
                  >
                    {copiedField === "email" ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                {revealed.phone && (
                  <div className="flex items-center justify-between gap-3 rounded-md bg-white/80 py-2 pl-3 pr-2 dark:bg-[var(--card)]">
                    <span className="flex min-w-0 items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                      <a href={`tel:${revealed.phone}`} className="text-[var(--foreground)] hover:underline">{revealed.phone}</a>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-full"
                      onClick={() => copyToClipboard(revealed.phone!, "phone")}
                    >
                      {copiedField === "phone" ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                )}
              </div>
            </div>
            {usage && usage.monthlyContactLimit != null && (
              <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                <CreditCard className="mr-1 inline h-3.5 w-3.5" />
                {usage.contactsUsedThisMonth} / {usage.monthlyContactLimit} crédits utilisés ce mois
              </p>
            )}
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                size="sm"
                onClick={revealContact}
                disabled={loadingReveal || limitReached === true}
                className="gap-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary)]/90"
              >
                {loadingReveal ? "…" : limitReached ? "Limite de crédits atteinte" : "Révéler le contact"}
              </Button>
              {usage && usage.monthlyContactLimit != null && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>
                    <strong className="font-semibold text-[var(--foreground)]">{usage.contactsUsedThisMonth}</strong>
                    {" / "}
                    {usage.monthlyContactLimit} crédits ce mois
                  </span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      <Dialog open={poolDialogOpen} onOpenChange={setPoolDialogOpen} title="Ajouter à un vivier">
        <div className="space-y-3">
          <p className="text-sm text-[var(--muted-foreground)]">
            Ce candidat sera ajouté aux viviers que vous sélectionnez. Créez des viviers depuis la page Viviers.
          </p>
          {poolDialogLoading ? (
            <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
          ) : poolsForCandidate.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              Vous n&apos;avez pas encore de vivier. <Link href="/dashboard/talent-pools" className="text-[var(--primary)] underline">Créer un vivier</Link>
            </p>
          ) : (
            <ul className="space-y-2">
              {poolsForCandidate.map((pool) => {
                const isInPool = candidatePoolIds.includes(pool.id);
                return (
                  <li key={pool.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)]/50 px-3 py-2 text-sm">
                    <span className="font-medium">{pool.name}</span>
                    <span className="text-[var(--muted-foreground)]">({pool.memberCount} candidat{pool.memberCount !== 1 ? "s" : ""})</span>
                    {isInPool ? (
                      <span className="text-xs text-[var(--muted-foreground)]">Déjà dans ce vivier</span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addCandidateToPool(pool.id)}
                        disabled={addingToPoolId === pool.id}
                      >
                        {addingToPoolId === pool.id ? "Ajout…" : "Ajouter"}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setPoolDialogOpen(false)}>Fermer</Button>
            {poolsForCandidate.length > 0 && (
              <Button asChild type="button" className="ml-2">
                <Link href="/dashboard/talent-pools">Voir mes viviers</Link>
              </Button>
            )}
          </div>
        </div>
      </Dialog>
      <Dialog open={sequenceDialogOpen} onOpenChange={setSequenceDialogOpen} title="Ajouter à une séquence d'outreach">
        <div className="space-y-3">
          <p className="text-sm text-[var(--muted-foreground)]">
            Ce candidat recevra les emails de la séquence (étape 1, puis relances selon le délai configuré). Créez des séquences depuis la page Séquences d&apos;outreach.
          </p>
          {sequenceDialogLoading ? (
            <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
          ) : sequencesForCandidate.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              Vous n&apos;avez pas encore de séquence. <Link href="/dashboard/outreach-sequences" className="text-[var(--primary)] underline">Créer une séquence</Link>
            </p>
          ) : (
            <ul className="space-y-2">
              {sequencesForCandidate.map((seq) => (
                <li key={seq.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)]/50 px-3 py-2 text-sm">
                  <span className="font-medium">{seq.name}</span>
                  <span className="text-[var(--muted-foreground)]">
                    {seq.stepCount} étape(s) · {seq.recipientCount} dest.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addCandidateToSequence(seq.id)}
                    disabled={addingToSequenceId === seq.id}
                  >
                    {addingToSequenceId === seq.id ? "Ajout…" : "Ajouter"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setSequenceDialogOpen(false)}>Fermer</Button>
            {sequencesForCandidate.length > 0 && (
              <Button asChild type="button" className="ml-2">
                <Link href="/dashboard/outreach-sequences">Voir mes séquences</Link>
              </Button>
            )}
          </div>
        </div>
      </Dialog>
      <Dialog open={messageAiOpen} onOpenChange={setMessageAiOpen} title="Générer un message avec l'IA">
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-[var(--foreground)]">Type de message</Label>
              <select
                value={messageAiIntent}
                onChange={(e) => setMessageAiIntent(e.target.value as "outreach" | "followUp")}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                <option value="outreach">Prise de contact</option>
                <option value="followUp">Relance</option>
              </select>
            </div>
            <div>
              <Label className="text-sm font-medium text-[var(--foreground)]">Poste (optionnel)</Label>
              <input
                type="text"
                value={messageAiRole}
                onChange={(e) => setMessageAiRole(e.target.value)}
                placeholder="Ex. Développeur Senior React"
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-[var(--foreground)]">Entreprise (optionnel)</Label>
              <input
                type="text"
                value={messageAiCompany}
                onChange={(e) => setMessageAiCompany(e.target.value)}
                placeholder="Ex. Ma Société SAS"
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-[var(--foreground)]">Contexte (optionnel)</Label>
              <textarea
                value={messageAiContext}
                onChange={(e) => setMessageAiContext(e.target.value)}
                placeholder="Ex. Nous avons un poste en télétravail…"
                rows={2}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              />
            </div>
            {!generatedMessage ? (
              <Button
                type="button"
                onClick={() => void generateMessageAi()}
                disabled={messageAiLoading}
                className="w-full gap-2 rounded-full"
              >
                {messageAiLoading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {messageAiLoading ? "Génération…" : "Générer le message"}
              </Button>
            ) : (
              <>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-4">
                  <p className="whitespace-pre-wrap text-sm text-[var(--foreground)]">{generatedMessage}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={copyGeneratedMessage} className="gap-2 rounded-full" size="sm">
                    {messageCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {messageCopied ? "Copié" : "Copier"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setGeneratedMessage(null)} className="rounded-full">
                    Régénérer
                  </Button>
                </div>
              </>
            )}
          </div>
        </Dialog>
      <Dialog open={shareLinkOpen} onOpenChange={(open) => { setShareLinkOpen(open); if (!open) setShareLinkUrl(null); }} title="Lien de partage">
          <div className="space-y-4">
            <p className="text-sm text-[var(--muted-foreground)]">
              Créez un lien sécurisé pour partager ce profil (manager, externe). Le lien donne accès à une version lecture seule et expire après la durée choisie.
            </p>
            {!shareLinkUrl ? (
              <>
                <div>
                  <Label className="text-sm font-medium text-[var(--foreground)]">Validité du lien</Label>
                  <select
                    value={shareLinkExpiresDays}
                    onChange={(e) => setShareLinkExpiresDays(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                  >
                    <option value={7}>7 jours</option>
                    <option value={14}>14 jours</option>
                    <option value={30}>30 jours</option>
                    <option value={90}>90 jours</option>
                  </select>
                </div>
                <Button
                  type="button"
                  onClick={async () => {
                    setShareLinkCreating(true);
                    try {
                      const res = await fetch(`/api/recruiters/candidates/${candidateId}/share-link`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ expiresInDays: shareLinkExpiresDays }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (res.ok && data.url) {
                        const fullUrl = data.url.startsWith("http") ? data.url : `${typeof window !== "undefined" ? window.location.origin : ""}${data.url}`;
                        setShareLinkUrl(fullUrl);
                        toast.success("Lien créé");
                      } else toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
                    } finally {
                      setShareLinkCreating(false);
                    }
                  }}
                  disabled={shareLinkCreating}
                  className="w-full gap-2 rounded-full"
                >
                  {shareLinkCreating ? "Création…" : "Créer le lien"}
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                  <input type="text" readOnly value={shareLinkUrl} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(shareLinkUrl).then(() => {
                        setShareLinkCopied(true);
                        toast.success("Lien copié");
                        setTimeout(() => setShareLinkCopied(false), 2000);
                      });
                    }}
                  >
                    {shareLinkCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {shareLinkCopied ? "Copié" : "Copier"}
                  </Button>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setShareLinkUrl(null)} className="rounded-full">
                  Créer un autre lien
                </Button>
              </>
            )}
          </div>
        </Dialog>
    </div>
  );
}
