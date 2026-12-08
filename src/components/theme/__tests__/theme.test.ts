import { describe, expect, it } from "vitest";

import { THEME_STORAGE_KEY, themeInitScript, toScriptLiteral } from "../theme";

describe("toScriptLiteral", () => {
  it("round-trips any string as a JS literal", () => {
    for (const value of ['a"b', "a\\b", "line\nbreak", "</script><script>alert(1)</script>"]) {
      expect(JSON.parse(toScriptLiteral(value))).toBe(value);
    }
  });

  it("never lets the literal close or comment out the script tag", () => {
    const literal = toScriptLiteral("</script><!--\u2028\u2029");
    expect(literal).not.toContain("<");
    expect(literal).not.toMatch(/[\u2028\u2029]/);
  });
});

describe("themeInitScript", () => {
  it("embeds the storage key through the safe literal", () => {
    expect(themeInitScript).toContain(
      `localStorage.getItem(${toScriptLiteral(THEME_STORAGE_KEY)})`,
    );
    expect(themeInitScript).not.toContain("</");
  });

  it("only ever writes a fixed theme value", () => {
    expect(themeInitScript).toContain('setAttribute("data-theme",d?"dark":"light")');
  });
});
