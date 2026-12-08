import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const emailList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );

/**
 * Typed, validated environment variables. The build fails if one is missing.
 * R2 variables are added in feat/documents.
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    /** Emails allowed to sign up without an invitation. */
    AUTH_ALLOWED_EMAILS: emailList,
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    /** Without it, development prints emails to the server log instead of sending them. */
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("Sancle <onboarding@resend.dev>"),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
