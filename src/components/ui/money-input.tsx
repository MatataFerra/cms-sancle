"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { caretAfterDigits, digitsBefore, groupThousands, moneyDigits } from "@/lib/money-input";

import { inputClass } from "./field";

/**
 * Integer peso amount shown with thousands separators ("$ 100.000") so 10.000 and 100.000
 * can't be confused. `value` and `onValueChange` use plain digits ("100000", or "" when empty).
 */
export function MoneyInput({
  value,
  onValueChange,
  symbol = "$",
  className,
  ...props
}: Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "inputMode"> & {
  value: string;
  onValueChange: (digits: string) => void;
  /** Currency prefix: "$" or "US$". */
  symbol?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // Digits left of the caret after the last keystroke, to put it back once dots move.
  const pendingCaret = useRef<number | null>(null);
  const formatted = groupThousands(moneyDigits(value));

  useLayoutEffect(() => {
    const input = ref.current;
    const digits = pendingCaret.current;
    if (!input || digits === null || document.activeElement !== input) return;
    pendingCaret.current = null;
    const caret = caretAfterDigits(formatted, digits);
    input.setSelectionRange(caret, caret);
  }, [formatted]);

  return (
    <div className="relative min-w-0">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-ink-4 sm:text-sm"
      >
        {symbol}
      </span>
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={formatted}
        onChange={(e) => {
          const { value: typed, selectionStart } = e.target;
          pendingCaret.current = digitsBefore(typed, selectionStart ?? typed.length);
          onValueChange(moneyDigits(typed));
        }}
        className={cn(inputClass, symbol.length > 1 ? "pl-11" : "pl-7", "tabular-nums", className)}
        {...props}
      />
    </div>
  );
}
