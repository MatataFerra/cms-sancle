import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

export const inputClass =
  "h-11 w-full min-w-0 rounded-input border border-line-strong bg-card px-3 text-sm font-normal text-ink placeholder:text-ink-4 focus-visible:border-positive";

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

/** Integer peso amount; keeps the raw string so the field can be empty while typing. */
export function MoneyInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      step={1000}
      className={cn(inputClass, className)}
      {...props}
    />
  );
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full resize-y rounded-input border border-line-strong bg-card px-3 py-2.5 text-sm font-normal text-ink placeholder:text-ink-4",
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
