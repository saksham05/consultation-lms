import { z } from "zod";

export const consultantLoginSchema = z
  .object({
    email: z.email(),
    password: z.string().min(1),
  })
  .strict();

export type ConsultantLoginRequest = z.infer<typeof consultantLoginSchema>;
