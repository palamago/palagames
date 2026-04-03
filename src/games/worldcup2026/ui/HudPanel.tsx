"use client";

import type { GameSnapshot } from "@/games/worldcup2026/types";
import { CircleCountryFlag } from "@/games/worldcup2026/ui/CircleCountryFlag";

type HudPanelProps = {
  snapshot: GameSnapshot | null;
  players: Array<{ name: string; countryCode: string; color: string }>;
};

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function HudPanel({ snapshot, players }: HudPanelProps) {
  const playerByCountry = new Map(players.map((player) => [player.countryCode, player]));

  if (!snapshot) {
    return (
      <aside className="h-full rounded-xl border border-slate-700 bg-slate-900/80 p-3">
        <p className="text-sm text-slate-300">Esperando inicio de simulacion...</p>
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col rounded-xl border border-slate-700 bg-slate-900/80 p-3">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-cyan-300">Tiempo {formatTime(snapshot.elapsedMs)}</p>
        <p className="text-sm text-slate-300">Activas: {snapshot.activeCount}</p>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-1">
        {snapshot.standings.map((row) => {
          const playerPick = playerByCountry.get(row.code);
          const rowStyle = playerPick
            ? {
                borderColor: playerPick.color,
                backgroundColor: `${playerPick.color}33`,
              }
            : undefined;

          return (
            <div
              key={row.code}
              className={`rounded-md border px-2 py-1 text-xs ${
                playerPick ? "" : "border-slate-700 bg-slate-800/70"
              }`}
              style={rowStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <CircleCountryFlag countryCode={row.code} className="size-6" />
                  <span className="min-w-0 truncate">
                    {row.name} ({row.code})
                    {playerPick ? (
                      <span className="ml-1 text-[10px] font-medium" style={{ color: playerPick.color }}>
                        [{playerPick.name}]
                      </span>
                    ) : null}
                  </span>
                </span>
                <span className={row.eliminated ? "text-rose-300" : "text-emerald-300"}>
                  {row.eliminated ? "Eliminado" : `${row.exits}/3`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
