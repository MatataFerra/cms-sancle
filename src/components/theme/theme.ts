export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";
export const THEME_PREFERENCES = ["system", "light", "dark"] as const;

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/**
 * A JS string literal that is safe inside an inline <script>: JSON quoting handles quotes and
 * backslashes, and escaping `<` keeps `</script>` or `<!--` from ending the tag early.
 */
export function toScriptLiteral(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Runs before first paint (inline in <head>) so the stored theme applies without a flash.
 * Kept dependency-free and ES5-safe on purpose.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem(${toScriptLiteral(THEME_STORAGE_KEY)});var d=p==="dark"||((!p||p==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;
