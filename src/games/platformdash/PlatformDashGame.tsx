"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Game } from "phaser";

import { PLATFORM_HEROES, getHeroAsset } from "@/games/platformdash/data/heroes";
import { createPlatformDashGame } from "@/games/platformdash/engine/createPlatformDashGame";
import { HeroIdlePickerPreview } from "@/games/platformdash/ui/HeroIdlePickerPreview";
import { HeroPhaserPickerPreview } from "@/games/platformdash/ui/HeroPhaserPickerPreview";
import type {
  EliminationCause,
  PlatformDashEndPayload,
  PlatformDashMetersPayload,
  PlatformHeroId,
} from "@/games/platformdash/types";

type Phase = "select" | "running" | "ended";

function endHeadline(payload: PlatformDashEndPayload): string {
  if (payload.reason !== "finish") return "Los dos han sido eliminados.";
  const bothFinishedAlive = !payload.metersPerPlayer.p0Eliminated && !payload.metersPerPlayer.p1Eliminated;
  return bothFinishedAlive
    ? "¡Victoria! Ambos tocaron la bandera."
    : "¡Victoria! La bandera se alza y termina la carrera (solo quedabas tú).";
}

function eliminationMotivoCell(cause: EliminationCause | null, matchWasVictory: boolean): ReactNode {
  if (matchWasVictory && cause === null) {
    return (
      <span className="inline-flex items-center gap-2">
        <span aria-hidden title="Bandera de meta">
          🏁
        </span>
        <span>Meta</span>
      </span>
    );
  }
  if (cause === null) return "—";
  const label: string = cause === "fall" ? "Caída / pozo" : cause === "spike" ? "Pinchos" : "Enemigo";
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden title="Eliminación">
        💀
      </span>
      <span>{label}</span>
    </span>
  );
}

