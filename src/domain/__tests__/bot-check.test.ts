import { expect, it, vi } from "vitest";

import { BOT_CHECKED_ENDPOINTS } from "../bot-check";

const initBotId = vi.hoisted(() => vi.fn());
vi.mock("botid/client/core", () => ({ initBotId }));

it("protects in the browser every endpoint the server checks", async () => {
  await import("@/instrumentation-client");
  expect(initBotId).toHaveBeenCalledWith({
    protect: BOT_CHECKED_ENDPOINTS.map((endpoint) => ({
      path: `/api/auth${endpoint}`,
      method: "POST",
      advancedOptions: { checkLevel: "basic" },
    })),
  });
});
