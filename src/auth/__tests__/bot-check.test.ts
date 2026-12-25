import { afterEach, describe, expect, it, vi } from "vitest";

import type { BotCheckMode } from "@/domain/bot-check";

const mocks = vi.hoisted(() => {
  const env: { BOT_CHECK: BotCheckMode } = { BOT_CHECK: "log" };
  return { env, checkBotId: vi.fn<() => Promise<{ isBot: boolean }>>() };
});
vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: mocks.env }));
vi.mock("botid/server", () => ({ checkBotId: mocks.checkBotId }));

const { allowRequest, checkBot } = await import("../bot-check");

const request = new Request("https://sancle.test/api/auth/sign-up/email", { method: "POST" });
const passes = async (mode: BotCheckMode) => {
  mocks.env.BOT_CHECK = mode;
  return allowRequest({ request, verification: await checkBot() });
};

vi.spyOn(console, "info").mockReturnValue();
vi.spyOn(console, "error").mockReturnValue();
afterEach(() => {
  vi.useRealTimers();
  mocks.checkBotId.mockReset();
});

describe("bot check", () => {
  it("turns bots away only in block mode", async () => {
    mocks.checkBotId.mockResolvedValue({ isBot: true });
    expect(await passes("block")).toBe(false);
    expect(await passes("log")).toBe(true);
    expect(await passes("off")).toBe(true);
  });

  it("lets people through and doesn't ask when it's off", async () => {
    mocks.checkBotId.mockResolvedValue({ isBot: false });
    expect(await passes("block")).toBe(true);
    expect(await passes("off")).toBe(true);
    expect(mocks.checkBotId).toHaveBeenCalledTimes(1);
  });

  it("lets the request through when BotID fails", async () => {
    mocks.checkBotId.mockRejectedValue(new Error("down"));
    expect(await passes("block")).toBe(true);
  });

  it("lets the request through when BotID hangs", async () => {
    vi.useFakeTimers();
    mocks.checkBotId.mockReturnValue(new Promise(() => undefined));
    const result = passes("block");
    await vi.advanceTimersByTimeAsync(3000);
    expect(await result).toBe(true);
  });
});
