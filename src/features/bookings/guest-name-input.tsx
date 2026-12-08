"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";

import { inputClass } from "@/components/ui/field";

/** Free-text guest name with suggestions from the property's contacts. */
export function GuestNameInput({
  names,
  value,
  onChange,
}: {
  names: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Autocomplete.Root
      items={names}
      value={value}
      onValueChange={(next) => {
        onChange(next);
      }}
    >
      <Autocomplete.Input
        className={inputClass}
        placeholder="Nombre y apellido"
        autoComplete="off"
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="z-50 outline-none">
          <Autocomplete.Popup className="max-h-64 w-[var(--anchor-width)] overflow-y-auto rounded-xl border border-line bg-card py-1 shadow-dock data-[empty]:hidden">
            <Autocomplete.List>
              {(name: string) => (
                <Autocomplete.Item
                  key={name}
                  value={name}
                  className="cursor-pointer px-3 py-2.5 text-sm text-ink outline-none data-[highlighted]:bg-hover"
                >
                  {name}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
