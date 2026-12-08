import { BOOKING_COLOR_IDS, BOOKING_COLORS, type BookingColor } from "@/domain/colors";
import { cn } from "@/lib/cn";

import { BOOKING_BG } from "./booking-style";

export function ColorSwatches({
  value,
  onChange,
  size = "md",
  disabled = false,
}: {
  value: BookingColor;
  onChange: (color: BookingColor) => void;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label="Color en el calendario" className="flex flex-wrap gap-2">
      {BOOKING_COLOR_IDS.map((color) => {
        const active = color === value;
        return (
          <button
            key={color}
            type="button"
            disabled={disabled}
            aria-label={BOOKING_COLORS[color].label}
            aria-pressed={active}
            onClick={() => {
              onChange(color);
            }}
            className={cn(
              "rounded-full transition-transform hover:scale-[1.08] disabled:hover:scale-100",
              size === "sm" ? "size-[26px]" : "size-8",
              BOOKING_BG[color],
              active && "shadow-[0_0_0_2px_var(--color-card),0_0_0_4px_currentColor]",
            )}
            style={active ? { color: BOOKING_COLORS[color].hex } : undefined}
          />
        );
      })}
    </div>
  );
}
