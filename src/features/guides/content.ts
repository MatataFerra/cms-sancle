import type { MDXContent } from "mdx/types";

/**
 * Each guide's body, loaded only on its own page. Static imports (not a template string)
 * so the bundler knows every file and a typo fails the build instead of a request.
 */
export const GUIDE_CONTENT: Record<string, () => Promise<{ default: MDXContent }>> = {
  "que-ver-en-san-clemente-del-tuyu": () =>
    import("@/content/guias/que-ver-en-san-clemente-del-tuyu.mdx"),
  "wifi-prepago-o-abono-casa-en-la-costa": () =>
    import("@/content/guias/wifi-prepago-o-abono-casa-en-la-costa.mdx"),
  "como-fidelizar-huespedes-alquiler-temporario": () =>
    import("@/content/guias/como-fidelizar-huespedes-alquiler-temporario.mdx"),
  "arreglos-casa-entre-estadias": () => import("@/content/guias/arreglos-casa-entre-estadias.mdx"),
  "como-organizar-reservas-alquiler-temporario": () =>
    import("@/content/guias/como-organizar-reservas-alquiler-temporario.mdx"),
};
