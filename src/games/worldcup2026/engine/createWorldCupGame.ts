import * as Phaser from "phaser";

import { WorldCupScene, type WorldCupSceneOptions } from "@/games/worldcup2026/engine/WorldCupScene";

export function createWorldCupGame(
  mountNode: HTMLDivElement,
  options: WorldCupSceneOptions,
): Phaser.Game {
  const scene = new WorldCupScene(options);

  const game = new Phaser.Game({
    // Canvas avoids WebGL framebuffer attachment issues on some GPUs/drivers.
    type: Phaser.CANVAS,
    parent: mountNode,
    width: mountNode.clientWidth,
    height: mountNode.clientHeight,
    backgroundColor: "#020617",
    physics: {
      default: "matter",
      matter: {
        gravity: { x: 0.11, y: 0.88 },
        enableSleeping: false,
      },
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene,
  });

  return game;
}
