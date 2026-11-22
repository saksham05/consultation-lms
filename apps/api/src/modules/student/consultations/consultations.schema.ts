import { z } from "zod";

export const createConsultationSchema = z
  .object({
    consultantId: z.uuid(),
    reason: z.string().trim().min(1).max(2000),
    scheduledAt: z.iso.datetime({ offset: true }),
  })
  .strict();

export const rescheduleConsultationSchema = z
  .object({
    scheduledAt: z.iso.datetime({ offset: true }),
  })
  .strict();

export const consultationIdSchema = z.uuid();

export type CreateConsultationRequest = z.infer<
  typeof createConsultationSchema
>;

export type RescheduleConsultationRequest = z.infer<
  typeof rescheduleConsultationSchema
>;
