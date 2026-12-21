// src/modules/bookings/booking.validation.ts
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/commonSchemas.utils.js";

const bookingStatusEnum = z.enum([
  "PENDING", "PICKUP_ASSIGNED", "DEVICE_COLLECTED", "DIAGNOSING", "AWAITING_APPROVAL",
  "APPROVED", "ESTIMATE_REJECTED", "REPAIRING", "REPAIRED", "DELIVERY_ASSIGNED",
  "COMPLETED", "CANCELLED",
]);

export const createBookingSchema = z.object({
  categoryId: z.uuid(),
  brand: z.string().trim().min(1).max(50),
  model: z.string().trim().min(1).max(80),
  problemDescription: z.string().trim().min(10).max(2000),
  pickupAddress: z.string().trim().min(5).max(255),
  // Must be today or later. z.coerce.date() turns "2026-12-20" into a Date.
  preferredPickupDate: z.coerce.date().refine(
    (d) => d.getTime() >= new Date().setHours(0, 0, 0, 0),
    "Preferred pickup date cannot be in the past",
  ),
  // Optional image links (file upload/storage is a later phase).
  imageUrls: z.array(z.url()).max(5).optional(),
});

export const listBookingsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(), // tracking code, brand or model
  status: bookingStatusEnum.optional(),
  categoryId: z.uuid().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  sortBy: z.enum(["createdAt", "preferredPickupDate", "status"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(3).max(255),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;