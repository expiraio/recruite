import { describe, it, expect, vi, beforeEach } from "vitest";
import { getNextInvoiceNumber, createPlatformInvoice } from "./invoice-utils";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    invoice: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

const { prisma } = await import("@/lib/prisma");

describe("invoice-utils", () => {
  beforeEach(() => {
    vi.mocked(prisma.invoice.findFirst).mockReset();
    vi.mocked(prisma.invoice.create).mockReset();
  });

  describe("getNextInvoiceNumber", () => {
    const year = new Date().getFullYear();
    const prefix = `INV-${year}-`;

    it("returns INV-YYYY-00001 when no existing invoice", async () => {
      vi.mocked(prisma.invoice.findFirst).mockResolvedValue(null);
      const result = await getNextInvoiceNumber();
      expect(result).toBe(`${prefix}00001`);
      expect(prisma.invoice.findFirst).toHaveBeenCalledWith({
        where: { number: { startsWith: prefix } },
        orderBy: { number: "desc" },
        select: { number: true },
      });
    });

    it("returns next number after last invoice", async () => {
      vi.mocked(prisma.invoice.findFirst).mockResolvedValue({
        number: `${prefix}00042`,
      } as never);
      const result = await getNextInvoiceNumber();
      expect(result).toBe(`${prefix}00043`);
    });

    it("pads next number to 5 digits", async () => {
      vi.mocked(prisma.invoice.findFirst).mockResolvedValue({
        number: `${prefix}00099`,
      } as never);
      const result = await getNextInvoiceNumber();
      expect(result).toBe(`${prefix}00100`);
    });
  });

  describe("createPlatformInvoice", () => {
    it("calls prisma.invoice.create with correct data and paidAt when status is paid", async () => {
      const mockCreated = { id: "inv-1", number: "INV-2026-00001" } as never;
      vi.mocked(prisma.invoice.create).mockResolvedValue(mockCreated);

      const result = await createPlatformInvoice({
        number: "INV-2026-00001",
        amountCents: 5000,
        type: "scout_payout",
        status: "paid",
        description: "Test",
        recipientUserId: "user-1",
      });

      expect(result).toBe(mockCreated);
      expect(prisma.invoice.create).toHaveBeenCalledTimes(1);
      const call = vi.mocked(prisma.invoice.create).mock.calls[0][0];
      expect(call.data).toMatchObject({
        number: "INV-2026-00001",
        amountCents: 5000,
        currency: "EUR",
        type: "scout_payout",
        status: "paid",
        description: "Test",
        recipientUserId: "user-1",
        recruiterId: null,
        stripeInvoiceId: null,
      });
      expect(call.data.paidAt).toBeInstanceOf(Date);
    });

    it("sets paidAt to null when status is sent", async () => {
      vi.mocked(prisma.invoice.create).mockResolvedValue({} as never);

      await createPlatformInvoice({
        number: "INV-2026-00002",
        amountCents: 10000,
        type: "bounty",
        status: "sent",
        recruiterId: "rec-1",
      });

      const call = vi.mocked(prisma.invoice.create).mock.calls[0][0];
      expect(call.data.paidAt).toBeNull();
      expect(call.data.status).toBe("sent");
    });
  });
});
