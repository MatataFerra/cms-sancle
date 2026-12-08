"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";

import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

import { inputClass } from "./field";

/**
 * A labelled password input with a button to show or hide what was typed. Laid out like
 * `Field`, but the label points at the input by id so the toggle stays out of its name.
 */
export function PasswordField({
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type" | "id"> & { label: ReactNode; hint?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={cn(inputClass, "pr-12", className)}
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
          aria-controls={id}
          disabled={props.disabled}
          onClick={() => {
            setVisible((v) => !v);
          }}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-input text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-positive disabled:opacity-50"
        >
          {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      </div>
      {hint && <span className="text-xs font-medium text-ink-4">{hint}</span>}
    </div>
  );
}
