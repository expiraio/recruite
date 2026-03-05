import { describe, it, expect, vi } from "vitest";
import { postSchema } from "./route";
import { patchSchema } from "./[questionId]/route";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth-utils", () => ({ requireRecruiter: vi.fn() }));

describe("async-video-questions POST validation", () => {
  it("rejects empty body", () => {
    expect(postSchema.safeParse({}).success).toBe(false);
  });

  it("rejects missing questionText", () => {
    expect(postSchema.safeParse({ maxDurationSeconds: 60 }).success).toBe(false);
  });

  it("rejects empty questionText", () => {
    expect(postSchema.safeParse({ questionText: "" }).success).toBe(false);
  });

  it("rejects questionText over 2000 chars", () => {
    expect(postSchema.safeParse({ questionText: "x".repeat(2001) }).success).toBe(false);
  });

  it("rejects maxDurationSeconds below 30", () => {
    expect(postSchema.safeParse({ questionText: "Hello", maxDurationSeconds: 29 }).success).toBe(false);
  });

  it("rejects maxDurationSeconds above 600", () => {
    expect(postSchema.safeParse({ questionText: "Hello", maxDurationSeconds: 601 }).success).toBe(false);
  });

  it("accepts valid body with only questionText", () => {
    const r = postSchema.safeParse({ questionText: "Présentez-vous en 2 minutes." });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.questionText).toBe("Présentez-vous en 2 minutes.");
      expect(r.data.displayOrder).toBeUndefined();
      expect(r.data.maxDurationSeconds).toBeUndefined();
    }
  });

  it("accepts valid body with displayOrder and maxDurationSeconds", () => {
    const r = postSchema.safeParse({
      questionText: "Question",
      displayOrder: 1,
      maxDurationSeconds: 120,
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.displayOrder).toBe(1);
      expect(r.data.maxDurationSeconds).toBe(120);
    }
  });

  it("accepts maxDurationSeconds null", () => {
    const r = postSchema.safeParse({ questionText: "Q", maxDurationSeconds: null });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.maxDurationSeconds).toBeNull();
  });
});

describe("async-video-questions PATCH validation", () => {
  it("accepts empty body (all optional)", () => {
    expect(patchSchema.safeParse({}).success).toBe(true);
  });

  it("rejects empty questionText when provided", () => {
    expect(patchSchema.safeParse({ questionText: "" }).success).toBe(false);
  });

  it("rejects questionText over 2000 chars", () => {
    expect(patchSchema.safeParse({ questionText: "x".repeat(2001) }).success).toBe(false);
  });

  it("rejects maxDurationSeconds out of range", () => {
    expect(patchSchema.safeParse({ maxDurationSeconds: 29 }).success).toBe(false);
    expect(patchSchema.safeParse({ maxDurationSeconds: 601 }).success).toBe(false);
  });

  it("accepts partial update questionText only", () => {
    const r = patchSchema.safeParse({ questionText: "Updated text" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.questionText).toBe("Updated text");
  });

  it("accepts maxDurationSeconds null", () => {
    const r = patchSchema.safeParse({ maxDurationSeconds: null });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.maxDurationSeconds).toBeNull();
  });
});
