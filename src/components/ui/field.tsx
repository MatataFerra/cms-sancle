import type { ComponentProps, ReactNode } from "react";

import { ChevronDownIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

export { MoneyInput } from "./money-input";

export const inputClass =
  "h-11 w-full min-w-0 rounded-input border border-line-strong bg-card px-3 text-base font-normal text-ink placeholder:text-ink-4 focus-visible:border-positive sm:text-sm";

export function Field({
  label,
  hint,
  hintTone = "muted",
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  hintTone?: "muted" | "positive" | "warning";
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-ink-2",
        className,
      )}
    >
      {label}
      {children}
      {hint && (
        <span
          className={cn(
            "text-xs font-medium",
            hintTone === "muted" && "text-ink-4",
            hintTone === "positive" && "text-positive-fg",
            hintTone === "warning" && "text-warning-fg",
          )}
        >
          {hint}
        </span>
      )}
    </label>
  );
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

/** A native select styled like the other inputs, with its own chevron. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative flex">
      <select className={cn(inputClass, "appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDownIcon
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-3"
      />
    </span>
  );
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full resize-y rounded-input border border-line-strong bg-card px-3 py-2.5 text-base font-normal text-ink placeholder:text-ink-4 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode }) {
  return (
    <label
      className={cn(
        "flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink",
        className,
      )}
    >
      <input type="checkbox" className="size-[18px] accent-positive" {...props} />
      {label}
    </label>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-input bg-danger-bg px-3 py-2.5 text-[13px] text-danger-fg">
      {children}
    </div>
  );
}
