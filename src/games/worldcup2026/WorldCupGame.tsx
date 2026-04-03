"use client";

import { useEffect, useRef, useState } from "react";
import type { Game } from "phaser";

import { WORLD_CUP_2026_COUNTRIES } from "@/games/worldcup2026/data/countries";
import { createWorldCupGame } from "@/games/worldcup2026/engine/createWorldCupGame";
import type { GameResult, GameSnapshot } from "@/games/worldcup2026/types";
import { CircleCountryFlag } from "@/games/worldcup2026/ui/CircleCountryFlag";
import { HudPanel } from "@/games/worldcup2026/ui/HudPanel";
import { PreGamePanel } from "@/games/worldcup2026/ui/PreGamePanel";
import { ResultsScreen } from "@/games/worldcup2026/ui/ResultsScreen";

type GamePhase = "pregame" | "running" | "finished";

type PlayerConfig = {
  name: string;
  countryCode: string;
  color: string;
};

type RoundConfig = {
  players: PlayerConfig[];
  selectedCountryCodes: string[];
};

type FloatingNotice = {
  id: string;
  text: string;
  countryCode: string;
  color: string;
};

const MAX_PLAYERS = 4;
const DEFAULT_PLAYER_COLORS = ["#ef4444", "#22c55e", "#3b82f6", "#f59e0b"];

