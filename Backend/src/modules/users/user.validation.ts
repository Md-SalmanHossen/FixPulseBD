import { z } from "zod";
import { paginationQuerySchema } from "../../utils/commonSchemas.utils.js";

const roleEnum = z.enum(["ADMIN", "CUSTOMER", "TECHNICIAN", "STAFF"]);

export const listUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(), 
  role: roleEnum.optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().toLowerCase(),
  password: z.string().min(8).max(72),
  phone: z.string().trim().min(6).max(20).optional(),
  address: z.string().trim().max(255).optional(),
  role: z.enum(["ADMIN", "TECHNICIAN", "STAFF"]),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().min(6).max(20).optional(),
    address: z.string().trim().max(255).optional(),
    role: roleEnum.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: "Send at least one field to update",
  });

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
