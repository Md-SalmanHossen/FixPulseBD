// src/configs/env.ts
// Reads environment variables ONCE, checks them with Zod, and exports a typed object.
// If a required variable is missing, the app stops at startup with a clear message.
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
//   JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
//   JWT_EXPIRES_IN: z.string().default("1d"),
//   BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  CORS_ORIGIN: z.string().default("*"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;