import "server-only";

import { env } from "@/env";

import { createLocalStorage } from "./local";
import { createR2Storage } from "./r2";
import type { Storage } from "./storage";

let instance: Storage | undefined;

/** R2 when configured; local files in development; an error in production without R2. */
export function getStorage(): Storage {
  if (instance) return instance;
  if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET) {
    instance = createR2Storage({
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucket: env.R2_BUCKET,
    });
  } else if (process.env.NODE_ENV !== "production") {
    instance = createLocalStorage({ secret: env.BETTER_AUTH_SECRET, baseUrl: env.BETTER_AUTH_URL });
  } else {
    throw new Error(
      "R2 is not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET).",
    );
  }
  return instance;
}
