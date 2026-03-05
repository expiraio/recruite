"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Building2, ChevronRight, Calendar, Video, Upload, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";

type AppItem = {
  id: string;
  status: string;
  pipelineStage: string | null;
  createdAt: string;
  npsResponses?: { id: string }[];
  jobOffer: {
    id: string;
    title: string;
    location: string | null;
    status: string;
    company: { id?: string; companyName: string; logoUrl?: string | null } | null;
  };
};

const PIPELINE_STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionné",
  interview: "Entretien prévu",
  offer: "Offre reçue",
  hired: "Embauché",
  rejected: "Refusé",
};

/** Prochaine étape / message pour le candidat selon l'étape actuelle (portail candidat). */
const NEXT_STEP_BY_STAGE: Record<string, string> = {
  viewed: "Votre dossier est en cours d'examen. L'équipe recrutement vous recontactera si votre profil correspond au poste.",
  shortlisted: "Vous avez été présélectionné. Vous serez prochainement contacté pour organiser un échange.",
  interview: "Préparez votre entretien. Consultez l'offre et votre profil pour anticiper les questions.",
  offer: "Examinez l'offre reçue et répondez à l'équipe recrutement dans les délais indiqués.",
  hired: "Félicitations ! Bienvenue dans l'équipe.",
  rejected: "Nous vous remercions pour votre intérêt. Nous vous encourageons à consulter nos autres offres.",
};

