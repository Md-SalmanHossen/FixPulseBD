import { z } from "zod";
import { paginationQuerySchema } from "../../utils/commonSchemas.utils.js";

export const assignPickupSchema = z.object({
  bookingId: z.uuid(),
  staffId: z.uuid(),
  note: z.string().trim().max(255).optional(),
});

export const listPickupsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["ASSIGNED", "ON_THE_WAY", "COLLECTED", "FAILED"]).optional(),
});

export const updatePickupStatusSchema = z.object({
  status: z.enum(["ON_THE_WAY", "FAILED"]),
  note: z.string().trim().max(255).optional(),
});

export const collectDeviceSchema = z.object({
  note: z.string().trim().max(255).optional(),
});

export type AssignPickupInput = z.infer<typeof assignPickupSchema>;
export type ListPickupsQuery = z.infer<typeof listPickupsQuerySchema>;
export type UpdatePickupStatusInput = z.infer<typeof updatePickupStatusSchema>;
export type CollectDeviceInput = z.infer<typeof collectDeviceSchema>;