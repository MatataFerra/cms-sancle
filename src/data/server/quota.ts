import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db/client";

/**
 * Counts `amount` uses of `key` if they fit within `max` per `windowMs`, and says whether they
 * did; a refused attempt counts nothing. A single upsert, so concurrent calls can't all read
 * the same count and slip past the limit together. The window is fixed: it starts with the
 * first use after the previous one expired.
 */
export async function consumeQuota(
  key: string,
  max: number,
  windowMs: number,
  amount = 1,
): Promise<boolean> {
  if (amount > max) return false;
  const result = await db.execute(sql`
    insert into quota (key, count, window_start) values (${key}, ${amount}, now())
    on conflict (key) do update set
      count = case when quota.window_start < now() - make_interval(secs => ${windowMs / 1000})
                   then ${amount} else quota.count + ${amount} end,
      window_start = case when quota.window_start < now() - make_interval(secs => ${windowMs / 1000})
                          then now() else quota.window_start end
    where quota.window_start < now() - make_interval(secs => ${windowMs / 1000})
       or quota.count + ${amount} <= ${max}
    returning count`);
  return result.rows.length > 0;
}

/**
 * Consumes the quotas in order and stops at the first one without room, so a refused attempt
 * doesn't count against the ones after it. List the shortest window first.
 */
export async function consumeQuotas(
  checks: readonly { key: string; max: number; windowMs: number }[],
): Promise<boolean> {
  for (const { key, max, windowMs } of checks) {
    if (!(await consumeQuota(key, max, windowMs))) return false;
  }
  return true;
}

export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
