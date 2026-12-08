"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Tilt on hover: the content leans toward the cursor in perspective, and children pushed
 * forward with `translate-z-*` move more than the card, which reads as depth. Only for a
 * mouse (hover + fine pointer) and when motion isn't reduced; touch screens see it flat.
 * Writes CSS variables from a rAF instead of React state, so moving doesn't re-render.
 */
export function Tilt({
  children,
  className,
  maxDeg = 8,
}: {
  children: ReactNode;
  className?: string;
  maxDeg?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const allowed = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    if (!allowed.matches) return;

    let frame = 0;
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width; // 0 → 1, left to right
      const y = (event.clientY - box.top) / box.height; // 0 → 1, top to bottom
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--tilt-x", `${((0.5 - y) * 2 * maxDeg).toFixed(2)}deg`);
        el.style.setProperty("--tilt-y", `${((x - 0.5) * 2 * maxDeg).toFixed(2)}deg`);
        el.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
        el.dataset.tilting = "";
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
      delete el.dataset.tilting;
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [maxDeg]);

  return (
    <div
      ref={ref}
      className={cn(
        // Slow settle on leave; quick follow while the cursor moves.
        "group/tilt [transform:perspective(1000px)_rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))] transition-transform duration-700 ease-out will-change-transform transform-3d data-tilting:duration-150",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A soft light that follows the cursor over a tilted card. Put it inside a `relative` box. */
export function TiltGlare({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_var(--glare-x,50%)_var(--glare-y,50%),var(--color-glare),transparent_60%)] opacity-0 transition-opacity duration-500 group-data-tilting/tilt:opacity-100",
        className,
      )}
    />
  );
}
