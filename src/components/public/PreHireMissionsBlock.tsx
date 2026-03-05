"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Code2 } from "lucide-react";
import { toast } from "sonner";

type Mission = {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  rewardCents: number;
  deadline: string | Date;
};

type Props = {
  offerId: string;
  missions: Mission[];
};

export function PreHireMissionsBlock({ offerId, missions }: Props) {
  const router = useRouter();
  const [isCandidate, setIsCandidate] = useState<boolean | null>(null);
  const [missionModal, setMissionModal] = useState<Mission | null>(null);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionByMissionId, setSubmissionByMissionId] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/users/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setIsCandidate(data?.role === "candidate" ? true : false))
      .catch(() => setIsCandidate(false));
  }, []);

  useEffect(() => {
    if (!missionModal || !isCandidate) return;
    fetch(`/api/candidates/missions/${missionModal.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.submission) {
          setContent(data.submission.content ?? "");
          setSubmissionByMissionId((prev) => ({ ...prev, [missionModal.id]: true }));
        } else {
          setContent("");
          setSubmissionByMissionId((prev) => ({ ...prev, [missionModal.id]: false }));
        }
      })
      .catch(() => setContent(""));
  }, [missionModal?.id, isCandidate]);

  async function handleSubmit() {
    if (!missionModal || !content.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/candidates/missions/${missionModal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("Rendu envoyé. Le recruteur pourra le consulter.");
        setMissionModal(null);
        setContent("");
        setSubmissionByMissionId((prev) => ({ ...prev, [missionModal.id]: true }));
        router.refresh();
      } else {
        toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!missions.length) return null;

  const loginUrl = `/login?callbackUrl=${encodeURIComponent(`/offres/${offerId}`)}`;
  const registerUrl = `/register?role=candidate&callbackUrl=${encodeURIComponent(`/offres/${offerId}`)}`;

  return (
    <>
      <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
        <CardContent className="p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
            <Code2 className="h-5 w-5 text-[var(--primary)]" />
            Mini-missions Pre-Hire
          </h2>
          <p className="mt-1 text-sm text-[var(--gray-600)]">
            Réalisez une mini-mission rémunérée pour candidater à ce poste.
          </p>
          <ul className="mt-4 space-y-3">
            {missions.map((mission) => {
              const deadline = new Date(mission.deadline);
              const isPastDeadline = new Date() > deadline;
              const hasSubmission = submissionByMissionId[mission.id];
              return (
                <li key={mission.id} className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                  <p className="font-medium text-[var(--foreground)]">{mission.title}</p>
                  <p className="mt-1 text-sm text-[var(--gray-600)] line-clamp-2">{mission.description}</p>
                  <p className="mt-2 text-xs text-[var(--gray-500)]">
                    Durée : {mission.estimatedHours} h · Rémunération : {(mission.rewardCents / 100).toFixed(0)} €
                    · Date limite : {deadline.toLocaleDateString("fr-FR")}
                  </p>
                  {isCandidate === true ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {hasSubmission ? (
                        <span className="text-sm text-[var(--muted-foreground)]">Rendu déjà envoyé.</span>
                      ) : isPastDeadline ? (
                        <span className="text-sm text-[var(--muted-foreground)]">Date limite dépassée.</span>
                      ) : (
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => setMissionModal(mission)}
                        >
                          <Code2 className="h-4 w-4" />
                          Commencer la mission
                        </Button>
                      )}
                    </div>
                  ) : isCandidate === false ? (
                    <p className="mt-2 text-xs text-[var(--primary)]">
                      <Link href={loginUrl} className="hover:underline">
                        Connectez-vous
                      </Link>
                      {" ou "}
                      <Link href={registerUrl} className="hover:underline">
                        créez un compte candidat
                      </Link>
                      {" pour participer aux missions."}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Dialog
        open={!!missionModal}
        onOpenChange={(open) => !open && setMissionModal(null)}
        title={missionModal ? `Rendu : ${missionModal.title}` : "Mission"}
        description="Décrivez votre approche, collez votre code ou un lien vers un dépôt, selon la mission."
      >
        {missionModal && (
          <div className="space-y-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Votre rendu (texte, code, lien…)"
              className="min-h-[160px] w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 font-mono text-sm"
              maxLength={50000}
              rows={6}
            />
            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={submitting || !content.trim()}>
                {submitting ? "Envoi…" : "Envoyer le rendu"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setMissionModal(null)}
                disabled={submitting}
              >
                Annuler
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
