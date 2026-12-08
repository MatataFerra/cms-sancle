import { SwapIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

/**
 * The turnover knot: the same white disc with swap arrows the calendar draws where one stay
 * ends and the next begins. Sized in px for the cards; the title's version scales in em.
 */
export function TurnoverKnot({ size, className }: { size: 24 | 28; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center rounded-full bg-card shadow-[0_0_0_2px_var(--color-accent),0_2px_6px_rgb(16_40_46/0.25)]",
        size === 28 ? "size-7" : "size-6",
        className,
      )}
    >
      <SwapIcon size={size === 28 ? 14 : 12} strokeWidth={3} className="text-accent-strong" />
    </span>
  );
}
