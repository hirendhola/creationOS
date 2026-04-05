import { z } from "zod";

/**
 * Complete environment variable schema for the Performance Creative OS.
 * Validated at application startup — the app will refuse to boot if any
 * required variable is missing or invalid.
 *
 * All config must be accessed through the `env` singleton exported below.
 * No direct `process.env` calls anywhere in the codebase.
 */
export const envSchema = z.object({
  // ── Core ──────────────────────────────────────────────────────────────────
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().default(3000),

  // ── Database ──────────────────────────────────────────────────────────────
  DATABASE_URL: z.string().url(),

  // ── Redis ─────────────────────────────────────────────────────────────────
  REDIS_URL: z.string().url(),

  // ── JWT (RS256 asymmetric — base64-encoded PEM) ──────────────────────────
  JWT_PRIVATE_KEY: z.string().min(1),
  JWT_PUBLIC_KEY: z.string().min(1),

  // ── Video Provider ────────────────────────────────────────────────────────
  VIDEO_PROVIDER: z.enum(["heygen", "did"]).default("heygen"),
  HEYGEN_API_KEY: z.string().min(1),
  DID_API_KEY: z.string().min(1).optional(),

  // ── AI ────────────────────────────────────────────────────────────────────
  ANTHROPIC_API_KEY: z.string().startsWith("sk-ant-"),

  // ── Storage (Cloudflare R2) ───────────────────────────────────────────────
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET_NAME: z.string().min(1),
  R2_PUBLIC_URL: z.string().url().optional(),

  // ── Billing (Stripe) ──────────────────────────────────────────────────────
  STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  STRIPE_PRICE_STARTER: z.string().startsWith("price_"),
  STRIPE_PRICE_PRO: z.string().startsWith("price_"),
  STRIPE_PRICE_AGENCY: z.string().startsWith("price_"),

  // ── Email (Resend) ────────────────────────────────────────────────────────
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_FROM: z.string().email(),
  EMAIL_FROM_NAME: z.string().default("CreationOS"),

  // ── Meta (Facebook) Ads ───────────────────────────────────────────────────
  META_APP_ID: z.string().min(1),
  META_APP_SECRET: z.string().min(1),
  META_REDIRECT_URI: z.string().url(),

  // ── Remotion Lambda ───────────────────────────────────────────────────────
  REMOTION_AWS_REGION: z.string().default("us-east-1"),
  REMOTION_AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
  REMOTION_AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  REMOTION_FUNCTION_NAME: z.string().min(1).optional(),

  // ── Google OAuth ──────────────────────────────────────────────────────────
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),

  // ── Application URLs ──────────────────────────────────────────────────────
  APP_URL: z.string().url().default("http://localhost:3001"),
  API_URL: z.string().url().default("http://localhost:3000"),
  CORS_ORIGINS: z.string().default("http://localhost:3001"),

  // ── Observability ─────────────────────────────────────────────────────────
  AXIOM_DATASET: z.string().optional(),
  AXIOM_TOKEN: z.string().optional(),
  SENTRY_DSN: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parses and validates the environment, throwing a descriptive error at startup
 * if any variable is missing or invalid.
 */
function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  • ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `\n\n❌ Invalid environment variables:\n${formatted}\n\n` +
        `Please check your .env file against .env.example\n`
    );
  }

  return result.data;
}

export const env = validateEnv();
