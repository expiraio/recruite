import { z } from "zod";

export const patchSchema = z.object({
  pipelineStage: z.string().min(1).max(80).nullable().optional(),
  revealIdentity: z.literal(true).optional(),
  agencyId: z.string().cuid().nullable().optional(),
});
