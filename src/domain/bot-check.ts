/**
 * Requests anyone can send that end in an email, checked by Vercel BotID, relative to
 * better-auth's base path. The browser and the server read this same list: a path checked on
 * the server but missing in the browser would take every real person for a bot.
 */
export const BOT_CHECKED_ENDPOINTS = ["/sign-up/email", "/request-password-reset"];

/** `log` checks and writes the verdict down but lets everyone through. */
export const BOT_CHECK_MODES = ["off", "log", "block"] as const;
export type BotCheckMode = (typeof BOT_CHECK_MODES)[number];

/** Free on every Vercel plan ("deepAnalysis" is paid). Must match on both sides too. */
export const BOT_CHECK_LEVEL = "basic";