function NpsSurveyBlock({
  applicationId,
  onSubmit,
}: {
  applicationId: string;
  onSubmit: (applicationId: string, score: number, comment: string) => Promise<boolean>;
}) {
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (score === null) return;
    setSubmitting(true);
    const ok = await onSubmit(applicationId, score, comment);
    setSubmitting(false);
    if (ok) {
      setScore(null);
      setComment("");
    }
  };

  return (
    <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 px-3 py-2">
      <p className="text-xs font-medium text-[var(--foreground)]">
        Comment s&apos;est passée votre expérience ? (NPS 0-10)
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setScore(n)}
            disabled={submitting}
            className={`h-7 w-7 rounded text-xs font-medium transition-colors ${
              score === n
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]/80"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <textarea
        placeholder="Commentaire (optionnel)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        disabled={submitting}
        maxLength={2000}
        className="mt-1.5 w-full resize-none rounded border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs placeholder:text-[var(--muted-foreground)] disabled:opacity-50"
        rows={2}
      />
      <Button
        type="button"
        size="sm"
        className="mt-1.5 h-7 text-xs"
        disabled={score === null || submitting}
        onClick={handleSubmit}
      >
        {submitting ? "Envoi…" : "Envoyer"}
      </Button>
    </div>
  );
}

function BookSlotDialog({
  applicationId,
  jobOfferTitle,
  open,
  onOpenChange,
  onBooked,
}: {
  applicationId: string;
  jobOfferTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBooked: () => void;
}) {
  const [slots, setSlots] = useState<Array<{ id: string; startAt: string; endAt: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !applicationId) return;
    setLoading(true);
    setSlots([]);
    fetch(`/api/candidates/applications/${applicationId}/available-slots?days=14`)
      .then((r) => (r.ok ? r.json() : { slots: [] }))
      .then((data) => setSlots(Array.isArray(data.slots) ? data.slots : []))
      .catch(() => {
        setSlots([]);
        toast.error("Impossible de charger les créneaux");
      })
      .finally(() => setLoading(false));
  }, [open, applicationId]);

  async function bookSlot(slotId: string) {
    setBookingId(slotId);
    try {
      const res = await fetch(`/api/candidates/applications/${applicationId}/book-slot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.interview) {
        toast.success(`Entretien planifié le ${new Date(data.interview.scheduledAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`);
        onBooked();
        onOpenChange(false);
      } else {
        toast.error(data.error ?? "Ce créneau n'est plus disponible");
      }
    } finally {
      setBookingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Choisir un créneau">
      <div className="p-4">
        <p className="text-sm text-[var(--muted-foreground)]">{jobOfferTitle}</p>
        {loading ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Chargement des créneaux…</p>
        ) : slots.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Aucun créneau disponible pour les 14 prochains jours. L&apos;entreprise en ajoutera peut-être bientôt.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {slots.map((s) => (
              <li key={s.id}>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  disabled={bookingId !== null}
                  onClick={() => bookSlot(s.id)}
                >
                  {bookingId === s.id ? "Réservation…" : new Date(s.startAt).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} → {new Date(s.endAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

type AsyncVideoQuestionItem = {
  id: string;
  questionText: string;
  displayOrder: number;
  maxDurationSeconds: number | null;
  response: { videoFileUrl: string; durationSeconds: number | null; submittedAt: string } | null;
};

function AsyncVideoDialog({
  applicationId,
  jobOfferTitle,
  open,
  onOpenChange,
  onResponseSent,
}: {
  applicationId: string;
  jobOfferTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onResponseSent?: () => void;
}) {
  const [questions, setQuestions] = useState<AsyncVideoQuestionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingQuestionId, setUploadingQuestionId] = useState<string | null>(null);
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const [recorderRef, setRecorderRef] = useState<{ recorder: MediaRecorder; stream: MediaStream; questionId: string; maxSec: number | null } | null>(null);

  useEffect(() => {
    if (!open || !applicationId) {
      setQuestions([]);
      return;
    }
    setLoading(true);
    fetch(`/api/candidates/applications/${applicationId}/async-video-questions`)
      .then((r) => (r.ok ? r.json() : { questions: [] }))
      .then((data) => setQuestions(Array.isArray(data.questions) ? data.questions : []))
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, [open, applicationId]);

  const handleFileUpload = useCallback(
    async (questionId: string, file: File, durationSeconds?: number) => {
      setUploadingQuestionId(questionId);
      try {
        const form = new FormData();
        form.set("file", file);
        if (durationSeconds != null && durationSeconds > 0) form.set("durationSeconds", String(durationSeconds));
        const res = await fetch(
          `/api/candidates/applications/${applicationId}/async-video-questions/${questionId}/upload`,
          { method: "POST", body: form }
        );
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setQuestions((prev) =>
            prev.map((q) =>
              q.id === questionId
                ? {
                    ...q,
                    response: {
                      videoFileUrl: data.videoFileUrl,
                      durationSeconds: data.durationSeconds ?? null,
                      submittedAt: data.submittedAt ?? new Date().toISOString(),
                    },
                  }
                : q
            )
          );
          toast.success("Vidéo envoyée");
          onResponseSent?.();
        } else {
          toast.error(data.error ?? "Erreur lors de l'envoi");
        }
      } finally {
        setUploadingQuestionId(null);
      }
    },
    [applicationId, onResponseSent]
  );

  const startRecording = useCallback(
    async (questionId: string, maxDurationSeconds: number | null) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          setRecordingQuestionId(null);
          setRecorderRef(null);
          if (chunks.length === 0) {
            toast.error("Aucune vidéo enregistrée");
            return;
          }
          const blob = new Blob(chunks, { type: "video/webm" });
          const file = new File([blob], "response.webm", { type: "video/webm" });
          await handleFileUpload(questionId, file);
        };
        recorder.start(1000);
        setRecordingQuestionId(questionId);
        setRecorderRef({ recorder, stream, questionId, maxSec: maxDurationSeconds });
      } catch {
        toast.error("Accès caméra/micro refusé ou indisponible");
        setRecordingQuestionId(null);
      }
    },
    [handleFileUpload]
  );

  const stopRecording = useCallback(() => {
    if (recorderRef) {
      recorderRef.recorder.stop();
    }
  }, [recorderRef]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Questions vidéo">
      <div className="p-4 max-h-[70vh] overflow-y-auto">
        <p className="text-sm text-[var(--muted-foreground)]">{jobOfferTitle}</p>
        {loading ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Chargement…</p>
        ) : questions.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Cette offre n&apos;a pas de questions vidéo.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {questions.map((q) => (
              <li key={q.id} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <p className="font-medium text-[var(--foreground)]">{q.questionText}</p>
                {q.maxDurationSeconds != null && (
                  <p className="text-xs text-[var(--muted-foreground)]">Durée max : {q.maxDurationSeconds}s</p>
                )}
                {q.response ? (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--status-success)]">
                    <CheckCircle className="h-4 w-4" />
                    Réponse envoyée le {new Date(q.response.submittedAt).toLocaleString("fr-FR")}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-background px-3 py-1.5 text-sm hover:bg-[var(--muted)]/30">
                      <Upload className="h-3.5 w-3.5" />
                      Choisir un fichier
                      <input
                        type="file"
                        accept="video/webm,video/mp4,video/quicktime,video/*"
                        className="sr-only"
                        disabled={!!uploadingQuestionId}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFileUpload(q.id, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {recordingQuestionId === q.id ? (
                      <Button type="button" variant="destructive" size="sm" onClick={stopRecording}>
                        Arrêter l&apos;enregistrement
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startRecording(q.id, q.maxDurationSeconds)}
                        disabled={!!recordingQuestionId || !!uploadingQuestionId}
                      >
                        <Video className="h-3.5 w-3.5" />
                        Enregistrer
                      </Button>
                    )}
                    {uploadingQuestionId === q.id && <span className="text-xs text-[var(--muted-foreground)]">Envoi…</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

export function MyApplicationsList({
  className = "",
  defaultFilter = "all",
}: {
  className?: string;
  defaultFilter?: "all" | "applied" | "saved";
}) {
  const [list, setList] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "applied" | "saved">(defaultFilter);
  const [bookSlotApp, setBookSlotApp] = useState<{ id: string; jobOfferTitle: string } | null>(null);
  const [videoDialogApp, setVideoDialogApp] = useState<{ id: string; jobOfferTitle: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/candidates/job-offers/applications")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!cancelled) setList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) {
          setList([]);
          toast.error("Impossible de charger les candidatures");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return list;
    return list.filter((a) => a.status === filter);
  }, [list, filter]);

  const appliedCount = list.filter((a) => a.status === "applied").length;
  const savedCount = list.filter((a) => a.status === "saved").length;

  const markNpsSubmitted = useCallback((applicationId: string) => {
    setList((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? { ...a, npsResponses: a.npsResponses?.length ? a.npsResponses : [{ id: "done" }] }
          : a
      )
    );
  }, []);

  const submitNps = useCallback(
    async (applicationId: string, score: number, comment: string) => {
      const res = await fetch(`/api/candidates/applications/${applicationId}/nps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, comment: comment.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur lors de l'envoi");
        return false;
      }
      toast.success("Merci pour votre avis !");
      markNpsSubmitted(applicationId);
      return true;
    },
    [markNpsSubmitted]
  );

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="h-10 w-48 animate-pulse rounded bg-muted" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <Card className={`overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] ${className}`}>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
            <Briefcase className="h-7 w-7 text-[var(--muted-foreground)]" />
          </div>
          <p className="mt-4 font-medium text-[var(--foreground)]">Aucune candidature pour le moment</p>
          <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
            Enregistrez des offres ou postulez pour les retrouver ici.
          </p>
          <Button asChild className="mt-4 rounded-full" size="sm">
            <Link href="/dashboard/jobs">Voir les offres</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted-foreground)]">
          {list.length} candidature{list.length > 1 ? "s" : ""} au total
          {appliedCount > 0 && ` · ${appliedCount} postulée${appliedCount > 1 ? "s" : ""}`}
          {savedCount > 0 && ` · ${savedCount} enregistrée${savedCount > 1 ? "s" : ""}`}
        </p>
        <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-muted/50 text-sm">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "all" ? "bg-[var(--secondary)] text-[var(--primary)] shadow-sm" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            Toutes
          </button>
          <button
            type="button"
            onClick={() => setFilter("applied")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            Postulées
          </button>
          <button
            type="button"
            onClick={() => setFilter("saved")}
            className={`rounded-md px-3 py-1.5 font-medium ${filter === "saved" ? "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)] shadow-sm" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
          >
            Enregistrées
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
              <Briefcase className="h-6 w-6 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-3 font-medium text-[var(--foreground)]">
              {filter === "saved"
                ? "Aucune offre enregistrée"
                : filter === "applied"
                  ? "Aucune candidature envoyée"
                  : "Aucune candidature dans cette catégorie"}
            </p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {filter === "saved"
                ? "Enregistrez des offres pour les retrouver ici et postuler plus tard."
                : "Les offres que vous postulez ou enregistrez apparaîtront ici."}
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
              <Link href="/dashboard/jobs">Parcourir les offres</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {filtered.map((app) => (
            <li key={app.id}>
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 gap-3">
                      {app.jobOffer.company && (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]/50">
                          {app.jobOffer.company.logoUrl ? (
                            app.jobOffer.company.logoUrl.startsWith("/") ? (
                              <Image
                                src={app.jobOffer.company.logoUrl}
                                alt=""
                                width={40}
                                height={40}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element -- external logo URL
                              <img
                                src={app.jobOffer.company.logoUrl}
                                alt=""
                                className="h-full w-full object-contain"
                                width={40}
                                height={40}
                              />
                            )
                          ) : (
                            <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/jobs/${app.jobOffer.id}`}
                          className="font-semibold text-[var(--foreground)] hover:text-[var(--primary)] block"
                        >
                          {app.jobOffer.title}
                        </Link>
                        {app.jobOffer.company && (
                          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                            {app.jobOffer.company.id ? (
                              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <Link
                                  href={`/dashboard/companies/${app.jobOffer.company.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-medium text-[var(--primary)] hover:underline"
                                >
                                  {app.jobOffer.company.companyName}
                                </Link>
                                <Link
                                  href={`/dashboard/jobs?companyId=${encodeURIComponent(app.jobOffer.company.id)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-xs text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline"
                                >
                                  Voir les offres
                                </Link>
                              </span>
                            ) : (
                              app.jobOffer.company.companyName
                            )}
                          </p>
                        )}
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                        {app.status === "applied" ? "Candidature envoyée" : "Enregistrée"} le{" "}
                        {new Date(app.createdAt).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                        {app.pipelineStage && app.status === "applied" && (
                          <> · <span className="font-medium text-[var(--foreground)]">{PIPELINE_STAGE_LABELS[app.pipelineStage] ?? app.pipelineStage}</span></>
                        )}
                      </p>
                      {app.status === "applied" && (() => {
                        const stage = app.pipelineStage ?? "viewed";
                        const nextStep = NEXT_STEP_BY_STAGE[stage] ?? NEXT_STEP_BY_STAGE.viewed;
                        const canBookSlot = (stage === "shortlisted" || stage === "interview");
                        return nextStep || canBookSlot ? (
                          <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                            <p className="text-xs font-medium text-[var(--foreground)]">Prochaine étape</p>
                            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{nextStep}</p>
                            {canBookSlot && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-2 gap-1.5"
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setBookSlotApp({ id: app.id, jobOfferTitle: app.jobOffer.title }); }}
                              >
                                <Calendar className="h-3.5 w-3.5" />
                                Choisir un créneau d&apos;entretien
                              </Button>
                            )}
                          </div>
                        ) : null;
                      })()}
                      {app.status === "applied" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2 gap-1.5"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setVideoDialogApp({ id: app.id, jobOfferTitle: app.jobOffer.title }); }}
                        >
                          <Video className="h-3.5 w-3.5" />
                          Questions vidéo
                        </Button>
                      )}
                      {(app.status === "applied" &&
                        (app.pipelineStage === "rejected" || app.pipelineStage === "hired") &&
                        (!app.npsResponses || app.npsResponses.length === 0)) ? (
                        <NpsSurveyBlock applicationId={app.id} onSubmit={submitNps} />
                      ) : app.status === "applied" &&
                        (app.pipelineStage === "rejected" || app.pipelineStage === "hired") &&
                        app.npsResponses?.length ? (
                        <p className="mt-2 text-xs text-[var(--muted-foreground)]">Merci pour votre avis.</p>
                      ) : null}
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/jobs/${app.jobOffer.id}`}
                      className="flex shrink-0 items-center gap-2 group/link"
                    >
                      {app.pipelineStage && app.status === "applied" && (
                        <span className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                          {PIPELINE_STAGE_LABELS[app.pipelineStage] ?? app.pipelineStage}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          app.status === "applied"
                            ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                            : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                        }`}
                      >
                        {app.status === "applied" ? "Postulé" : "Enregistré"}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] group-hover/link:text-[var(--primary)]" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {bookSlotApp && (
        <BookSlotDialog
          applicationId={bookSlotApp.id}
          jobOfferTitle={bookSlotApp.jobOfferTitle}
          open={!!bookSlotApp}
          onOpenChange={(open) => { if (!open) setBookSlotApp(null); }}
          onBooked={() => { setList((prev) => prev); }}
        />
      )}
      {videoDialogApp && (
        <AsyncVideoDialog
          applicationId={videoDialogApp.id}
          jobOfferTitle={videoDialogApp.jobOfferTitle}
          open={!!videoDialogApp}
          onOpenChange={(open) => { if (!open) setVideoDialogApp(null); }}
        />
      )}
    </div>
  );
}
