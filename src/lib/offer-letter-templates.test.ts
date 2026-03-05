import { describe, it, expect } from "vitest";
import {
  replaceOfferLetterPlaceholders,
  OFFER_LETTER_TEMPLATES,
  type OfferLetterTemplateType,
} from "./offer-letter-templates";

describe("offer-letter-templates", () => {
  describe("replaceOfferLetterPlaceholders", () => {
    it("replaces all placeholders with provided values", () => {
      const body = "Hello {{firstName}} {{lastName}}, role: {{jobTitle}} at {{companyName}}. Salary: {{salary}}, start: {{startDate}}.";
      const result = replaceOfferLetterPlaceholders(body, {
        firstName: "Marie",
        lastName: "Dupont",
        jobTitle: "Développeuse",
        companyName: "Acme",
        salary: "45 000 €",
        startDate: "2026-04-01",
      });
      expect(result).toBe(
        "Hello Marie Dupont, role: Développeuse at Acme. Salary: 45 000 €, start: 2026-04-01."
      );
    });

    it("replaces missing vars with empty string", () => {
      const body = "{{firstName}} {{lastName}}";
      const result = replaceOfferLetterPlaceholders(body, {});
      expect(result).toBe(" ");
    });

    it("replaces multiple occurrences of same placeholder", () => {
      const body = "{{companyName}} welcomes you to {{companyName}}.";
      const result = replaceOfferLetterPlaceholders(body, { companyName: "CVthèque" });
      expect(result).toBe("CVthèque welcomes you to CVthèque.");
    });

    it("leaves unknown placeholders unchanged", () => {
      const body = "Hello {{firstName}} and {{unknown}}.";
      const result = replaceOfferLetterPlaceholders(body, { firstName: "Jean" });
      expect(result).toBe("Hello Jean and {{unknown}}.");
    });
  });

  describe("OFFER_LETTER_TEMPLATES", () => {
    const types: OfferLetterTemplateType[] = ["cdi", "cdd", "stage", "alternance"];

    it("contains exactly one template per type", () => {
      for (const type of types) {
        const count = OFFER_LETTER_TEMPLATES.filter((t) => t.id === type).length;
        expect(count).toBe(1);
      }
    });

    it("each template has label and body with placeholders", () => {
      for (const t of OFFER_LETTER_TEMPLATES) {
        expect(t.label.length).toBeGreaterThan(0);
        expect(t.body).toContain("{{jobTitle}}");
        expect(t.body).toContain("{{companyName}}");
        expect(t.body).toContain("{{salary}}");
        expect(t.body).toContain("{{startDate}}");
      }
    });

    it("placeholders can be replaced in CDI template", () => {
      const cdi = OFFER_LETTER_TEMPLATES.find((t) => t.id === "cdi")!;
      const result = replaceOfferLetterPlaceholders(cdi.body, {
        firstName: "A",
        lastName: "B",
        jobTitle: "Dev",
        companyName: "Corp",
        salary: "50k",
        startDate: "01/06/2026",
      });
      expect(result).not.toContain("{{");
      expect(result).toContain("Dev");
      expect(result).toContain("Corp");
    });
  });
});
