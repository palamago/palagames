"use client";

import type { Country } from "@/games/worldcup2026/types";
import { CircleCountryFlag } from "@/games/worldcup2026/ui/CircleCountryFlag";
import { CountryPicker } from "@/games/worldcup2026/ui/CountryPicker";

type PreGamePanelProps = {
  countries: Country[];
  playerCount: number;
  onPlayerCountChange: (count: number) => void;
  playerNames: string[];
  onPlayerNameChange: (playerIndex: number, name: string) => void;
  playerColors: string[];
  onPlayerColorChange: (playerIndex: number, color: string) => void;
  selections: Array<string | null>;
  onSelectionChange: (playerIndex: number, countryCode: string) => void;
  onStart: () => void;
};

export function PreGamePanel(props: PreGamePanelProps) {
  const {
    countries,
    playerCount,
    onPlayerCountChange,
    playerNames,
    onPlayerNameChange,
    playerColors,
    onPlayerColorChange,
    selections,
    onSelectionChange,
    onStart,
  } = props;

  const namesReady = playerNames.slice(0, playerCount).every((name) => name.trim().length > 0);
  const ready = namesReady && selections.slice(0, playerCount).every(Boolean);
  const pickedSet = new Set(selections.filter(Boolean));

  return (
    <section className="grid grid-cols-1 gap-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 lg:grid-cols-[260px_1fr]">
      <div>
        <h2 className="text-lg font-bold text-cyan-300">Configuracion previa</h2>
        <p className="mt-1 text-sm text-slate-300">Elige entre 1 y 4 jugadores y un pais por jugador.</p>
        <div className="mt-3">
          <label htmlFor="player-count" className="text-sm font-semibold text-slate-200">
            Cantidad de jugadores
          </label>
          <select
            id="player-count"
            value={playerCount}
            onChange={(event) => onPlayerCountChange(Number(event.target.value))}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          >
            {[1, 2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: playerCount }, (_, index) => (
            <div key={index} className="rounded-lg border border-slate-700 bg-slate-800/80 p-3">
              <label
                htmlFor={`player-country-${index}`}
                className="mb-1 block text-sm font-semibold text-slate-200"
              >
                Jugador {index + 1}
              </label>
              <div className="mb-2 flex items-center gap-2">
                {selections[index] ? (
                  <CircleCountryFlag countryCode={selections[index]!} className="size-7 shrink-0" />
                ) : null}
                <input
                  id={`player-name-${index}`}
                  type="text"
                  value={playerNames[index] ?? ""}
                  onChange={(event) => onPlayerNameChange(index, event.target.value)}
                  placeholder={`Nombre jugador ${index + 1}`}
                  className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <label htmlFor={`player-color-${index}`} className="text-xs font-semibold text-slate-300">
                  Color
                </label>
                <input
                  id={`player-color-${index}`}
                  type="color"
                  value={playerColors[index]}
                  onChange={(event) => onPlayerColorChange(index, event.target.value)}
                  className="h-8 w-12 cursor-pointer rounded border border-slate-700 bg-slate-900 p-1"
                />
              </div>
              <CountryPicker
                id={`player-country-${index}`}
                countries={countries}
                value={selections[index]}
                onChange={(code) => onSelectionChange(index, code)}
                isOptionDisabled={(code) => pickedSet.has(code) && selections[index] !== code}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onStart}
          disabled={!ready}
          className="mt-4 rounded-lg bg-cyan-400 px-4 py-2 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
        >
          Start
        </button>
      </div>
    </section>
  );
}
