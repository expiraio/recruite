"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Heart, Loader2 } from "lucide-react";

const PIPELINE_OPTIONS = [
  { value: "", label: "— Étape —" },
  { value: "new", label: "Nouveau" },
  { value: "contacted", label: "Contacté" },
  { value: "interview", label: "Entretien" },
  { value: "offer", label: "Offre" },
  { value: "hired", label: "Embauché" },
  { value: "rejected", label: "Refusé" },
];

const FAVORITE_CHANGE_EVENT = "candidate-favorite-changed";

export function CandidateProfileSidebar({
  candidateId,
  className = "",
}: {
  candidateId: string;
  className?: string;
}) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [favoriteNote, setFavoriteNote] = useState<string | null>(null);
  const [pipelineStage, setPipelineStage] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [savingStage, setSavingStage] = useState(false);

  const loadFavorite = useCallback(() => {
    fetch("/api/recruiters/favorites?ids=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setIsFavorite(data?.candidateIds?.includes(candidateId) ?? false);
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  const loadNoteAndStage = useCallback(() => {
    if (!isFavorite) {
      setFavoriteNote(null);
      setPipelineStage(null);
      return;
    }
    fetch(`/api/recruiters/favorites/${candidateId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setFavoriteNote(data?.notes ?? "");
        setPipelineStage(data?.pipelineStage ?? null);
      });
  }, [candidateId, isFavorite]);

  useEffect(() => {
    loadFavorite();
  }, [loadFavorite]);

  useEffect(() => {
    loadNoteAndStage();
  }, [loadNoteAndStage]);

  useEffect(() => {
    const handler = (e: Event) => {
      const ev = e as CustomEvent<{ candidateId: string }>;
      if (ev.detail?.candidateId === candidateId) {
        setLoading(true);
        fetch("/api/recruiters/favorites?ids=1")
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            setIsFavorite(data?.candidateIds?.includes(candidateId) ?? false);
          })
          .finally(() => setLoading(false));
      }
    };
    window.addEventListener(FAVORITE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(FAVORITE_CHANGE_EVENT, handler);
  }, [candidateId]);

  async function saveNote() {
    setSavingNote(true);
    try {
      const res = await fetch(`/api/recruiters/favorites/${candidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: favoriteNote ?? null }),
      });
      if (!res.ok) toast.error("Erreur lors de l'enregistrement");
      else toast.success("Note enregistrée");
    } finally {
      setSavingNote(false);
    }
  }

  async function updatePipelineStage(stage: string) {
    setPipelineStage(stage || null);
    setSavingStage(true);
    try {
      await fetch(`/api/recruiters/favorites/${candidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage: stage || null }),
      });
    } finally {
      setSavingStage(false);
    }
  }

  if (loading) {
    return (
      <aside className={`w-[280px] shrink-0 ${className}`}>
        <Card className="sticky top-4 overflow-hidden border-[var(--border)]">
          <CardContent className="p-4">
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
            </div>
          </CardContent>
        </Card>
      </aside>
    );
  }

  return (
    <aside className={`w-full shrink-0 lg:w-[280px] ${className}`}>
      <Card className="sticky top-4 overflow-hidden border-[var(--border)] shadow-[0_0_0_1px_rgba(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.06)]">
        <div className="border-b border-[var(--border)] px-4 py-3">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Pipeline & note</h2>
        </div>
        <CardContent className="p-4">
          {!isFavorite ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4 text-center">
              <Heart className="mx-auto h-8 w-8 text-[var(--muted-foreground)]" />
              <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Candidat non ajouté aux favoris</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Ajoutez ce candidat aux favoris (bouton sur la fiche) pour gérer l&apos;étape pipeline et votre note privée.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-[var(--foreground)]">Étape pipeline</Label>
                <select
                  value={pipelineStage ?? ""}
                  onChange={(e) => updatePipelineStage(e.target.value)}
                  disabled={savingStage}
                  className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none transition-all"
                >
                  {PIPELINE_OPTIONS.map((o) => (
                    <option key={o.value || "_"} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-[var(--foreground)]">Votre note</Label>
                <p className="text-xs text-[var(--muted-foreground)]">Visible uniquement par vous.</p>
                <textarea
                  value={favoriteNote ?? ""}
                  onChange={(e) => setFavoriteNote(e.target.value)}
                  placeholder="Ex. : À rappeler la semaine prochaine…"
                  className="min-h-[80px] w-full resize-y rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none transition-all"
                  rows={3}
                />
                <Button
                  type="button"
                  size="sm"
                  className="w-full rounded-full"
                  onClick={saveNote}
                  disabled={savingNote}
                >
                  {savingNote ? "…" : "Enregistrer la note"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}

/** Call from CandidateProfileActions when favorite is toggled so sidebar refetches. */
export function dispatchFavoriteChange(candidateId: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(FAVORITE_CHANGE_EVENT, { detail: { candidateId } }));
  }
}
