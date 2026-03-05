import { describe, it, expect } from "vitest";
import { patchSchema } from "./validation";

const validCuid = "clxxxxxxxxxxxxxxxxxxxxxxxxxx";

describe("PATCH application (pipeline stage, revealIdentity, agencyId) validation", () => {
  it("accepts empty body (all optional)", () => {
    const r = patchSchema.safeParse({});
    expect(r.success).toBe(true);
  });

  it("accepts pipelineStage only", () => {
    const r = patchSchema.safeParse({ pipelineStage: "shortlisted" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.pipelineStage).toBe("shortlisted");
  });

  it("accepts pipelineStage null", () => {
    const r = patchSchema.safeParse({ pipelineStage: null });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.pipelineStage).toBeNull();
  });

  it("rejects pipelineStage empty string", () => {
    expect(patchSchema.safeParse({ pipelineStage: "" }).success).toBe(false);
  });

  it("rejects pipelineStage over 80 chars", () => {
    expect(patchSchema.safeParse({ pipelineStage: "x".repeat(81) }).success).toBe(false);
  });

  it("accepts revealIdentity true only", () => {
    const r = patchSchema.safeParse({ revealIdentity: true });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.revealIdentity).toBe(true);
  });

  it("rejects revealIdentity false", () => {
    expect(patchSchema.safeParse({ revealIdentity: false }).success).toBe(false);
  });

  it("accepts agencyId valid cuid", () => {
    const r = patchSchema.safeParse({ agencyId: validCuid });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.agencyId).toBe(validCuid);
  });

  it("accepts agencyId null", () => {
    const r = patchSchema.safeParse({ agencyId: null });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.agencyId).toBeNull();
  });

  it("rejects agencyId invalid cuid", () => {
    expect(patchSchema.safeParse({ agencyId: "not-a-cuid" }).success).toBe(false);
  });

  it("accepts combined pipelineStage and agencyId", () => {
    const r = patchSchema.safeParse({ pipelineStage: "hired", agencyId: validCuid });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.pipelineStage).toBe("hired");
      expect(r.data.agencyId).toBe(validCuid);
    }
  });
});
