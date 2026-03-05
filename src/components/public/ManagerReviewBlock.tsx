"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Users, Star } from "lucide-react";
import { toast } from "sonner";

type TeamMember = {
  id: string;
  name: string | null;
  role: string;
  bio: string | null;
  photoUrl: string | null;
  isManager: boolean;
};

type ReviewStats = { avgRating: number; count: number };

type Props = {
  teamMembers: TeamMember[];
  teamTenureSummary?: string | null;
  teamLastDeparture?: string | null;
  reviewStatsByMemberId: Record<string, ReviewStats>;
};

export function ManagerReviewBlock({
  teamMembers,
  teamTenureSummary,
  teamLastDeparture,
  reviewStatsByMemberId,
}: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const managers = teamMembers.filter((m) => m.isManager);

  function openModal(member: TeamMember) {
    setSelectedMember(member);
    setRating(5);
    setComment("");
    setIsAnonymous(true);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/manager-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamMemberId: selectedMember.id,
          rating,
          comment: comment.trim() || null,
          isAnonymous,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de l'envoi.");
        return;
      }
      toast.success(data.message ?? "Avis enregistré. Merci !");
      setModalOpen(false);
      setSelectedMember(null);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (!teamMembers.length) return null;

  return (
    <>
      <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
        <CardContent className="p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
            <Users className="h-5 w-5 text-[var(--primary)]" />
            L&apos;équipe qui recrute
          </h2>
          {(teamTenureSummary || teamLastDeparture) && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--gray-600)]">
              {teamTenureSummary && <span>{teamTenureSummary}</span>}
              {teamLastDeparture && <span>{teamLastDeparture}</span>}
            </div>
          )}
          <ul className="mt-4 space-y-3">
            {teamMembers.map((m) => {
              const reviewStats = reviewStatsByMemberId[m.id];
              return (
                <li key={m.id} className="flex gap-3">
                  {m.photoUrl ? (
                    <Image
                      src={m.photoUrl}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-sm font-medium text-[var(--muted-foreground)]">
                      {(m.name || "?").charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--foreground)]">
                      {m.name}
                      {m.isManager && (
                        <span className="ml-1.5 text-xs font-normal text-[var(--gray-500)]">(Manager)</span>
                      )}
                      {m.isManager && reviewStats && reviewStats.count > 0 && (
                        <span className="ml-1.5 text-xs font-normal text-[var(--gray-500)]">
                          — {Number(reviewStats.avgRating.toFixed(1))}/5 ({reviewStats.count} avis)
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-[var(--gray-600)]">{m.role}</p>
                    {m.bio && <p className="mt-0.5 text-sm text-[var(--gray-500)]">{m.bio}</p>}
                    {m.isManager && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="mt-1.5 h-auto px-0 py-0 text-xs font-normal text-[var(--primary)] hover:underline"
                        onClick={() => openModal(m)}
                      >
                        Donner un avis sur ce manager
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={selectedMember ? `Avis sur ${selectedMember.name}` : "Donner un avis"}
        description="Votre avis aide les candidats à mieux connaître l'équipe. Ancien collaborateur ? Partagez votre expérience (anonyme possible)."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)]">Note (1 à 5)</label>
            <div className="mt-1 flex gap-1">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRating(v)}
                  className="rounded p-1.5 text-lg transition-colors hover:bg-[var(--muted)]"
                  aria-label={`${v} étoile${v > 1 ? "s" : ""}`}
                >
                  <Star
                    className={`h-6 w-6 ${rating >= v ? "fill-amber-400 text-amber-500" : "text-[var(--muted-foreground)]"}`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)]">Commentaire (optionnel)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={2000}
              rows={3}
              className="mt-1 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              placeholder="Ex. Style de management, ambiance, points forts..."
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="rounded border-input"
            />
            <span className="text-sm text-[var(--muted-foreground)]">Publier en anonyme</span>
          </label>
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Envoi…" : "Envoyer l'avis"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={submitting}>
              Annuler
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
