"use client";

import { Suspense } from "react";
import { TalentBrokerConsentContent } from "./TalentBrokerConsentContent";
import { Loader2 } from "lucide-react";

export default function TalentBrokerConsentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[var(--feed-bg)] items-center justify-center" role="status" aria-label="Chargement">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" aria-hidden />
        </div>
      }
    >
      <TalentBrokerConsentContent />
    </Suspense>
  );
}
