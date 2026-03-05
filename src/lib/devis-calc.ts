/**
 * Devis fiscal calculation engine.
 * Line HT = quantity × unitPriceCents × (1 - discountPercent/100)
 * Global discount applied to total HT, then TVA by rate, then TTC.
 */

export const DEFAULT_TAX_RATE_PERCENT = 20;
export const DEFAULT_UNIT = "unité";

export type DevisLineItemInput = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  unit?: string;
  discountPercent?: number;
  taxRatePercent?: number;
};

export type DevisLineItemComputed = DevisLineItemInput & {
  totalHtCents: number;
  totalTvaCents: number;
  totalTtcCents: number;
};

export type DevisTotals = {
  totalHtCents: number;
  totalTvaCents: number;
  totalTtcCents: number;
};

function roundCents(value: number): number {
  return Math.round(value);
}

/**
 * Normalize a line item for calculation (defaults for unit, discount, tax).
 */
export function normalizeLineItem(
  li: { description: string; quantity: number; unitPriceCents: number; unit?: string; discountPercent?: number; taxRatePercent?: number }
): DevisLineItemInput {
  return {
    description: li.description,
    quantity: Number(li.quantity) || 0,
    unitPriceCents: Math.round(Number(li.unitPriceCents) || 0),
    unit: li.unit ?? DEFAULT_UNIT,
    discountPercent: Number(li.discountPercent) || 0,
    taxRatePercent: Number(li.taxRatePercent) ?? DEFAULT_TAX_RATE_PERCENT,
  };
}

/**
 * Compute totals for a devis from line items and global discount.
 * 1) Per line: HT = qty × PU × (1 - lineDiscount%), TVA = HT × taxRate%, TTC = HT + TVA
 * 2) Total HT brut = sum(line HT)
 * 3) Total HT net = totalHtBrut × (1 - globalDiscountPercent/100)
 * 4) Apply same proportion to each line's HT for TVA base, then total TVA and TTC
 */
export function computeDevisTotals(
  lineItems: DevisLineItemInput[],
  globalDiscountPercent: number = 0
): { totals: DevisTotals; lines: DevisLineItemComputed[] } {
  const normalized = lineItems.map(normalizeLineItem);
  const globalDiscount = Math.max(0, Math.min(100, Number(globalDiscountPercent) || 0)) / 100;

  const lines: DevisLineItemComputed[] = normalized.map((li) => {
    const htBrutCents = roundCents(li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100));
    const tvaCents = roundCents(htBrutCents * ((li.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT) / 100));
    const ttcCents = htBrutCents + tvaCents;
    return {
      ...li,
      totalHtCents: htBrutCents,
      totalTvaCents: tvaCents,
      totalTtcCents: ttcCents,
    };
  });

  let totalHtBrutCents = roundCents(lines.reduce((sum, l) => sum + l.totalHtCents, 0));
  if (totalHtBrutCents < 0) totalHtBrutCents = 0;

  const totalHtNetCents = roundCents(totalHtBrutCents * (1 - globalDiscount));
  const ratio = totalHtBrutCents > 0 ? totalHtNetCents / totalHtBrutCents : 0;

  let totalTvaCents = 0;
  lines.forEach((l) => {
    const htNetLine = roundCents(l.totalHtCents * ratio);
    const tvaLine = roundCents(htNetLine * ((l.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT) / 100));
    totalTvaCents += tvaLine;
  });
  totalTvaCents = roundCents(totalTvaCents);
  const totalTtcCents = totalHtNetCents + totalTvaCents;

  return {
    totals: {
      totalHtCents: totalHtNetCents,
      totalTvaCents: totalTvaCents,
      totalTtcCents: totalTtcCents,
    },
    lines: lines.map((l) => {
      const htNet = roundCents(l.totalHtCents * ratio);
      const tva = roundCents(htNet * ((l.taxRatePercent ?? DEFAULT_TAX_RATE_PERCENT) / 100));
      return {
        ...l,
        totalHtCents: htNet,
        totalTvaCents: tva,
        totalTtcCents: htNet + tva,
      };
    }),
  };
}

/**
 * Given raw line items (e.g. from form), compute and return totals only.
 * Use for API: store line items as-is (no computed fields), store totals on Devis.
 */
export function computeDevisTotalsOnly(
  lineItems: DevisLineItemInput[],
  globalDiscountPercent: number = 0
): DevisTotals {
  return computeDevisTotals(lineItems, globalDiscountPercent).totals;
}
