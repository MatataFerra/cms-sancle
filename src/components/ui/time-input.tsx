"use client";

import type { ComponentProps } from "react";

import { parseTimeText, timeCompletion, timeText } from "@/lib/time-input";

import { inputClass } from "./field";

/**
 * A 24-hour time typed in one go: "16" shows ":00" in gray and becomes "16:00" on leaving the
 * field. `value` is what's typed; read it with `parseTimeText`.
 */
export function TimeInput({
  value,
  onValueChange,
  ...props
}: Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "onBlur" | "inputMode"> & {
  value: string;
  onValueChange: (text: string) => void;
}) {
  return (
    <span className="relative flex">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="Ej.: 16"
        value={value}
        onChange={(e) => {
          onValueChange(timeText(e.target.value));
        }}
        onBlur={() => {
          const time = parseTimeText(value);
          if (time) onValueChange(time);
        }}
        className={`${inputClass} tabular-nums`}
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 flex items-center border border-transparent pl-3 text-base font-normal text-ink-4 tabular-nums sm:text-sm"
      >
        <span className="invisible">{value}</span>
        {timeCompletion(value)}
      </span>
    </span>
  );
}
