"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintOfferButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="rounded-full gap-1.5 no-print"
      onClick={() => window.print()}
      aria-label="Imprimer cette offre"
    >
      <Printer className="h-4 w-4" />
      Imprimer
    </Button>
  );
}
