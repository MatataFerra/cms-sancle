import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Typed, validated environment variables. The build fails if one is missing.
 * Auth (better-auth, Google, Resend) and R2 variables are added in their branches.
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
