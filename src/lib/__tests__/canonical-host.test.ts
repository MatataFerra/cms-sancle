import { describe, expect, it } from "vitest";

import { canonicalHostRedirects } from "../canonical-host";

describe("canonicalHostRedirects", () => {
  it("sends www and the old address to the custom domain", () => {
    const redirects = canonicalHostRedirects("https://administratupropiedad.com.ar", [
      "cms-sancle.vercel.app",
    ]);
    expect(redirects.map((r) => r.has[0]?.value)).toEqual([
      "www.administratupropiedad.com.ar",
      "cms-sancle.vercel.app",
    ]);
    expect(redirects[0]?.destination).toBe("https://administratupropiedad.com.ar/:path*");
  });

  it("does nothing while the app still lives on the alias", () => {
    const redirects = canonicalHostRedirects("https://cms-sancle.vercel.app", [
      "cms-sancle.vercel.app",
    ]);
    expect(redirects.map((r) => r.has[0]?.value)).toEqual(["www.cms-sancle.vercel.app"]);
  });

  it("does nothing locally", () => {
    expect(canonicalHostRedirects("http://localhost:3000", ["cms-sancle.vercel.app"])).toEqual([]);
    expect(canonicalHostRedirects(undefined, [])).toEqual([]);
  });
});
