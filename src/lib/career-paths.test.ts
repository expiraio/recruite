import { describe, it, expect, vi, beforeEach } from "vitest";
import { getPathBetween, getTypicalPathsFromTitle } from "./career-paths";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    experience: { findMany: vi.fn() },
    candidateProfile: { findMany: vi.fn() },
  },
}));

const { prisma } = await import("@/lib/prisma");

describe("career-paths", () => {
  beforeEach(() => {
    vi.mocked(prisma.experience.findMany).mockReset();
    vi.mocked(prisma.candidateProfile.findMany).mockReset();
  });

  describe("getPathBetween", () => {
    it("returns null when fromTitle or toTitle is empty", async () => {
      expect(await getPathBetween(null, "Lead")).toBeNull();
      expect(await getPathBetween("", "Lead")).toBeNull();
      expect(await getPathBetween("Dev", null)).toBeNull();
      expect(await getPathBetween("Dev", "")).toBeNull();
      expect(await getPathBetween("  ", "Lead")).toBeNull();
      expect(prisma.experience.findMany).not.toHaveBeenCalled();
    });

    it("returns null when no transitions exist for the pair", async () => {
      vi.mocked(prisma.experience.findMany).mockResolvedValue([]);
      vi.mocked(prisma.candidateProfile.findMany).mockResolvedValue([]);
      expect(await getPathBetween("Unknown", "Other")).toBeNull();
    });

    it("returns path with median and count when two candidates have Dev → Lead transition", async () => {
      const jan2020 = new Date("2020-01-01");
      const jan2022 = new Date("2022-01-01");
      const jun2019 = new Date("2019-06-01");
      const jun2022 = new Date("2022-06-01");
      vi.mocked(prisma.experience.findMany).mockResolvedValue([
        { candidateId: "c1", position: "Dev", startDate: jan2020, endDate: jan2020, isCurrent: false, displayOrder: 0 },
        { candidateId: "c1", position: "Lead", startDate: jan2022, endDate: jan2022, isCurrent: false, displayOrder: 1 },
        { candidateId: "c2", position: "Dev", startDate: jun2019, endDate: jun2019, isCurrent: false, displayOrder: 0 },
        { candidateId: "c2", position: "Lead", startDate: jun2022, endDate: jun2022, isCurrent: false, displayOrder: 1 },
      ] as never);
      vi.mocked(prisma.candidateProfile.findMany).mockResolvedValue([
        { id: "c1", currentTitle: null },
        { id: "c2", currentTitle: null },
      ] as never);

      const result = await getPathBetween("Dev", "Lead");
      expect(result).not.toBeNull();
      expect(result).toMatchObject({
        fromTitle: "Dev",
        toTitle: "Lead",
        count: 2,
      });
      expect(result!.medianMonths).toBeGreaterThanOrEqual(24);
      expect(result!.medianMonths).toBeLessThanOrEqual(36);
    });

    it("matches toTitle case-insensitively (normalized)", async () => {
      const base = new Date("2020-01-01");
      vi.mocked(prisma.experience.findMany).mockResolvedValue([
        { candidateId: "c1", position: "Developer", startDate: base, endDate: base, isCurrent: false, displayOrder: 0 },
        { candidateId: "c1", position: "Product Manager", startDate: base, endDate: base, isCurrent: false, displayOrder: 1 },
        { candidateId: "c2", position: "Developer", startDate: base, endDate: base, isCurrent: false, displayOrder: 0 },
        { candidateId: "c2", position: "Product Manager", startDate: base, endDate: base, isCurrent: false, displayOrder: 1 },
      ] as never);
      vi.mocked(prisma.candidateProfile.findMany).mockResolvedValue([{ id: "c1", currentTitle: null }, { id: "c2", currentTitle: null }] as never);

      const result = await getPathBetween("Developer", "product manager");
      expect(result).not.toBeNull();
      expect(result!.toTitle).toBe("Product Manager");
      expect(result!.fromTitle).toBe("Developer");
      expect(result!.count).toBe(2);
    });
  });

  describe("getTypicalPathsFromTitle", () => {
    it("returns empty array when fromTitle is null or empty", async () => {
      expect(await getTypicalPathsFromTitle(null)).toEqual([]);
      expect(await getTypicalPathsFromTitle("")).toEqual([]);
      expect(await getTypicalPathsFromTitle("   ")).toEqual([]);
      expect(prisma.experience.findMany).not.toHaveBeenCalled();
    });

    it("returns empty array when no transitions from that title", async () => {
      vi.mocked(prisma.experience.findMany).mockResolvedValue([]);
      vi.mocked(prisma.candidateProfile.findMany).mockResolvedValue([]);
      expect(await getTypicalPathsFromTitle("Unknown")).toEqual([]);
    });
  });
});
