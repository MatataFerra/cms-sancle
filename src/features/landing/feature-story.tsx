"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type StoryStep = { num: string; label: string; title: string; text: string };

/**
 * Scroll story: the steps scroll past a sticky panel, and the step crossing the middle of the
 * screen picks the panel layer. Without JS the steps read in full and the panel shows the
 * first layer; with reduced motion the layers swap without a transition.
 */
export function FeatureStory({
  steps,
  panels,
}: {
  steps: readonly StoryStep[];
  panels: readonly ReactNode[];
}) {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>("[data-step]");
    if (!items?.length) return;
    // Only the band at the middle of the viewport counts: one step crosses it at a time.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number(entry.target.getAttribute("data-step")));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const item of items) observer.observe(item);
    return () => {
      observer.disconnect();
    };
  }, []);

  const current = steps[active] ?? steps[0];

  return (
    <div className="flex flex-row-reverse flex-wrap items-start gap-12">
      <div className="sticky top-0 z-[2] -mx-4 min-w-0 flex-[1_1_520px] bg-page px-4 pt-2 pb-3 sm:-mx-8 sm:px-8 lg:top-6 lg:mx-0 lg:bg-transparent lg:p-0">
        <div aria-hidden="true" className="rounded-[28px] bg-inverse p-3.5 shadow-panel">
          <div className="flex items-center justify-between px-2 pt-1 pb-3.5 text-xs font-semibold tracking-[0.1em] text-on-inverse-muted uppercase">
            <span>
              {current?.num} · {current?.label}
            </span>
            <span className="flex gap-1.5">
              {steps.map((step, i) => (
                <span
                  key={step.num}
                  className={cn(
                    "h-1.5 rounded-[3px] motion-safe:transition-[width,background-color] motion-safe:duration-400",
                    i === active ? "w-[22px] bg-accent" : "w-1.5 bg-ticket-dash",
                  )}
                />
              ))}
            </span>
          </div>
          <div className="relative h-[260px] overflow-hidden rounded-[18px] bg-card lg:h-[360px]">
            {panels.map((panel, i) => (
              <div
                key={i}
                className={cn(
                  "absolute inset-0 motion-safe:transition-[opacity,transform] motion-safe:duration-500 motion-safe:ease-[ease]",
                  i === active
                    ? "opacity-100"
                    : cn(
                        "pointer-events-none opacity-0",
                        i < active ? "-translate-y-3.5" : "translate-y-3.5",
                      ),
                )}
              >
                {panel}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative min-w-0 flex-[1_1_380px] pl-7">
        <span
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-0 w-[3px] rounded-[2px] bg-line"
        >
          <span
            style={{ height: `${String((active + 1) * (100 / steps.length))}%` }}
            className="block w-[3px] rounded-[2px] bg-accent motion-safe:transition-[height] motion-safe:duration-500"
          />
        </span>
        <ol ref={listRef} className="m-0 list-none p-0">
          {steps.map((step, i) => (
            <li
              key={step.num}
              data-step={i}
              className="flex min-h-[520px] flex-col justify-center gap-3.5 pt-[140px] lg:pt-0"
            >
              <span className="font-display text-[15px] font-extrabold text-warning-strong">
                {step.num}
              </span>
              <h3
                className={cn(
                  "m-0 font-display text-[clamp(28px,3.2vw,42px)] leading-[1.05] font-extrabold tracking-[-0.025em] motion-safe:transition-colors motion-safe:duration-400",
                  i === active ? "text-ink" : "text-ink-4",
                )}
              >
                {step.title}
              </h3>
              <p
                className={cn(
                  "m-0 max-w-[34ch] text-lg leading-[1.55] motion-safe:transition-colors motion-safe:duration-400",
                  i === active ? "text-ink-2" : "text-ink-4",
                )}
              >
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
