import { createEnv } from "@t3-oss/env-nextjs";

/**
 * Typed, validated environment variables. Server-only variables (DATABASE_URL,
 * BETTER_AUTH_SECRET, R2_*, RESEND_API_KEY, AUTH_ALLOWED_EMAILS…) are added here
 * as each phase lands; the build fails if one is missing.
 */
export const env = createEnv({
  server: {},
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
