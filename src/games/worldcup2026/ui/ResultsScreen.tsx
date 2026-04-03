"use client";

import type { GameResult } from "@/games/worldcup2026/types";
import { CircleCountryFlag } from "@/games/worldcup2026/ui/CircleCountryFlag";

type ResultsScreenProps = {
  result: GameResult;
  players: Array<{ name: string; countryCode: string; color: string }>;
  onRestart: () => void;
};

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function ResultsScreen({ result, players, onRestart }: ResultsScreenProps) {
  const championRow = result.championCode
    ? result.standings.find((r) => r.code === result.championCode)
    : undefined;

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900/95 p-4">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-300">Final del Mundial</p>
          <h2 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold">
            <span>Campeon:</span>
            {result.championCode ? (
              <>
                <CircleCountryFlag
                  countryCode={result.championCode}
                  className="size-16 ring-2 ring-cyan-400/40 sm:size-20"
                />
                <span className="min-w-0">
                  {championRow?.name ?? result.championCode}{" "}
                  <span className="text-lg font-bold text-slate-300">({result.championCode})</span>
                </span>
              </>
            ) : (
              <span className="text-lg font-semibold text-slate-400">Sin campeon (empate tecnico)</span>
            )}
          </h2>
          <p className="text-sm text-slate-300">Duracion total: {formatTime(result.durationMs)}</p>
        </div>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Nueva simulacion
        </button>
      </div>
      <div className="mb-4 rounded-md border border-slate-700 bg-slate-800/60 p-3">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Jugadores</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {players.map((player) => (
            <span
              key={`${player.name}-${player.countryCode}`}
              className="inline-flex items-center gap-2 rounded px-2 py-1 text-xs"
              style={{ backgroundColor: `${player.color}33`, border: `1px solid ${player.color}` }}
            >
              <CircleCountryFlag countryCode={player.countryCode} className="size-6" />
              <span>
                {player.name}: {player.countryCode}
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
        {result.standings.map((row, index) => (
          <div
            key={row.code}
            className={`rounded-md border px-3 py-2 text-sm ${
              row.isPlayerPick
                ? "border-amber-300 bg-amber-200/15"
                : "border-slate-700 bg-slate-800/70"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 font-semibold">
                <CircleCountryFlag countryCode={row.code} className="size-8" />
                <span className="min-w-0 truncate">
                  #{index + 1} {row.name} ({row.code})
                </span>
              </p>
              <p className="shrink-0 text-slate-300">{formatTime(row.survivalMs)}</p>
            </div>
            <p className="text-xs text-slate-400">
              Salidas: {row.exits}/3 {row.isPlayerPick ? "• elegido por jugador" : ""}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
