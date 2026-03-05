import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  formatDevisCurrency,
  defaultValidUntil,
  getValidUntilLabel,
  isExpiringSoon,
  DEVIS_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
} from "./devis-utils";

describe("devis-utils", () => {
  describe("formatDevisCurrency", () => {
    it("formats cents to French currency string with EUR", () => {
      expect(formatDevisCurrency(0)).toBe("0,00 €");
      expect(formatDevisCurrency(100)).toBe("1,00 €");
      // French locale may use \u202f (narrow no-break space) for thousands
      expect(formatDevisCurrency(123456)).toMatch(/1[\s\u202f]*234,56 €/);
      expect(formatDevisCurrency(1000000)).toMatch(/10[\s\u202f]*000,00 €/);
    });

    it("uses given currency when not EUR", () => {
      expect(formatDevisCurrency(1000, "USD")).toBe("10,00 USD");
      expect(formatDevisCurrency(50000, "GBP")).toBe("500,00 GBP");
    });

    it("defaults to EUR when currency not provided", () => {
      expect(formatDevisCurrency(100)).toBe("1,00 €");
    });
  });

  describe("DEVIS_STATUS_LABELS", () => {
    it("has expected devis status labels", () => {
      expect(DEVIS_STATUS_LABELS.draft).toBe("Brouillon");
      expect(DEVIS_STATUS_LABELS.accepted).toBe("Accepté");
      expect(DEVIS_STATUS_LABELS.expired).toBe("Expiré");
    });
  });

  describe("INVOICE_STATUS_LABELS", () => {
    it("has expected invoice status labels", () => {
      expect(INVOICE_STATUS_LABELS.draft).toBe("Brouillon");
      expect(INVOICE_STATUS_LABELS.paid).toBe("Payée");
    });
  });

  describe("defaultValidUntil", () => {
    it("returns YYYY-MM-DD string", () => {
      const result = defaultValidUntil(30);
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("returns date approximately 30 days ahead when called with 30", () => {
      const now = new Date();
      const result = defaultValidUntil(30);
      const resultDate = new Date(result);
      const diffDays = Math.round((resultDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      expect(diffDays).toBeGreaterThanOrEqual(29);
      expect(diffDays).toBeLessThanOrEqual(31);
    });
  });

  describe("getValidUntilLabel", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-03-15T12:00:00Z"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("returns null when validUntil is null", () => {
      expect(getValidUntilLabel(null)).toBeNull();
    });

    it("returns 'Expire aujourd'hui' when date is today", () => {
      expect(getValidUntilLabel("2025-03-15")).toBe("Expire aujourd'hui");
    });

    it("returns 'Expire dans X jours' when in the next 7 days", () => {
      expect(getValidUntilLabel("2025-03-17")).toBe("Expire dans 2 jours");
      expect(getValidUntilLabel("2025-03-16")).toBe("Expire dans 1 jour");
    });

    it("returns 'Valide jusqu'au …' when more than 7 days ahead", () => {
      const result = getValidUntilLabel("2025-04-15");
      expect(result).toContain("Valide jusqu'au");
      expect(result).toContain("15"); // day in French locale
    });

    it("returns 'Expiré depuis X jours' when in the past", () => {
      expect(getValidUntilLabel("2025-03-10")).toBe("Expiré depuis 5 jours");
      expect(getValidUntilLabel("2025-03-14")).toBe("Expiré depuis 1 jour");
    });

    it("accepts Date object", () => {
      expect(getValidUntilLabel(new Date("2025-03-15T00:00:00Z"))).toBe("Expire aujourd'hui");
    });
  });

  describe("isExpiringSoon", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-03-15T12:00:00Z"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("returns false when validUntil is null", () => {
      expect(isExpiringSoon(null)).toBe(false);
    });

    it("returns true when date is within default 7 days", () => {
      expect(isExpiringSoon("2025-03-16")).toBe(true);
      expect(isExpiringSoon("2025-03-20")).toBe(true);
      expect(isExpiringSoon("2025-03-22")).toBe(true);
    });

    it("returns false when date is more than 7 days ahead", () => {
      expect(isExpiringSoon("2025-03-30")).toBe(false);
    });

    it("returns false when date is in the past", () => {
      expect(isExpiringSoon("2025-03-10")).toBe(false);
    });

    it("returns true when date is today (within 7 days)", () => {
      expect(isExpiringSoon("2025-03-15")).toBe(true);
    });

    it("respects withinDays parameter", () => {
      expect(isExpiringSoon("2025-03-25", 15)).toBe(true);
      expect(isExpiringSoon("2025-03-25", 7)).toBe(false);
    });
  });
});
