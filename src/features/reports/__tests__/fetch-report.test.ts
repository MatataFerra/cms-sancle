import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchReport } from "../fetch-report";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const answer = (response: Response | Error) => {
  vi.stubGlobal("fetch", () =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  return fetchReport("/api/exportar/x", new AbortController().signal);
};

beforeEach(() => {
  vi.stubGlobal("navigator", { onLine: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchReport", () => {
  it("returns the file with the server's name", async () => {
    const headers = {
      "Content-Type": XLSX,
      "Content-Disposition": 'attachment; filename="duplex_2026-12-01_2026-12-31.xlsx"',
    };
    const result = await answer(new Response("file", { headers }));
    expect(result).toMatchObject({ ok: true, name: "duplex_2026-12-01_2026-12-31.xlsx" });
  });

  it.each([
    ["no connection", new TypeError("Failed to fetch"), /conexión/],
    ["no session", new Response("", { status: 401 }), /sesión/],
    ["no access", new Response("", { status: 404 }), /acceso/],
    ["a server error", new Response("", { status: 500 }), /problema/],
    // Never save an HTML page as if it were the report.
    ["a page", new Response("<html>", { headers: { "Content-Type": "text/html" } }), /problema/],
  ])("explains %s", async (_, response, message) => {
    const result = await answer(response);
    expect(result).toMatchObject({ ok: false, message: expect.stringMatching(message) as string });
  });

  it("blames the connection, not us, when the device is offline", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    expect(await answer(new Response("", { status: 500 }))).toMatchObject({
      ok: false,
      title: "Problemas de conexión",
    });
  });

  it("notices the redirect to the sign-in page", async () => {
    const page = new Response("<html>", { headers: { "Content-Type": "text/html" } });
    Object.defineProperty(page, "redirected", { value: true });
    expect(await answer(page)).toMatchObject({
      ok: false,
      message: expect.stringMatching(/sesión/) as string,
    });
  });
});