export default function WorldCupGame() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const notifiedEliminationsRef = useRef<Set<string>>(new Set());

  const [phase, setPhase] = useState<GamePhase>("pregame");
  const [playerCount, setPlayerCount] = useState(1);
  const [playerNames, setPlayerNames] = useState<string[]>(Array.from({ length: MAX_PLAYERS }, () => ""));
  const [playerColors, setPlayerColors] = useState<string[]>([...DEFAULT_PLAYER_COLORS]);
  const [selections, setSelections] = useState<Array<string | null>>(
    Array.from({ length: MAX_PLAYERS }, () => null),
  );
  const [roundConfig, setRoundConfig] = useState<RoundConfig | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [floatingNotices, setFloatingNotices] = useState<FloatingNotice[]>([]);
  const [runId, setRunId] = useState(0);

  function getConfiguredPlayers(): PlayerConfig[] {
    const players: PlayerConfig[] = [];
    for (let i = 0; i < playerCount; i += 1) {
      const countryCode = selections[i];
      const name = playerNames[i]?.trim() ?? "";
      if (!countryCode || !name) {
        return [];
      }
      players.push({
        name,
        countryCode,
        color: playerColors[i] ?? DEFAULT_PLAYER_COLORS[i],
      });
    }
    return players;
  }

  useEffect(() => {
    if (phase !== "running" || !roundConfig || !mountRef.current) {
      return;
    }

    const mountNode = mountRef.current;
    const playerByCountry = new Map(roundConfig.players.map((player) => [player.countryCode, player]));
    const game = createWorldCupGame(mountNode, {
      countries: WORLD_CUP_2026_COUNTRIES,
      selectedCountryCodes: roundConfig.selectedCountryCodes,
      playerBorderColorByCountry: Object.fromEntries(
        roundConfig.players.map((player) => [player.countryCode, player.color]),
      ),
      onSnapshot: (nextSnapshot) => {
        nextSnapshot.standings.forEach((row) => {
          if (!row.eliminated || !row.isPlayerPick || notifiedEliminationsRef.current.has(row.code)) {
            return;
          }
          const player = playerByCountry.get(row.code);
          if (!player) {
            return;
          }

          notifiedEliminationsRef.current.add(row.code);
          const notice: FloatingNotice = {
            id: `${row.code}-${Date.now()}`,
            text: `${player.name} fue eliminado!`,
            countryCode: row.code,
            color: player.color,
          };
          setFloatingNotices((prev) => [...prev, notice]);
          setTimeout(() => {
            setFloatingNotices((prev) => prev.filter((item) => item.id !== notice.id));
          }, 2600);
        });
        setSnapshot(nextSnapshot);
      },
      onFinish: (nextResult) => {
        setResult(nextResult);
        setPhase("finished");
      },
    });
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [phase, roundConfig, runId]);

  useEffect(() => {
    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  function handlePlayerCountChange(count: number) {
    const clamped = Math.max(1, Math.min(MAX_PLAYERS, count));
    setPlayerCount(clamped);
    setSelections((prev) => {
      const next = [...prev];
      for (let i = clamped; i < MAX_PLAYERS; i += 1) {
        next[i] = null;
      }
      return next;
    });
    setPlayerNames((prev) => {
      const next = [...prev];
      for (let i = clamped; i < MAX_PLAYERS; i += 1) {
        next[i] = "";
      }
      return next;
    });
    setPlayerColors((prev) => {
      const next = [...prev];
      for (let i = clamped; i < MAX_PLAYERS; i += 1) {
        next[i] = DEFAULT_PLAYER_COLORS[i];
      }
      return next;
    });
  }

  function handlePlayerNameChange(playerIndex: number, name: string) {
    setPlayerNames((prev) => {
      const next = [...prev];
      next[playerIndex] = name;
      return next;
    });
  }

  function handleSelectionChange(playerIndex: number, countryCode: string) {
    setSelections((prev) => {
      const next = [...prev];
      next[playerIndex] = countryCode;
      return next;
    });
  }

  function handlePlayerColorChange(playerIndex: number, color: string) {
    setPlayerColors((prev) => {
      const next = [...prev];
      next[playerIndex] = color;
      return next;
    });
  }

  function startGame() {
    const selectedByPlayers = getConfiguredPlayers();
    if (selectedByPlayers.length !== playerCount) {
      return;
    }
    setSnapshot(null);
    setResult(null);
    setFloatingNotices([]);
    notifiedEliminationsRef.current = new Set();
    setRoundConfig({
      players: selectedByPlayers,
      selectedCountryCodes: selectedByPlayers.map((player) => player.countryCode),
    });
    setRunId((prev) => prev + 1);
    setPhase("running");
  }

  function restartToPreGame() {
    setPhase("pregame");
    setSnapshot(null);
    setResult(null);
    setFloatingNotices([]);
    notifiedEliminationsRef.current = new Set();
    setRoundConfig(null);
  }

  return (
    <div className="flex min-h-[calc(100vh-48px)] flex-col gap-4">
      <h1 className="text-2xl font-extrabold text-white md:text-3xl">Mundial 2026 Simulator</h1>

      {phase === "pregame" && (
        <PreGamePanel
          countries={WORLD_CUP_2026_COUNTRIES}
          playerCount={playerCount}
          onPlayerCountChange={handlePlayerCountChange}
          playerNames={playerNames}
          onPlayerNameChange={handlePlayerNameChange}
          playerColors={playerColors}
          onPlayerColorChange={handlePlayerColorChange}
          selections={selections}
          onSelectionChange={handleSelectionChange}
          onStart={startGame}
        />
      )}

      {phase === "running" && (
        <div className="grid h-[calc(100vh-140px)] min-h-[620px] grid-cols-1 gap-4 xl:grid-cols-[1fr_350px]">
          <div
            ref={mountRef}
            className="relative h-full min-h-[560px] overflow-hidden rounded-xl border border-slate-700 bg-slate-900"
          >
            <div className="pointer-events-none absolute left-1/2 top-3 z-30 flex -translate-x-1/2 flex-col gap-2">
              {floatingNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="float-notice flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-white shadow-xl"
                  style={{ backgroundColor: `${notice.color}dd`, border: `1px solid ${notice.color}` }}
                >
                  <CircleCountryFlag countryCode={notice.countryCode} className="size-7 shrink-0" />
                  <span className="whitespace-nowrap">{notice.text}</span>
                </div>
              ))}
            </div>
          </div>
          <HudPanel snapshot={snapshot} players={roundConfig?.players ?? []} />
        </div>
      )}

      {phase === "finished" && result && (
        <div className="space-y-4">
          <ResultsScreen result={result} players={roundConfig?.players ?? []} onRestart={restartToPreGame} />
          <button
            type="button"
            onClick={startGame}
            className="rounded-lg border border-cyan-500 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/15"
          >
            Repetir con mismas selecciones
          </button>
        </div>
      )}
    </div>
  );
}
