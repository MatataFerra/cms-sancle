"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { create } from "zustand";

import { useUiState } from "@/data/hooks";

import { pendingChrome, type PropertyChrome } from "./chrome";

/**
 * The last property drawn. Switching property remounts the whole property layout, so this
 * lives outside React's tree. Empty on the server and on a full page load.
 */
const useLastChrome = create<{ chrome: PropertyChrome | null }>()(() => ({ chrome: null }));

export function rememberChrome(chrome: PropertyChrome) {
  useLastChrome.setState({ chrome });
}

type Render = (chrome: PropertyChrome | null) => ReactNode;

/**
 * For Suspense fallbacks: draws with what we already know of the property being opened, or
 * with null on a full page load.
 */
export function PendingChrome({ children }: { children: Render }) {
  const last = useLastChrome((s) => s.chrome);
  // Split in two so the URL is never read while prerendering, where `last` is always null.
  return last ? <Known last={last}>{children}</Known> : children(null);
}

function Known({ last, children }: { last: PropertyChrome; children: Render }) {
  const slug = usePathname().split("/")[2] ?? "";
  const roleOverride = useUiState((s) => s.roleOverride);
  const chrome = pendingChrome(last, slug);
  if (process.env.NODE_ENV !== "production" && chrome && roleOverride === "admin") {
    return children({ ...chrome, property: { ...chrome.property, role: "admin" } });
  }
  return children(chrome);
}
