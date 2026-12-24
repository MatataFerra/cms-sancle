"use client";

import { useSyncExternalStore, type ComponentProps } from "react";

import { parseTimeText, timeCompletion, timeText } from "@/lib/time-input";

import { inputClass } from "./field";

const TOUCH_QUERY = "(pointer: coarse)";

function subscribeToTouch(onChange: () => void) {
  const media = window.matchMedia(TOUCH_QUERY);
  media.addEventListener("change", onChange);
  return () => {
    media.removeEventListener("change", onChange);
  };
}

const useTouch = () =>
  useSyncExternalStore(
    subscribeToTouch,
    () => window.matchMedia(TOUCH_QUERY).matches,
    () => false,
  );

/**
 * A time of day. On touch devices it's the system's own picker. With a keyboard it's typed in
 * 24 hours: "16" shows ":00" in gray and becomes "16:00" on leaving the field. The native field
 * can't do that: the browser picks its format, a. m./p. m. included, and ignores the page's
 * language. Read `value` with `parseTimeText`.
 */
export function TimeInput({
  value,
  onValueChange,
  ...props
}: Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "onBlur" | "inputMode"> & {
  value: string;
  onValueChange: (text: string) => void;
}) {
  const touch = useTouch();
  if (touch) {
    return (
      <input
        type="time"
        value={parseTimeText(value) ?? ""}
        onChange={(e) => {
          onValueChange(e.target.value);
        }}
        className={inputClass}
        {...props}
      />
    );
  }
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
