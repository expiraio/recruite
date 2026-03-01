"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const POLICY_TEXT = `
En utilisant la CVthèque, vous acceptez que nous traitions vos données personnelles (profil, CV, coordonnées) pour la mise en relation candidats-recruteurs, l'amélioration du service et les obligations légales.
Vous disposez d'un droit d'accès, de rectification, d'effacement, à la portabilité et d'opposition. Vous pouvez retirer votre consentement et demander la suppression de votre compte à tout moment depuis Paramètres.
Conservation des données : jusqu'à votre demande de suppression, puis délai de rétention de 2 ans maximum après retrait du consentement.
`;

export function ConsentModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [needsConsent, setNeedsConsent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/gdpr/consent")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const versionOk = data.consentedVersion === data.version;
        if (!data.consented || !versionOk) setNeedsConsent(true);
        setOpen(!data.consented || !versionOk);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => { cancelled = true; };
  }, []);

  async function handleAccept() {
    setAccepting(true);
    try {
      const res = await fetch("/api/gdpr/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept: true }),
      });
      if (res.ok) setOpen(false);
    } finally {
      setAccepting(false);
    }
  }

  if (loading || !open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-[var(--card)] p-6 shadow-xl">
        <h2 className="text-lg font-semibold">Consentement RGPD</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--muted-foreground)]">
          {POLICY_TEXT.trim()}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleAccept}
            disabled={accepting}
          >
            {accepting ? "Enregistrement…" : "J'accepte"}
          </Button>
        </div>
      </div>
    </div>
  );
}
