import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

const VARIANTS = {
  /** Dark ink — primary form submit. */
  ink: "bg-ink text-page hover:opacity-90",
  /** Orange — the main call to action. */
  accent: "bg-accent-strong text-on-accent hover:brightness-105",
  outline: "border border-line-strong bg-card text-ink hover:bg-hover",
  soft: "bg-page text-ink hover:bg-hover",
  ghost: "bg-transparent text-ink hover:bg-hover",
  danger: "bg-transparent text-danger-fg hover:bg-danger-bg",
  /** Solid red — the confirm button of a destructive dialog. */
  destructive: "bg-danger text-on-danger hover:brightness-110",
  warning: "border border-warning-border bg-warning-bg text-warning-fg hover:brightness-[0.98]",
} as const;

const SIZES = {
  sm: "h-9 rounded-full px-3.5 text-[13px]",
  md: "h-11 rounded-xl px-4 text-sm",
  lg: "h-12 rounded-xl px-5 text-[15px]",
  icon: "size-11 rounded-[10px]",
} as const;

export type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

export function buttonClass({
  variant = "outline",
  size = "md",
  className,
}: Pick<ButtonProps, "variant" | "size" | "className">) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}
