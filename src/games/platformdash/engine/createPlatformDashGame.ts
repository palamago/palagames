import * as Phaser from "phaser";

import { PLATFORM_DASH_DEBUG_COLLIDERS, PlatformDashScene, type PlatformDashSceneOptions } from "@/games/platformdash/engine/PlatformDashScene";

export function createPlatformDashGame(mountNode: HTMLDivElement, options: PlatformDashSceneOptions): Phaser.Game {
  const scene = new PlatformDashScene(options);

  return new Phaser.Game({
    /** WebGL maneja mejor PNG en paleta (8‑bit indexed) que Canvas; así el parallax se pinta igual que en navegadores que lo soportan. */
    type: Phaser.AUTO,
    parent: mountNode,
    width: mountNode.clientWidth,
    height: mountNode.clientHeight,
    backgroundColor: "#87ceeb",
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 1400 },
        debug: PLATFORM_DASH_DEBUG_COLLIDERS,
      },
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene,
  });
}
