"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FileText, Sparkles, Copy, ExternalLink } from "lucide-react";

type OfferOption = { id: string; title: string; companyName: string };

export default function CoverLetterPage() {
  const [offers, setOffers] = useState<OfferOption[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingOffers, setLoadingOffers] = useState(true);

  useEffect(() => {
    fetch("/api/job-offers?limit=100")
      .then((r) => r.json())
      .then((data) => {
        const list = (data.offers ?? []).map((o: { id: string; title: string; company?: { companyName: string } | null }) => ({
          id: o.id,
          title: o.title,
          companyName: o.company?.companyName ?? "Entreprise",
        }));
        setOffers(list);
        if (list.length > 0) setSelectedOfferId((prev) => prev || list[0].id);
      })
      .catch(() => setOffers([]))
      .finally(() => setLoadingOffers(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load offers once on mount
  }, []);

  async function handleGenerate() {
    if (!selectedOfferId) {
      toast.error("Choisissez une offre");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/candidates/job-offers/${selectedOfferId}/generate-application-message`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erreur lors de la génération");
        return;
      }
      if (data.message) {
        setMessage(data.message);
        toast.success("Message généré. Pensez à l'ajuster avant envoi.");
      } else {
        toast.error("Génération indisponible (assistant IA non configuré).");
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!message.trim()) {
      toast.error("Rien à copier");
      return;
    }
    navigator.clipboard.writeText(message).then(
      () => toast.success("Copié dans le presse-papier"),
      () => toast.error("Copie impossible")
    );
  }

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <Link href="/dashboard/tools/salary" className="hover:text-foreground">Outils</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Lettre de motivation</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
        <FileText className="h-7 w-7 text-[var(--primary)]" />
        Lettre de motivation / Message de candidature
      </h1>
      <p className="mt-1 text-muted-foreground">
        Rédigez ou générez un message personnalisé à partir de votre profil et d&apos;une offre. Vous pouvez ensuite le copier et l&apos;utiliser lors de votre candidature.
      </p>

      <Card className="card-linkedin mt-6">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="offer">Choisir une offre</Label>
              <select
                id="offer"
                value={selectedOfferId}
                onChange={(e) => setSelectedOfferId(e.target.value)}
                className="mt-1 block w-full max-w-md rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {loadingOffers ? (
                  <option value="">Chargement…</option>
                ) : offers.length === 0 ? (
                  <option value="">Aucune offre publiée</option>
                ) : (
                  <>
                    <option value="">— Choisir une offre —</option>
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} — {o.companyName}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
            <div>
              <Label htmlFor="message">Votre message / lettre de motivation</Label>
              <textarea
                id="message"
                rows={12}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Rédigez votre message ici, ou cliquez sur « Générer avec l'IA » pour une première version basée sur votre profil et l'offre."
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[200px]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={loading || !selectedOfferId}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                {loading ? "Génération…" : "Générer avec l'IA"}
              </Button>
              <Button type="button" variant="outline" onClick={handleCopy} disabled={!message.trim()} className="gap-2">
                <Copy className="h-4 w-4" />
                Copier
              </Button>
              {selectedOfferId && (
                <Button asChild variant="outline" className="gap-2">
                  <Link href={`/dashboard/jobs/${selectedOfferId}`}>
                    Voir l&apos;offre et postuler
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            La génération IA utilise votre profil candidat et la fiche de l&apos;offre. Complétez votre profil pour de meilleurs résultats. Vous pouvez aussi postuler directement depuis la fiche d&apos;une offre avec le bouton « Postuler ».
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
