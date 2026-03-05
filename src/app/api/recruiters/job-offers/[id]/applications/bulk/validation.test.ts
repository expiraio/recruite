import { describe, it, expect, vi } from "vitest";
import { bodySchema } from "./route";

// Avoid loading prisma/auth when only testing schema
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth-utils", () => ({ requireRecruiter: vi.fn() }));

describe("bulk applications route validation", () => {
  const validCuid = "clxxxxxxxxxxxxxxxxxxxxxxxxxx";

  it("rejects empty body", () => {
    const r = bodySchema.safeParse({});
    expect(r.success).toBe(false);
  });

  it("rejects missing pipelineStage", () => {
    const r = bodySchema.safeParse({ applicationIds: [validCuid] });
    expect(r.success).toBe(false);
  });

  it("rejects empty applicationIds", () => {
    const r = bodySchema.safeParse({ applicationIds: [], pipelineStage: "rejected" });
    expect(r.success).toBe(false);
  });

  it("rejects more than 500 applicationIds", () => {
    const ids = Array.from({ length: 501 }, (_, i) => (i === 0 ? validCuid : `cl${String(i).padStart(24, "0")}`));
    const r = bodySchema.safeParse({ applicationIds: ids, pipelineStage: "rejected" });
    expect(r.success).toBe(false);
  });

  it("accepts valid body with 1 id", () => {
    const r = bodySchema.safeParse({ applicationIds: [validCuid], pipelineStage: "shortlisted" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.pipelineStage).toBe("shortlisted");
      expect(r.data.applicationIds).toHaveLength(1);
    }
  });

  it("accepts valid body with 500 ids", () => {
    const ids = Array.from({ length: 500 }, (_, i) => (i === 0 ? validCuid : `cl${String(i).padStart(24, "0")}`));
    const r = bodySchema.safeParse({ applicationIds: ids, pipelineStage: "viewed" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.applicationIds).toHaveLength(500);
  });

  it("rejects invalid cuid", () => {
    const r = bodySchema.safeParse({ applicationIds: ["not-a-cuid"], pipelineStage: "rejected" });
    expect(r.success).toBe(false);
  });
});
