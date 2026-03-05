import { describe, it, expect } from "vitest";
import { getNlQueryIntent } from "./nl-query-intent";

describe("nl-query-intent", () => {
  it("returns null for empty or whitespace query", () => {
    expect(getNlQueryIntent("")).toBe(null);
    expect(getNlQueryIntent("   ")).toBe(null);
  });

  it("detects timeToHire intent", () => {
    expect(getNlQueryIntent("délai d'embauche")).toBe("timeToHire");
    expect(getNlQueryIntent("time-to-hire")).toBe("timeToHire");
    expect(getNlQueryIntent("combien de jours pour embauche")).toBe("timeToHire");
    expect(getNlQueryIntent("DUREE moyenne")).toBe("timeToHire");
  });

  it("detects funnel intent", () => {
    expect(getNlQueryIntent("entonnoir")).toBe("funnel");
    expect(getNlQueryIntent("pipeline de conversion")).toBe("funnel");
    expect(getNlQueryIntent("étapes du recrutement")).toBe("funnel");
  });

  it("detects stale intent", () => {
    expect(getNlQueryIntent("candidats en attente")).toBe("stale");
    expect(getNlQueryIntent("stale")).toBe("stale");
    expect(getNlQueryIntent("bloqués sans action")).toBe("stale");
  });

  it("detects costs intent", () => {
    expect(getNlQueryIntent("coût de recrutement")).toBe("costs");
    expect(getNlQueryIntent("budget recrutement")).toBe("costs");
    expect(getNlQueryIntent("dépenses")).toBe("costs");
  });

  it("detects nps intent", () => {
    expect(getNlQueryIntent("nps")).toBe("nps");
    expect(getNlQueryIntent("satisfaction candidat")).toBe("nps");
    expect(getNlQueryIntent("expérience candidat")).toBe("nps");
  });

  it("detects sources intent", () => {
    expect(getNlQueryIntent("volume par source")).toBe("sources");
    expect(getNlQueryIntent("provenance des candidats")).toBe("sources");
    expect(getNlQueryIntent("canal")).toBe("sources");
  });

  it("detects offers intent", () => {
    expect(getNlQueryIntent("postes ouverts")).toBe("offers");
    expect(getNlQueryIntent("offres fermées")).toBe("offers");
    expect(getNlQueryIntent("brouillon")).toBe("offers");
  });

  it("detects dei intent", () => {
    expect(getNlQueryIntent("diversité")).toBe("dei");
    expect(getNlQueryIntent("DEI")).toBe("dei");
    expect(getNlQueryIntent("parité genre")).toBe("dei");
  });

  it("detects forecast intent", () => {
    expect(getNlQueryIntent("goulot d'étranglement")).toBe("forecast");
    expect(getNlQueryIntent("bottleneck")).toBe("forecast");
    expect(getNlQueryIntent("prévision clôture")).toBe("forecast");
    expect(getNlQueryIntent("date estimée")).toBe("forecast");
  });

  it("returns first matching intent when several could match", () => {
    expect(getNlQueryIntent("délai et entonnoir")).toBe("timeToHire");
  });

  it("returns null for unrecognized query (fallback)", () => {
    expect(getNlQueryIntent("quel temps fait-il")).toBe(null);
    expect(getNlQueryIntent("hello")).toBe(null);
  });
});
