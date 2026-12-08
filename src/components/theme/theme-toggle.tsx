"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

import type { ThemePreference } from "./theme";
import { useTheme } from "./use-theme";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof SunIcon }[] = [
  { value: "system", label: "Tema del sistema", Icon: MonitorIcon },
  { value: "light", label: "Tema claro", Icon: SunIcon },
  { value: "dark", label: "Tema oscuro", Icon: MoonIcon },
];

/** Segmented control on wide screens, a single cycling button on phones. */
export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  const currentIndex = OPTIONS.findIndex((option) => option.value === preference);
  const current = OPTIONS[currentIndex] ?? OPTIONS[0];
  const next = OPTIONS[(currentIndex + 1) % OPTIONS.length] ?? OPTIONS[0];

  return (
    <div className={className}>
      {current && next && (
        <button
          type="button"
          aria-label={`${current.label}. Cambiar a ${next.label.toLowerCase()}`}
          title={current.label}
          onClick={() => {
            setPreference(next.value);
          }}
          className="flex size-11 items-center justify-center rounded-full bg-track text-ink sm:hidden"
        >
          <current.Icon size={18} />
        </button>
      )}
      <ThemeSegmented preference={preference} setPreference={setPreference} />
    </div>
  );
}

function ThemeSegmented({
  preference,
  setPreference,
}: {
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
}) {
  return (
    <div role="group" aria-label="Tema" className="hidden gap-1 rounded-full bg-track p-1 sm:flex">
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            title={label}
            onClick={() => {
              setPreference(value);
            }}
            className={cn(
              "flex size-10 items-center justify-center rounded-full transition-colors",
              active ? "bg-raised text-ink shadow-tab" : "text-ink-2 hover:text-ink",
            )}
          >
            <Icon size={16} />
          </button>
        );
      })}
    </div>
  );
}
