import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { BOT_CHECK_MODES } from "./domain/bot-check";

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
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    /** Emails allowed to sign up without an invitation. */
    AUTH_ALLOWED_EMAILS: emailList,
    /** Vercel BotID on sign-up and password reset: "off", "log" (blocks nobody) or "block". */
    BOT_CHECK: z.enum(BOT_CHECK_MODES).default("log"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    /** Without it, development prints emails to the server log instead of sending them. */
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("Sancle <onboarding@resend.dev>"),
    /** Cloudflare R2 (documents). Without them, development stores files in `.data/`. */
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