function EndPanel({
  payload,
  onReplay,
  onRestart,
}: {
  payload: PlatformDashEndPayload;
  onReplay: () => void;
  onRestart: () => void;
}) {
  const victory = payload.reason === "finish";
  const p0 = payload.metersPerPlayer.p0;
  const p1 = payload.metersPerPlayer.p1;
  const p0LeadsDist = p0 > p1;
  const p1LeadsDist = p1 > p0;

  return (
    <div className="space-y-6 rounded-xl border border-amber-500/55 bg-gradient-to-br from-green-950/90 to-teal-900/95 p-5 shadow-lg shadow-teal-900/40 md:p-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-amber-200">Fin de carrera</p>
        <h2 className="mt-3 text-xl font-semibold text-white md:text-2xl">{endHeadline(payload)}</h2>

        <table className="mt-6 w-full table-fixed border-0 text-left text-sm [&_tbody_tr:last-child_th]:pb-0 [&_tbody_tr:last-child_td]:pb-0 [&_th]:pb-4 [&_th]:align-top [&_td]:pb-4 [&_td]:align-top">
          <colgroup>
            <col className="w-[38%]" />
            <col className="w-[22%]" />
            <col className="w-[40%]" />
          </colgroup>
          <tbody className="text-[13px] leading-snug text-slate-200 md:text-sm">
            <tr>
              <th scope="row" className="pr-4 font-semibold">
                <span className="text-blue-300">Jugador 1</span>
                {p0LeadsDist ? (
                  <span aria-label="Más metros recorridos" className="ml-2 inline-block" role="img" title="Más metros recorridos">
                    🏆
                  </span>
                ) : null}
              </th>
              <td className="whitespace-nowrap pr-4 font-semibold tabular-nums text-blue-200">{p0}&nbsp;m</td>
              <td className="text-slate-300">{eliminationMotivoCell(payload.deathCausePerPlayer.p0, victory)}</td>
            </tr>
            <tr>
              <th scope="row" className="pr-4 font-semibold">
                <span className="text-red-300">Jugador 2</span>
                {p1LeadsDist ? (
                  <span aria-label="Más metros recorridos" className="ml-2 inline-block" role="img" title="Más metros recorridos">
                    🏆
                  </span>
                ) : null}
              </th>
              <td className="whitespace-nowrap pr-4 font-semibold tabular-nums text-red-200">{p1}&nbsp;m</td>
              <td className="text-slate-300">{eliminationMotivoCell(payload.deathCausePerPlayer.p1, victory)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-green-950 transition hover:bg-emerald-300" onClick={onReplay}>
          Repetir partida mismos personajes
        </button>
        <button type="button" className="rounded-lg border border-teal-500 px-4 py-2 text-sm font-semibold text-teal-200 transition hover:bg-teal-500/25" onClick={onRestart}>
          Volver al reparto / personajes
        </button>
      </div>
    </div>
  );
}

function heroIndexMod(i: number, delta: number): number {
  return (i + delta + PLATFORM_HEROES.length) % PLATFORM_HEROES.length;
}

export default function PlatformDashGame() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const [phase, setPhase] = useState<Phase>("select");
  const [p0Index, setP0Index] = useState(0);
  const [p1Index, setP1Index] = useState(1);
  const [p0Locked, setP0Locked] = useState(false);
  const [p1Locked, setP1Locked] = useState(false);
  const [liveMeters, setLiveMeters] = useState<PlatformDashMetersPayload>({
    p0: 0,
    p1: 0,
    p0Eliminated: false,
    p1Eliminated: false,
  });
  const [payload, setPayload] = useState<PlatformDashEndPayload | null>(null);
  const [bootId, setBootId] = useState(0);
  const [countdownToStart, setCountdownToStart] = useState<number | null>(null);

  const p0HeroId: PlatformHeroId = PLATFORM_HEROES[p0Index]!.id;
  const p1HeroId: PlatformHeroId = PLATFORM_HEROES[p1Index]!.id;

  const selectKeyHandler = useCallback(
    (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key;

      if (!p0Locked && (key === "a" || key === "A")) {
        e.preventDefault();
        setP0Index((i) => heroIndexMod(i, -1));
        return;
      }
      if (!p0Locked && (key === "d" || key === "D")) {
        e.preventDefault();
        setP0Index((i) => heroIndexMod(i, 1));
        return;
      }
      if (key === "w" || key === "W") {
        e.preventDefault();
        setP0Locked(true);
        return;
      }
      if (key === "s" || key === "S") {
        e.preventDefault();
        setP0Locked(false);
        return;
      }

      if (!p1Locked && key === "ArrowLeft") {
        e.preventDefault();
        setP1Index((i) => heroIndexMod(i, -1));
        return;
      }
      if (!p1Locked && key === "ArrowRight") {
        e.preventDefault();
        setP1Index((i) => heroIndexMod(i, 1));
        return;
      }
      if (key === "ArrowUp") {
        e.preventDefault();
        setP1Locked(true);
        return;
      }
      if (key === "ArrowDown") {
        e.preventDefault();
        setP1Locked(false);
      }
    },
    [p0Locked, p1Locked],
  );

  useEffect(() => {
    if (phase !== "select") return;
    window.addEventListener("keydown", selectKeyHandler, { passive: false });
    return () => window.removeEventListener("keydown", selectKeyHandler);
  }, [phase, selectKeyHandler]);

  useLayoutEffect(() => {
    if (phase !== "select") return;
    if (!p0Locked || !p1Locked) {
      setCountdownToStart(null);
      return;
    }

    setCountdownToStart(3);
    let remaining = 3;
    const id = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(id);
        setCountdownToStart(null);
        setPayload(null);
        setLiveMeters({ p0: 0, p1: 0, p0Eliminated: false, p1Eliminated: false });
        setBootId((v) => v + 1);
        setPhase("running");
        return;
      }
      setCountdownToStart(remaining);
    }, 1000);

    return () => {
      window.clearInterval(id);
    };
  }, [phase, p0Locked, p1Locked]);

  useEffect(() => {
    if (phase !== "running" || !mountRef.current) return;

    const node = mountRef.current;

    const game = createPlatformDashGame(node, {
      heroes: [p0HeroId, p1HeroId],
      onMeters: setLiveMeters,
      onEnd: (data) => {
        setPayload(data);
        setPhase("ended");
      },
    });

    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [phase, p0HeroId, p1HeroId, bootId]);

  useEffect(() => {
    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  function replayRun() {
    setPayload(null);
    setLiveMeters({ p0: 0, p1: 0, p0Eliminated: false, p1Eliminated: false });
    setBootId((v) => v + 1);
    setPhase("running");
  }

  function restartSelect() {
    setPhase("select");
    setPayload(null);
    setCountdownToStart(null);
    setP0Locked(false);
    setP1Locked(false);
  }

  const readyCoop = p0Locked && p1Locked;

  return (
    <div className="flex min-h-[calc(100vh-48px)] flex-col gap-4">
      <h1 className="text-2xl font-extrabold md:text-3xl">Carrera de plataformas — Pixel Dash (cooperativo local)</h1>
      <p className="max-w-2xl text-sm text-slate-300 md:text-base">
        <span className="font-semibold text-slate-200">Dos jugadores, misma pantalla:</span>&nbsp;jugador&nbsp;1 con&nbsp;
        <span className="font-semibold text-blue-300">WASD</span> — salto <span className="font-semibold text-blue-300">W</span>;
        jugador&nbsp;2 con&nbsp;
        <span className="font-semibold text-red-300">flechas</span> — salto&nbsp;
        <span className="font-semibold text-red-300">↑</span>. Los dos deben tocar la bandera para ganar. Si uno es eliminado, el otro puede seguir; la partida termina cuando caen los dos.&nbsp;
        <span className="text-slate-400">Selección sólo por teclado (sin ratón).</span>
      </p>

      {phase === "select" && (
        <div className="relative flex flex-col gap-6 rounded-2xl border border-green-900/55 bg-green-950/40 p-4">
          {countdownToStart !== null && (
            <div
              aria-live="polite"
              aria-atomic="true"
              className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 rounded-[inherit] bg-slate-950/58 px-6 backdrop-blur-[3px]"
            >
              <p className="text-center text-[10px] font-bold uppercase tracking-[0.38em] text-amber-200/95">Empieza en</p>
              <p className="tabular-nums text-8xl font-black leading-none text-white drop-shadow-[0_6px_32px_rgb(251_191_36/55%)] sm:text-9xl">
                {countdownToStart}
              </p>
              <p className="max-w-[20rem] text-center text-xs font-semibold text-slate-200 sm:text-sm">
                <span className="text-blue-300">J1</span> · pulsa <kbd className="rounded bg-slate-800 px-1 py-px font-mono text-amber-200">S</kbd> para cancelar ·{" "}
                <span className="text-red-300">J2</span> · pulsa{" "}
                <kbd className="rounded bg-slate-800 px-1 py-px font-mono text-amber-200">↓</kbd> para cancelar
              </p>
            </div>
          )}

          <div className="flex flex-nowrap items-start justify-center gap-4 overflow-x-auto pb-2 sm:gap-8">
            {PLATFORM_HEROES.map((choice, idx) => {
              const previewScale = 3;
              const spritePx = 32 * previewScale;
              /** Caja algo mayor que el sprite para verlo más pequeño y centrado. */
              const boxPx = spritePx + 28;
              const j1Sel = idx === p0Index;
              const j2Sel = idx === p1Index;
              const bothSameHero = j1Sel && j2Sel;
              return (
                <div key={choice.id} className="flex min-w-[3.75rem] flex-col items-center text-center">
                  <span className="mb-0.5 line-clamp-2 max-w-[5.5rem] min-h-[2.75rem] px-0.5 text-xs font-semibold leading-snug text-emerald-300 sm:min-h-[3rem] sm:text-[13px]">
                    {choice.name}
                  </span>
                  <div className="relative flex shrink-0 items-center justify-center" style={{ width: boxPx, height: boxPx }}>
                    {(j1Sel || j2Sel) && (
                      <div
                        className="pointer-events-none absolute inset-[-3px] z-10 rounded-xl border-[3px]"
                        style={{
                          borderColor: bothSameHero ? "#9333ea" : j1Sel ? "#3b82f6" : "#ef4444",
                          boxShadow: bothSameHero
                            ? "0 0 16px rgba(147, 51, 234, 0.45)"
                            : j1Sel
                              ? "0 0 12px rgba(59, 130, 246, 0.35)"
                              : "0 0 12px rgba(239, 68, 68, 0.35)",
                        }}
                      />
                    )}
                    <div className="flex h-full w-full items-center justify-center">
                      <HeroIdlePickerPreview folder={choice.folder} filePrefix={choice.filePrefix} name={choice.name} animated={false} scale={previewScale} />
                    </div>
                  </div>
                  <div className="mt-1.5 flex h-[1.25rem] w-full shrink-0 items-center justify-center">
                    {bothSameHero ? (
                      <span className="text-[9px] font-bold tracking-wide sm:text-[10px]">
                        <span className="text-blue-400">J1</span>
                        <span className="text-slate-500">&nbsp;&amp;&nbsp;</span>
                        <span className="text-red-400">J2</span>
                      </span>
                    ) : j1Sel ? (
                      <span className="text-[9px] font-bold tracking-wide text-blue-400 sm:text-[10px]">J1</span>
                    ) : j2Sel ? (
                      <span className="text-[9px] font-bold tracking-wide text-red-400 sm:text-[10px]">J2</span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/85 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Seleccionados — vista previa</p>
            <div className="mt-4 flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-around">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="flex flex-col items-center gap-1">
                  <p className="text-[13px] font-black uppercase tracking-[0.34em] text-blue-400">Jugador 1</p>
                  <p className="max-w-[16rem] text-[11px] font-semibold text-blue-200">WASD · salto W</p>
                </div>
                <div className={`flex items-center justify-center rounded-lg border bg-gradient-to-br from-blue-950 via-blue-900/92 to-[#0f172c] p-2 ${p0Locked ? "border-blue-400 shadow-[0_0_18px_rgb(59_130_246/45%)]" : "border-blue-800/80"}`}>
                  <HeroPhaserPickerPreview heroId={p0HeroId} width={276} height={276} />
                </div>
                <span className="text-sm font-semibold text-blue-100">{getHeroAsset(p0HeroId).name}</span>
                <span className={`text-xs font-semibold sm:text-[13px] ${p0Locked ? "text-emerald-400" : "text-amber-200/95"}`}>
                  {p0Locked ? "✅ Listo" : "⏳ No confirmado · pulsa W"}
                </span>
              </div>
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="flex flex-col items-center gap-1">
                  <p className="text-[13px] font-black uppercase tracking-[0.34em] text-red-400">Jugador 2</p>
                  <p className="max-w-[16rem] text-[11px] font-semibold text-red-200">Flechas · salto ↑</p>
                </div>
                <div className={`flex items-center justify-center rounded-lg border bg-gradient-to-br from-red-950 via-red-950/90 to-[#1c0a0c] p-2 ${p1Locked ? "border-red-400 shadow-[0_0_18px_rgb(239_68_68/45%)]" : "border-red-900/80"}`}>
                  <HeroPhaserPickerPreview heroId={p1HeroId} width={276} height={276} />
                </div>
                <span className="text-sm font-semibold text-red-100">{getHeroAsset(p1HeroId).name}</span>
                <span className={`text-xs font-semibold sm:text-[13px] ${p1Locked ? "text-emerald-400" : "text-amber-200/95"}`}>
                  {p1Locked ? "✅ Listo" : "⏳ No confirmado · pulsa ↑"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === "running" && (
        <div className="relative h-[calc(100vh-220px)] min-h-[620px] w-full rounded-xl border border-slate-700 bg-sky-950/40 shadow-inner shadow-sky-950/70">
          <div className="pointer-events-none absolute right-4 top-3 z-20 flex max-w-[min(100vw-24px,22rem)] flex-col gap-1 rounded-xl bg-slate-900/95 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 shadow-lg sm:text-xs">
            <span className="inline-flex items-center gap-1">
              J1 (WASD)&nbsp;<span className="text-blue-400">{liveMeters.p0}&nbsp;m</span>
              {liveMeters.p0Eliminated ? (
                <span aria-hidden title="Eliminado" className="text-slate-200">
                  💀
                </span>
              ) : null}
            </span>
            <span className="inline-flex items-center gap-1">
              J2 (flechas)&nbsp;<span className="text-red-400">{liveMeters.p1}&nbsp;m</span>
              {liveMeters.p1Eliminated ? (
                <span aria-hidden title="Eliminado" className="text-slate-200">
                  💀
                </span>
              ) : null}
            </span>
          </div>
          <div ref={mountRef} className="h-full w-full rounded-xl bg-sky-200/70" />
        </div>
      )}

      {phase === "ended" && payload && <EndPanel payload={payload} onReplay={replayRun} onRestart={restartSelect} />}
    </div>
  );
}
