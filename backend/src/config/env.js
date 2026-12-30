import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),

  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),

  COOKIE_SAME_SITE: z.enum(["strict", "lax", "none"]).default("lax"),

  APP_URL: z.string().url().default("http://localhost:5173"),

  RESEND_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().default(""),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment variables:",
    result.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = result.data;

export const allowedOrigins = env.CLIENT_ORIGIN
  .split(",")
  .map((origin) => origin.trim());