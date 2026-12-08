"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

import { themeInitScript } from "./theme";

/**
 * Inserts the theme init script into the server-rendered HTML only, which avoids
 * React's dev warning about rendering <script> tags (see Next.js guide
 * "Preventing flash before hydration").
 */
export function ThemeScript() {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />;
  });

  return null;
}
