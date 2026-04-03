"use client";

import dynamic from "next/dynamic";

const WorldCupGame = dynamic(() => import("@/games/worldcup2026/WorldCupGame"), {
  ssr: false,
});

export function WorldCupEntry() {
  return <WorldCupGame />;
}
