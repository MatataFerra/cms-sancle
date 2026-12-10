import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps } from "react";

import { Callout } from "@/features/legal/legal-prose";

/** Headings get an id from their text, so a guide's sections can be linked to. */
function slugify(children: unknown): string | undefined {
  if (typeof children !== "string") return undefined;
  return children
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Same-site links go through next/link; the rest open in place, as plain anchors. */
function Anchor({ href = "", children, ...rest }: ComponentProps<"a">) {
  const className = "font-semibold text-accent-strong underline-offset-3 hover:underline";
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} rel="noopener" {...rest}>
      {children}
    </a>
  );
}

/** How a guide's markdown renders: the same type scale and tokens as the legal texts. */
const components: MDXComponents = {
  h2: ({ children }) => (
    <h2
      id={slugify(children)}
      className="m-0 mt-8 scroll-mt-6 font-display text-[clamp(24px,2.6vw,30px)] leading-tight font-extrabold tracking-[-0.025em] text-ink"
    >
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3
      id={slugify(children)}
      className="m-0 mt-4 scroll-mt-6 font-display text-xl leading-snug font-bold tracking-[-0.015em] text-ink"
    >
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="m-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0 [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:top-[0.7em] [&>li]:before:left-0.5 [&>li]:before:size-1.5 [&>li]:before:rounded-full [&>li]:before:bg-accent [&>li]:before:content-['']">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="m-0 flex list-decimal flex-col gap-2.5 pl-6 marker:font-semibold marker:text-ink-3">
      {children}
    </ol>
  ),
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  a: Anchor,
  blockquote: ({ children }) => (
    <blockquote className="m-0 border-l-4 border-accent pl-5 text-ink [&_p]:italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-0 border-t border-line" />,
  Callout,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
