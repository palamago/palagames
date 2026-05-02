"use client";

import type { CSSProperties } from "react";

import { assetUrl } from "@/lib/assetUrl";

const BASE_FRAME_PX = 32;
const IDLE_FRAME_COUNT = 4;

type HeroIdlePickerPreviewProps = {
  folder: string;
  filePrefix: string;
  name: string;
  /** Si es false, muestra sólo el primer fotograma del idle (sin animación). */
  animated?: boolean;
  /** Escala sobre el frame de 32px de la tira CraftPix. */
  scale?: number;
};

export function HeroIdlePickerPreview({
  folder,
  filePrefix,
  name,
  animated = false,
  scale = 8,
}: HeroIdlePickerPreviewProps) {
  const fw = BASE_FRAME_PX * scale;
  const stripUrl = assetUrl(`/games/platform-dash/sprites/${folder}/${filePrefix}_Idle_4.png`);

  return (
    <div
      aria-label={animated ? `${name}, animación en reposo` : `${name}, vista estática`}
      className={`shrink-0 [image-rendering:pixelated]${animated ? " platformdash-hero-idle" : ""}`}
      role="img"
      style={
        {
          width: fw,
          height: fw,
          "--pd-fw": `${fw}px`,
          backgroundImage: `url("${stripUrl}")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "0 0",
          backgroundSize: `${BASE_FRAME_PX * IDLE_FRAME_COUNT * scale}px ${BASE_FRAME_PX * scale}px`,
        } as CSSProperties
      }
    />
  );
}
