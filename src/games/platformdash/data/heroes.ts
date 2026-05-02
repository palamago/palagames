import type { PlatformHeroId } from "@/games/platformdash/types";

export type HeroAssetConfig = {
  id: PlatformHeroId;
  name: string;
  folder: string;
  /** Prefijo base de archivo CraftPix dentro de la carpeta. */
  filePrefix: string;
};

export const PLATFORM_HEROES: HeroAssetConfig[] = [
  { id: "pink", name: "Pink Rabbit", folder: "pink", filePrefix: "Pink_Monster" },
  { id: "owlet", name: "Spooky Ghost", folder: "owlet", filePrefix: "Owlet_Monster" },
  { id: "dude", name: "Anacleto", folder: "dude", filePrefix: "Dude_Monster" },
];

export function getHeroAsset(id: PlatformHeroId): HeroAssetConfig {
  const hero = PLATFORM_HEROES.find((h) => h.id === id);
  if (!hero) {
    return PLATFORM_HEROES[0]!;
  }
  return hero;
}
