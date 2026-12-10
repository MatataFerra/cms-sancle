import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { isRealDay } from "@/lib/dates";

import { GUIDES, lastModified } from "../guides";

const CONTENT_DIR = join(process.cwd(), "src/content/guias");

describe("guides registry", () => {
  it("has unique, URL-safe slugs", () => {
    const slugs = GUIDES.map((guide) => guide.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("has a body file for every guide", () => {
    for (const guide of GUIDES) {
      expect(existsSync(join(CONTENT_DIR, `${guide.slug}.mdx`)), guide.slug).toBe(true);
    }
  });

  it("keeps descriptions at snippet length and dates real", () => {
    for (const guide of GUIDES) {
      expect(guide.description.length, guide.slug).toBeGreaterThanOrEqual(120);
      expect(guide.description.length, guide.slug).toBeLessThanOrEqual(160);
      expect(isRealDay(guide.published), guide.slug).toBe(true);
      expect(lastModified(guide) >= guide.published, guide.slug).toBe(true);
    }
  });

  it("lists newest first", () => {
    const dates = GUIDES.map((guide) => guide.published);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});
