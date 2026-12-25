import "server-only";

import { checkBotId } from "botid/server";

import { BOT_CHECK_LEVEL } from "@/domain/bot-check";
import { env } from "@/env";

const TIMEOUT_MS = 3000;

/**
 * Asks Vercel BotID whether this request comes from a bot, for better-auth's captcha plugin.
 * When BotID fails or takes too long the request goes through: its outage mustn't stop
 * sign-ups, and the email limits still apply.
 */
export async function checkBot(): Promise<{ isBot: boolean }> {
  if (env.BOT_CHECK === "off") return { isBot: false };
  let timer: NodeJS.Timeout | undefined;
  try {
    const { isBot } = await Promise.race([
      checkBotId({ advancedOptions: { checkLevel: BOT_CHECK_LEVEL } }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("BotID timed out"));
        }, TIMEOUT_MS);
      }),
    ]);
    return { isBot };
  } catch (error) {
    console.error("[bot-check] unavailable, letting the request through", error);
    return { isBot: false };
  } finally {
    clearTimeout(timer);
  }
}

/** Whether the request goes on, writing the verdict to the log. Only `block` turns bots away. */
export function allowRequest({
  request,
  verification,
}: {
  request: Request;
  verification: { isBot: boolean };
}): boolean {
  if (env.BOT_CHECK === "off") return true;
  const verdict = verification.isBot ? "bot" : "human";
  console.info(`[bot-check] ${verdict} ${new URL(request.url).pathname} (${env.BOT_CHECK})`);
  return !verification.isBot || env.BOT_CHECK !== "block";
}
