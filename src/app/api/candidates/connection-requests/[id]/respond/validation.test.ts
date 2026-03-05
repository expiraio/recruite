import { describe, it, expect, vi } from "vitest";
import { bodySchema } from "./route";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth-utils", () => ({ requireCandidate: vi.fn() }));

describe("connection-requests [id] respond route validation", () => {
  it("rejects empty body", () => {
    const r = bodySchema.safeParse({});
    expect(r.success).toBe(false);
  });

  it("rejects invalid action", () => {
    expect(bodySchema.safeParse({ action: "invalid" }).success).toBe(false);
    expect(bodySchema.safeParse({ action: "accept" }).success).toBe(true);
    expect(bodySchema.safeParse({ action: "decline" }).success).toBe(true);
  });

  it("accepts accept action", () => {
    const r = bodySchema.safeParse({ action: "accept" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.action).toBe("accept");
  });

  it("accepts decline action", () => {
    const r = bodySchema.safeParse({ action: "decline" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.action).toBe("decline");
  });

  it("strips unknown keys and keeps action", () => {
    const r = bodySchema.safeParse({ action: "accept", foo: "bar" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.action).toBe("accept");
  });
});
