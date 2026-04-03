export type Country = {
  code: string;
  name: string;
};

export type PlayerSelection = {
  playerIndex: number;
  countryCode: string;
};

export type CountryStanding = {
  code: string;
  name: string;
  exits: number;
  eliminated: boolean;
  alive: boolean;
  survivalMs: number;
  isPlayerPick: boolean;
};

export type GameSnapshot = {
  elapsedMs: number;
  championCode: string | null;
  activeCount: number;
  standings: CountryStanding[];
};

export type GameResult = {
  durationMs: number;
  championCode: string | null;
  standings: CountryStanding[];
};
