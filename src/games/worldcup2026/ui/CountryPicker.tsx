"use client";

import { useEffect, useRef, useState } from "react";

import type { Country } from "@/games/worldcup2026/types";
import { CircleCountryFlag } from "@/games/worldcup2026/ui/CircleCountryFlag";

type CountryPickerProps = {
  id?: string;
  countries: Country[];
  value: string | null;
  onChange: (countryCode: string) => void;
  isOptionDisabled?: (countryCode: string) => boolean;
};

export function CountryPicker({ id, countries, value, onChange, isOptionDisabled }: CountryPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const el = rootRef.current;
      if (el && !el.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open]);

  const selected = value ? countries.find((c) => c.code === value) : null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-slate-100"
      >
        {selected ? (
          <>
            <CircleCountryFlag countryCode={selected.code} className="size-6" />
            <span className="min-w-0 flex-1 truncate">
              {selected.name} ({selected.code})
            </span>
          </>
        ) : (
          <span className="flex-1 text-slate-400">Selecciona un pais</span>
        )}
        <span className="shrink-0 text-slate-400" aria-hidden>
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open ? (
        <ul
          className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-md border border-slate-700 bg-slate-900 py-1 shadow-xl"
          role="listbox"
        >
          {countries.map((country) => {
            const disabled = isOptionDisabled?.(country.code) ?? false;
            return (
              <li key={country.code} role="option" aria-selected={value === country.code}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (!disabled) {
                      onChange(country.code);
                      setOpen(false);
                    }
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CircleCountryFlag countryCode={country.code} className="size-5" />
                  <span className="min-w-0 truncate">
                    {country.name} ({country.code})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
