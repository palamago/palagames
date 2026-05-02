export type PlatformHeroId = "pink" | "owlet" | "dude";

export type GameEndReason = "fall" | "spike" | "enemy" | "finish";

/** Muerte efectiva por peligros (sin victoria en meta). */
export type EliminationCause = Exclude<GameEndReason, "finish">;

export type PlatformDeathCausePerPlayer = {
  /** `null` cuando no hay eliminación (victoria en meta). */
  p0: EliminationCause | null;
  p1: EliminationCause | null;
};

export type PlatformDashMetersPayload = {
  /** Metros (~32 px cada uno) del jugador 1 — WASD. */
  p0: number;
  /** Metros del jugador 2 — flechas. */
  p1: number;
  /** Tras la animación de muerte y retirada del personaje en escena. */
  p0Eliminated: boolean;
  p1Eliminated: boolean;
};

export type PlatformDashEndPayload = {
  reason: GameEndReason;
  /** Suma de metros de J1 + J2 al terminar la partida. */
  meters: number;
  metersPerPlayer: PlatformDashMetersPayload;
  /** Causa registrada cuando cada jugador es eliminado; en victoria, ambos son `null`. */
  deathCausePerPlayer: PlatformDeathCausePerPlayer;
};
