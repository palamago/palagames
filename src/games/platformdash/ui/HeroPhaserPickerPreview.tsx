"use client";

import * as Phaser from "phaser";
import { useEffect, useRef } from "react";

import { getHeroAsset } from "@/games/platformdash/data/heroes";
import type { PlatformHeroId } from "@/games/platformdash/types";
import { assetUrl } from "@/lib/assetUrl";

const TILE = 32;

function createHeroPreviewScene(hero: ReturnType<typeof getHeroAsset>) {
  class HeroPreviewScene extends Phaser.Scene {
    constructor() {
      super({ key: `heroPickerPreview-${hero.id}` });
    }

    preload() {
      const base = `/games/platform-dash/sprites/${hero.folder}`;
      const p = hero.filePrefix;
      this.load.spritesheet(`idle-${hero.id}`, assetUrl(`${base}/${p}_Idle_4.png`), {
        frameWidth: TILE,
        frameHeight: TILE,
      });
    }

    create() {
      this.cameras.main.setBackgroundColor("rgba(0,0,0,0)");
      const key = `idle-${hero.id}`;
      const tex = this.textures.get(key);
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);

      const cw = this.scale.width;
      const ch = this.scale.height;

      const fit = Math.min(cw, ch) * 0.72;
      const scalePx = Math.max(3, Math.floor(fit / TILE));

      const sprite = this.add.sprite(cw / 2, ch / 2, key, 0);
      sprite.setOrigin(0.5, 0.5);
      sprite.setScale(scalePx);

      if (!this.anims.exists(`idle-loop-${hero.id}`)) {
        this.anims.create({
          key: `idle-loop-${hero.id}`,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
          frameRate: 8,
          repeat: -1,
        });
      }

      sprite.play(`idle-loop-${hero.id}`);
    }
  }

  return HeroPreviewScene;
}

type HeroPhaserPickerPreviewProps = {
  heroId: PlatformHeroId;
  width?: number;
  height?: number;
};

export function HeroPhaserPickerPreview({
  heroId,
  width = 276,
  height = 220,
}: HeroPhaserPickerPreviewProps) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const parent = parentRef.current;
    if (!parent) {
      return;
    }

    const hero = getHeroAsset(heroId);
    const PreviewSceneClass = createHeroPreviewScene(hero);

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent,
      width,
      height,
      transparent: true,
      render: {
        roundPixels: true,
      },
      scene: PreviewSceneClass,
    });

    const canvas = game.canvas as unknown as HTMLElement | undefined;
    if (canvas) {
      canvas.style.imageRendering = "pixelated";
    }

    return () => {
      game.destroy(true);
    };
  }, [heroId, width, height]);

  const hero = getHeroAsset(heroId);

  return (
    <div
      ref={parentRef}
      role="img"
      aria-label={`${hero.name}, vista previa en Phaser`}
      className="shrink-0 overflow-hidden rounded-md"
      style={{ width, height }}
    />
  );
}
