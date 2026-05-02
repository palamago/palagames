"use client";

import dynamic from "next/dynamic";

const PlatformDashGame = dynamic(() => import("@/games/platformdash/PlatformDashGame"), {
  ssr: false,
});

export function PlatformDashEntry() {
  return <PlatformDashGame />;
}
