import { cn } from "@/lib/cn";

/** Single-choice row of pill buttons (aria-pressed), as used for types and filters. */
export function TogglePills<T extends string>({
  options,
  value,
  onChange,
  label,
  stretch = false,
  shape = "pill",
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  stretch?: boolean;
  shape?: "pill" | "box";
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex flex-wrap gap-2", stretch && "flex-nowrap")}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => {
              onChange(option.value);
            }}
            className={cn(
              "border text-[13px] font-semibold transition-colors",
              shape === "pill" ? "h-9 rounded-full px-3.5" : "h-10 rounded-input px-3",
              stretch && "flex-1",
              active
                ? "border-ink bg-ink text-page"
                : "border-line-strong bg-card text-ink hover:bg-hover",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
