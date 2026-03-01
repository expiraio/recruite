"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { url: string; className?: string };

export function CopyOfferLink({ url, className }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      onClick={copy}
      className={className}
      aria-label={copied ? "Lien copié" : "Copier le lien de cette offre"}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copié !" : "Copier le lien"}
    </Button>
  );
}
