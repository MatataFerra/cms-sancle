import { initBotId } from "botid/client/core";

import { BOT_CHECK_LEVEL, BOT_CHECKED_ENDPOINTS } from "@/domain/bot-check";

// Runs an invisible challenge and adds its answer to these requests (see auth/bot-check.ts).
initBotId({
  protect: BOT_CHECKED_ENDPOINTS.map((endpoint) => ({
    path: `/api/auth${endpoint}`,
    method: "POST",
    advancedOptions: { checkLevel: BOT_CHECK_LEVEL },
  })),
});
