import * as Phaser from "phaser";

import { getHeroAsset } from "@/games/platformdash/data/heroes";
import type { EliminationCause, PlatformDashEndPayload, PlatformDashMetersPayload, PlatformHeroId } from "@/games/platformdash/types";
import { assetUrl } from "@/lib/assetUrl";

/** `true`: borde Arcade en jugadores, slimes y pinchos (el resto de cuerpos se ocultan en debug). Cambiar aquí durante desarrollo. */
export const PLATFORM_DASH_DEBUG_COLLIDERS = false;

const TILE = 32;
const HERO_DRAW_SCALE = 2;
const JUMP_VELOCITY_Y = -575;
const WORLD_WIDTH = 5200;
const PIXELS_PER_METER = TILE;
const PIT_KILL_Y = 780;
const LEVEL_METERS = Math.ceil(WORLD_WIDTH / PIXELS_PER_METER);
const GROUND_TOP_Y = 580;
const GROUND_BODY_H = 120;

const GROUND_SEGMENTS: { x0: number; x1: number }[] = [
  { x0: 0, x1: 760 },
  { x0: 980, x1: 2160 },
  { x0: 2160, x1: 2920 },
  { x0: 3080, x1: 3960 },
  { x0: 4100, x1: WORLD_WIDTH },
];

const FLOAT_PLATS: { cx: number; cy: number; w: number; h: number }[] = [
  { cx: 420, cy: 480, w: 120, h: 24 },
  { cx: 640, cy: 420, w: 96, h: 24 },
  { cx: 1480, cy: 450, w: 160, h: 24 },
  { cx: 1920, cy: 400, w: 96, h: 24 },
  { cx: 2540, cy: 430, w: 128, h: 24 },
  { cx: 2860, cy: 360, w: 160, h: 24 },
  { cx: 3300, cy: 420, w: 112, h: 24 },
  { cx: 3600, cy: 360, w: 128, h: 24 },
  { cx: 4440, cy: 400, w: 160, h: 24 },
];

const SPIKE_BANDS: { cx: number; w: number }[] = [
  { cx: 520, w: TILE },
  { cx: 1450, w: TILE * 2 },
  { cx: 2400, w: TILE },
  { cx: 3500, w: TILE * 2 },
  { cx: 4320, w: TILE },
];

const SLIME_PATCHES: { cx: number; cy: number; range: number; speed: number }[] = [
  { cx: 1180, cy: GROUND_TOP_Y - 24, range: 50, speed: 90 },
  { cx: 1880, cy: GROUND_TOP_Y - 24, range: 70, speed: 100 },
  { cx: 2700, cy: GROUND_TOP_Y - 24, range: 60, speed: 110 },
  { cx: 3450, cy: GROUND_TOP_Y - 24, range: 50, speed: 90 },
  { cx: 3740, cy: GROUND_TOP_Y - 24, range: 80, speed: 120 },
];

const GOAL_WORLD_X = WORLD_WIDTH - 120;
const FLAG_VISUAL_RAISE_PX = 78;
const FLAG_VISUAL_RAISE_DURATION_MS = 580;

/** Hoja CraftPix slime 512×256, rejilla 4×8 × 64px. Solo caminar lateral: filas 3 y 4, cols 1–4. */
const SLIME_SHEET_KEY = "enemy-slime2-walk-body";
const SLIME_FRAME_SIZE = 64;
/** Factor de escala del slime sobre el lienzo pixel-art base. */
const SLIME_WORLD_SCALE = 3;
/** Pies del slime sobre `slime.cy` (origen abajo-centro): acercarlo al suelo. */
const SLIME_FEET_CY_OFFSET = 26;
/** Píxeles de padding vacío entre el pie visible del slime y el borde inferior del celda 64×64 (sprite sheet tiene mucho aire negro debajo). */
const SLIME_FEET_MARGIN_BOTTOM_PX = 16;
/** Fila dentro del fotograma donde anclamos pie + hitbox (borde inferior del AABB ~= aquí − 1 en coords fuente). */
const SLIME_ANCHOR_ROW_Y = SLIME_FRAME_SIZE - SLIME_FEET_MARGIN_BOTTOM_PX;
/** Área daño dentro del fotograma 64×64 (coords fuente): base del rectángulo coincidiendo con pies visibles. */
const SLIME_HITBOX_W = 28;
const SLIME_HITBOX_H = 21;
const SLIME_HITBOX_OX = Math.floor((SLIME_FRAME_SIZE - SLIME_HITBOX_W) / 2);
const SLIME_HITBOX_OY = SLIME_ANCHOR_ROW_Y - SLIME_HITBOX_H;

/** Tamaño en pantalla de cada cristal-pinchazo (sprite anclado como antes pero el doble de alto/ancho). */
const SPIKE_DISPLAY_SIZE = TILE * 2;

/** Cristales aleatorios para pinchos (imágenes 64×64 px). */
const SPIKE_CRYSTAL_KEYS = ["hazard-crystal-red", "hazard-crystal-blue"] as const;

const PARALLAX_TILE_WORLD_W = WORLD_WIDTH + 4800;

const PARALLAX_TEX_W = 576;
const PARALLAX_TEX_H = 324;
/** Pie del mundo donde anclamos las bandas (borde inferior del sprite = suelo ficticio decorativo). */
const PARALLAX_STRIP_BOTTOM_Y = GROUND_TOP_Y + 72;
/** Para L2 queremos el borde de cámara: pegado al pie de la vista (cámara llega hasta y=720). */
const PARALLAX_L2_BOTTOM_Y = 720;
/** Altura del cielo de fondo (L5): cubre desde el suelo decorativo hacia arriba hasta tapar la zona visible. */
const PARALLAX_L5_DISPLAY_H = 1000;
/** L4 y L3 se muestran a tamaño nativo (PARALLAX_TEX_H) sobre L5 con su propia velocidad de parallax. */
const PARALLAX_STRIP_DISP_L1_H = 192;
/** Fracción de la textura fuente que se conserva desde el borde inferior para L1 (capa frontal, nos quedamos solo con la parte de musgo/arbustos). */
const PARALLAX_L1_BOTTOM_FRAC = 0.5;

/** Scroll de textura dentro del TileSprite: `tilePositionX = scrollX * mult`. L5 va aparte y no se mueve. */
const PARALLAX_L5_KEY = "pd-parallax-l5";
const PARALLAX_L5_FILE = "layer-05-near.png";

const PARALLAX_L4_KEY = "pd-parallax-l4";
const PARALLAX_L4_FILE = "layer-04.png";

const PARALLAX_L3_KEY = "pd-parallax-l3";
const PARALLAX_L3_FILE = "layer-03.png";

const PARALLAX_L2_KEY = "pd-parallax-l2";
const PARALLAX_L2_FILE = "layer-02.png";

const PARALLAX_L1_KEY = "pd-parallax-l1";
const PARALLAX_L1_FILE = "layer-01-far.png";

/** Efectos de sonido. Volumen recortado para no tapar la música/voz del juego. */
const SFX_DEATH_KEY = "pd-sfx-death-diablo";
const SFX_DEATH_FILE = "el-diablo.mp3";
const SFX_DEATH_VOLUME = 0.7;

const SFX_JUMP_KEY = "pd-sfx-jump";
const SFX_JUMP_FILE = "jump.mp3";
/** Más bajo que la muerte: el salto suena muchas veces y no debe dominar la mezcla. */
const SFX_JUMP_VOLUME = 0.45;

const SFX_WIN_KEY = "pd-sfx-win";
const SFX_WIN_FILE = "win.mp3";
const SFX_WIN_VOLUME = 0.8;

/** Tiempo (ms) que se muestra "FIN DE PARTIDA" antes de saltar a la pantalla final — suficiente para oír el sfx de la última muerte / jingle de victoria. */
const END_OF_GAME_OVERLAY_MS = 4400;

/**
 * Velocidad de paralaje. La banda usa scrollFactor=1 y `tilePositionX = scrollX * mult`,
 * combinado con el escalado de la textura. El desplazamiento por píxel de cámara es
 * `-(1 + tileScaleX * mult)`. Mults negativos → capas mucho más lentas que el mundo (fondo lejano).
 */
const PARALLAX_MULT_L4 = -0.28;
const PARALLAX_MULT_L3 = -0.22;
/** L2 sin escalar (tileScaleX=1) → drift = -(1 + mult). −0.70 da drift ≈ −0.30, apenas más lento que L3 (−0.32). */
const PARALLAX_MULT_L2 = -0.70;
/** Delante del juego Phaser — más rápido = más cercano visualmente. */
const PARALLAX_MULT_L1 = 4;

const PARALLAX_DEPTH_L5 = -170;
const PARALLAX_DEPTH_L4 = -166;
const PARALLAX_DEPTH_L3 = -162;
/** Por delante de plataformas (11) y slimes (12), por detrás de jugadores (14). */
const PARALLAX_DEPTH_L2_FG = 13;
/** Frente del mundo: muy por encima de plataformas (11), jugadores (14) y meta. */
const PARALLAX_DEPTH_L1_FG = 55;
export type PlatformDashSceneOptions = {
  heroes: readonly [PlatformHeroId, PlatformHeroId];
  onMeters: (meters: PlatformDashMetersPayload) => void;
  onEnd: (payload: PlatformDashEndPayload) => void;
};

type RunnerSlot = 0 | 1;

export class PlatformDashScene extends Phaser.Scene {
  private readonly options: PlatformDashSceneOptions;

  private runners!: [Phaser.Types.Physics.Arcade.SpriteWithDynamicBody, Phaser.Types.Physics.Arcade.SpriteWithDynamicBody];

  private runnerLabels!: [Phaser.GameObjects.Text | null, Phaser.GameObjects.Text | null];

  private platforms!: Phaser.Physics.Arcade.StaticGroup;

  private spikes!: Phaser.Physics.Arcade.StaticGroup;

  private hurts!: Phaser.Physics.Arcade.Group;

  private goalCollider!: Phaser.GameObjects.Rectangle;

  private camTarget!: Phaser.GameObjects.Rectangle;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  private keyA!: Phaser.Input.Keyboard.Key;

  private keyD!: Phaser.Input.Keyboard.Key;

  private keyWJump!: Phaser.Input.Keyboard.Key;

  private keySDance!: Phaser.Input.Keyboard.Key;

  /** Por slot: jugador detenido en bucle de baile (S/↓ o por meta tocada). */
  private dancing: [boolean, boolean] = [false, false];

  private finished = false;

  /** Última causa de eliminación (se envía al terminar cuando ambos han caído). */
  private lastEliminationReason: EliminationCause = "fall";

  private metersPeak: [number, number] = [0, 0];

  private jumpsRemaining: [number, number] = [2, 2];

  private runnerDead: [boolean, boolean] = [false, false];

  /** Sprite y etiqueta retirados de la escena al terminar la animación de muerte. */
  private runnerPurged: [boolean, boolean] = [false, false];

  /** Estado para el HUD React (metro + emoji). */
  private eliminatedForHud: [boolean, boolean] = [false, false];

  /** Por slot: causa de muerte si ya murió (`null` si sigue vivo o no llegó a morir antes del fin victoria). */
  private eliminationCausePerSlot: [EliminationCause | null, EliminationCause | null] = [null, null];

  /** Ha entrado alguna vez en el trigger de meta mientras ese jugador estaba vivo. */
  private goalTouchedEver: [boolean, boolean] = [false, false];

  /** Entre disparo del tween de bandera y `finishVictory`. */
  private victoryAnimating = false;

  private flagBannerPieces!: readonly [Phaser.GameObjects.Rectangle, Phaser.GameObjects.Rectangle];

  /** Capas parallax: velocidad proporcional al scroll de la cámara sobre `tilePositionX`. */
  private parallaxScrollBands: { tile: Phaser.GameObjects.TileSprite; mult: number }[] = [];

  constructor(options: PlatformDashSceneOptions) {
    super({ key: "platform-dash-scene" });
    this.options = options;
  }

  private sheetKey(slot: RunnerSlot, name: string): string {
    return `h${slot}-${name}`;
  }

  preload() {
    for (let slot = 0; slot < 2; slot += 1) {
      const hero = getHeroAsset(this.options.heroes[slot]!);
      const base = `/games/platform-dash/sprites/${hero.folder}`;
      const p = hero.filePrefix;
      const strips = [
        [`${p}_Idle_4`, "idle"],
        [`${p}_Run_6`, "run"],
        [`${p}_Jump_8`, "jump"],
        [`${p}_Death_8`, "death"],
        [`${p}_Climb_4`, "dance"],
      ] as const;
      for (const [fileBase, suffix] of strips) {
        this.load.spritesheet(this.sheetKey(slot as RunnerSlot, suffix), assetUrl(`${base}/${fileBase}.png`), {
          frameWidth: TILE,
          frameHeight: TILE,
        });
      }
    }

    this.load.spritesheet(
      SLIME_SHEET_KEY,
      assetUrl("/games/platform-dash/sprites/enemies/Slime2_Walk_body.png"),
      {
        frameWidth: SLIME_FRAME_SIZE,
        frameHeight: SLIME_FRAME_SIZE,
      },
    );

    for (const [key, file] of [
      [SPIKE_CRYSTAL_KEYS[0], "crystal_red.png"],
      [SPIKE_CRYSTAL_KEYS[1], "crystal_blue.png"],
    ] as const) {
      this.load.image(key, assetUrl(`/games/platform-dash/sprites/obstacles/${file}`));
    }

    for (const [key, file] of [
      [PARALLAX_L5_KEY, PARALLAX_L5_FILE],
      [PARALLAX_L4_KEY, PARALLAX_L4_FILE],
      [PARALLAX_L3_KEY, PARALLAX_L3_FILE],
      [PARALLAX_L2_KEY, PARALLAX_L2_FILE],
      [PARALLAX_L1_KEY, PARALLAX_L1_FILE],
    ] as const) {
      this.load.image(key, assetUrl(`/games/platform-dash/sprites/parallax/${file}`));
    }

    this.load.audio(SFX_DEATH_KEY, assetUrl(`/games/platform-dash/audio/${SFX_DEATH_FILE}`));
    this.load.audio(SFX_JUMP_KEY, assetUrl(`/games/platform-dash/audio/${SFX_JUMP_FILE}`));
    this.load.audio(SFX_WIN_KEY, assetUrl(`/games/platform-dash/audio/${SFX_WIN_FILE}`));
  }

  create() {
    this.ensureTextures();
    this.applySpikeCrystalTextureFilters();

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 720);
    this.physics.world.setBounds(0, -200, WORLD_WIDTH, 1200);

    this.decorateSky();

    this.platforms = this.physics.add.staticGroup();
    for (const seg of GROUND_SEGMENTS) {
      const w = seg.x1 - seg.x0;
      const cx = seg.x0 + w / 2;
      const cy = GROUND_TOP_Y + GROUND_BODY_H / 2;
      this.addStonePlatform(cx, cy, w + 4, GROUND_BODY_H);
    }
    for (const fl of FLOAT_PLATS) {
      this.addGrassPlatform(fl.cx, fl.cy, fl.w, fl.h);
    }

    this.platforms.children.iterate((obj) => {
      const go = obj as unknown as { setDepth: (depth: number) => void };
      go.setDepth(11);
      return true;
    });

    this.spikes = this.physics.add.staticGroup();
    for (const spike of SPIKE_BANDS) {
      this.addSpikes(spike.cx, GROUND_TOP_Y - 14, spike.w);
    }

    const goalCx = GOAL_WORLD_X + 56;
    const goalCy = GROUND_TOP_Y - 120;
    this.goalCollider = this.add.rectangle(goalCx, goalCy, TILE * 4, TILE * 8, 0x22d3ee, 0);
    this.goalCollider.setDepth(-0.5);
    this.physics.add.existing(this.goalCollider, true);
    this.addFlagPoleVisual(GOAL_WORLD_X + 40, GROUND_TOP_Y);

    this.hurts = this.physics.add.group({
      allowGravity: false,
      immovable: true,
      bounceX: 0,
      bounceY: 0,
    });
    this.registerSlimeEnemyWalkAnims();
    this.buildSlimes();

    this.runners = this.buildRunnersPair();

    for (let slot = 0; slot < 2; slot += 1) {
      const s = slot as RunnerSlot;
      const r = this.runners[s];
      this.physics.add.collider(r, this.platforms);
      this.physics.add.overlap(r, this.spikes, () => this.killRunner(s, "spike"));
      this.physics.add.overlap(r, this.hurts, () => this.killRunner(s, "enemy"));
    }

    this.applyArcadeColliderDebugBodies();

    const keyboard = this.input.keyboard!;
    this.cursors = keyboard.createCursorKeys();
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyWJump = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keySDance = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);

    const mid = (this.runners[0].x + this.runners[1].x) * 0.5;
    const midY = Math.min(this.runners[0].y, this.runners[1].y) - 120;
    this.camTarget = this.add.rectangle(mid, midY, 16, 16, 0xff0000, 0).setOrigin(0.5);

    this.cameras.main.startFollow(this.camTarget, true, 0.14, 0.11);
    this.cameras.main.followOffset.set(-Math.min(this.scale.width / 10, 100), Math.min(this.scale.height / 6, 80));
    this.cameras.main.setDeadzone(Math.min(this.scale.width * 0.2, 200), Math.min(this.scale.height * 0.3, 160));
    this.cameras.main.setRoundPixels(true);

    this.runnerLabels = this.createRunnerLabels();

    this.addParallaxLayer2();
    this.addForegroundParallaxLayer1();
  }

  /** Con `PLATFORM_DASH_DEBUG_COLLIDERS`, muestra sólo héroe + slime en el overlay de física Arcade. */
  private applyArcadeColliderDebugBodies(): void {
    if (!PLATFORM_DASH_DEBUG_COLLIDERS) return;

    const hideDbg = (ab: unknown): void => {
      const body = ab as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody | null | undefined;
      if (!body) return;
      body.debugShowBody = false;
    };

    this.platforms.children.iterate((obj) => {
      hideDbg((obj as Phaser.Types.Physics.Arcade.GameObjectWithBody).body);
      return true;
    });
    this.spikes.children.iterate((obj) => {
      const sb = (obj as Phaser.Types.Physics.Arcade.GameObjectWithBody).body as
        | Phaser.Physics.Arcade.StaticBody
        | null
        | undefined;
      if (sb) {
        sb.debugShowBody = true;
        sb.debugBodyColor = 0xff3366;
      }
      return true;
    });

    hideDbg(this.goalCollider.body);

    for (const slot of [0, 1] as RunnerSlot[]) {
      const bod = this.runners[slot].body as Phaser.Physics.Arcade.Body;
      bod.debugShowBody = true;
      bod.debugBodyColor = slot === 0 ? 0x00b4ff : 0xff5555;
    }

    this.hurts.children.iterate((obj) => {
      const eb = (obj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body | null;
      if (eb) {
        eb.debugShowBody = true;
        eb.debugBodyColor = 0xffaa22;
      }
      return true;
    });
  }

  private createRunnerLabels(): [Phaser.GameObjects.Text | null, Phaser.GameObjects.Text | null] {
    const base: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: "system-ui, sans-serif",
      fontSize: "13px",
      fontStyle: "900",
      stroke: "#0f172a",
      strokeThickness: 4,
    };
    const j1 = this.add.text(0, 0, "J1", { ...base, color: "#60a5fa" }).setOrigin(0.5, 1).setDepth(80);
    const j2 = this.add.text(0, 0, "J2", { ...base, color: "#f87171" }).setOrigin(0.5, 1).setDepth(80);
    return [j1, j2];
  }

  private refreshRunnerLabelsWorld(): void {
    const above = TILE * HERO_DRAW_SCALE + 8;
    for (let slot = 0; slot < 2; slot += 1) {
      if (this.runnerPurged[slot]) continue;
      const label = this.runnerLabels[slot];
      const r = this.runners[slot];
      if (!label || !r || !r.active) continue;
      label.setPosition(r.x, r.y - above);
    }
  }

  private buildRunnersPair() {
    const runners = [] as Phaser.Types.Physics.Arcade.SpriteWithDynamicBody[];

    const spawnYs = [GROUND_TOP_Y - 180, GROUND_TOP_Y - 185];
    const spawnXs = [130, 220];

    for (let slot = 0; slot < 2; slot += 1) {
      const s = slot as RunnerSlot;
      const ik = this.sheetKey(s, "idle");
      const rk = this.sheetKey(s, "run");
      const jk = this.sheetKey(s, "jump");
      const dk = this.sheetKey(s, "death");
      const danceK = this.sheetKey(s, "dance");
      const texIdle = this.textures.get(ik);
      texIdle.setFilter(Phaser.Textures.FilterMode.NEAREST);

      this.anims.create({
        key: `loop-idle-${s}`,
        frames: this.anims.generateFrameNumbers(ik, { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
      this.anims.create({
        key: `loop-run-${s}`,
        frames: this.anims.generateFrameNumbers(rk, { start: 0, end: 5 }),
        frameRate: 11,
        repeat: -1,
      });
      this.anims.create({
        key: `seq-air-${s}`,
        frames: this.anims.generateFrameNumbers(jk, { start: 0, end: 7 }),
        frameRate: 14,
        repeat: 0,
      });
      this.anims.create({
        key: `seq-death-${s}`,
        frames: this.anims.generateFrameNumbers(dk, { start: 0, end: 7 }),
        frameRate: 13,
        repeat: 0,
      });
      this.anims.create({
        key: `loop-dance-${s}`,
        frames: this.anims.generateFrameNumbers(danceK, { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });

      const sp = this.physics.add.sprite(spawnXs[s]!, spawnYs[s]!, ik);
      sp.setScale(HERO_DRAW_SCALE);
      sp.setDrag(750, 0);
      sp.setOrigin(0.5, 1);
      const body = sp.body as Phaser.Physics.Arcade.Body;
      body.setCollideWorldBounds(true);
      body.setMaxVelocity(320, 800);
      sp.body.setOffset(10, 4);
      sp.body.setSize(18, 24, false);
      sp.play(`loop-idle-${s}`);
      sp.setDepth(14);
      runners.push(sp);
    }

    return [runners[0]!, runners[1]!] as [
      Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
      Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    ];
  }

  update(_time: number, deltaMs: number) {
    this.advanceParallaxScroll();

    if (!this.finished) {
      this.updateEnemyPatrol(deltaMs);
      if (!this.runnerDead[0]) this.integrateRunner(0);
      if (!this.runnerDead[1]) this.integrateRunner(1);

      if (!this.victoryAnimating) {
        this.accumulateGoalTouches();
        if (this.metGoalVictoryRule()) {
          this.raiseFlagAndFinishVictory();
        } else {
          if (!this.runnerDead[0]) this.checkFall(0);
          if (!this.runnerDead[1]) this.checkFall(1);

          let gx = 0;
          let gy = 0;
          let nFollow = 0;
          for (let i = 0; i < 2; i += 1) {
            if (this.runnerPurged[i]) continue;
            gx += this.runners[i].x;
            gy += this.runners[i].y;
            nFollow += 1;
          }
          if (nFollow > 0) {
            gx /= nFollow;
            gy /= nFollow;
            this.camTarget.setPosition(gx, gy - 100);
          }
        }
      }
    }

    void _time;
    this.refreshRunnerLabelsWorld();
  }

  /** Parallax estable: mover textura dentro del TileSprite (scrollFactor siempre 1). */
  private advanceParallaxScroll(): void {
    const sx = this.cameras.main.scrollX;
    for (const band of this.parallaxScrollBands) {
      band.tile.tilePositionX = sx * band.mult;
    }
  }

  private runnerSlotPlaying(slot: RunnerSlot): boolean {
    return !this.runnerDead[slot] && !this.runnerPurged[slot] && this.runners[slot].active;
  }

  private accumulateGoalTouches(): void {
    const gr = this.goalCollider.getBounds();
    for (const slot of [0, 1] as RunnerSlot[]) {
      if (!this.runnerSlotPlaying(slot)) continue;
      const b = this.runners[slot].getBounds();
      if (Phaser.Geom.Intersects.RectangleToRectangle(b, gr)) {
        this.goalTouchedEver[slot] = true;
        if (!this.dancing[slot]) this.startDancing(slot);
      }
    }
  }

  /** Reproduce un SFX por clave. Tolerante: si el cache no tiene el audio (carga fallida), no rompe la escena. */
  private playSfx(key: string, volume: number): void {
    if (!this.cache.audio.exists(key)) return;
    this.sound.play(key, { volume });
  }

  /** Banner fijo a cámara con "FIN DE PARTIDA" antes de cerrar la partida. */
  private endOfGameOverlayShown = false;

  private showEndOfGameOverlay(): void {
    if (this.endOfGameOverlayShown) return;
    this.endOfGameOverlayShown = true;
    const cam = this.cameras.main;
    const cw = cam.width;
    const ch = cam.height;
    const cx = cw / 2;
    const cy = ch / 2;

    const dim = this.add.rectangle(cx, cy, cw + 8, ch + 8, 0x000000, 0.45)
      .setScrollFactor(0)
      .setDepth(220);
    const banner = this.add.rectangle(cx, cy, Math.min(cw - 32, 720), 132, 0x0f172a, 0.92)
      .setStrokeStyle(3, 0xfde68a, 0.95)
      .setScrollFactor(0)
      .setDepth(221);
    const text = this.add.text(cx, cy, "FIN DE PARTIDA", {
      fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
      fontSize: "52px",
      fontStyle: "900",
      color: "#fde68a",
      stroke: "#0f172a",
      strokeThickness: 8,
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(222);

    dim.setAlpha(0);
    banner.setAlpha(0);
    text.setAlpha(0);
    text.setScale(0.85);
    this.tweens.add({ targets: [dim, banner, text], alpha: 1, duration: 280, ease: "Sine.easeOut" });
    this.tweens.add({ targets: text, scale: 1, duration: 360, ease: "Back.easeOut" });
  }

  /** Detiene al jugador y arranca el bucle de baile (Climb_4). */
  private startDancing(slot: RunnerSlot): void {
    this.dancing[slot] = true;
    const r = this.runners[slot];
    if (!r || !r.active) return;
    const body = r.body as Phaser.Physics.Arcade.Body;
    body.setAccelerationX(0);
    body.setVelocityX(0);
    if (r.anims.currentAnim?.key !== `loop-dance-${slot}`) {
      r.play(`loop-dance-${slot}`, true);
    }
  }

  /**
   * Un superviviente basta tocando meta si el compañero murió; si ambos vivos, cada uno debe
   * haber tocado la meta al menos una vez (no tienen por qué estar a la vez en el momento del fin).
   */
  private metGoalVictoryRule(): boolean {
    const p0 = this.runnerSlotPlaying(0);
    const p1 = this.runnerSlotPlaying(1);
    if (!p0 && !p1) return false;
    if (p0 && p1) return this.goalTouchedEver[0] && this.goalTouchedEver[1];
    if (p0) return this.goalTouchedEver[0];
    return this.goalTouchedEver[1];
  }

  private raiseFlagAndFinishVictory(): void {
    if (this.finished || this.victoryAnimating) return;
    this.victoryAnimating = true;
    this.playSfx(SFX_WIN_KEY, SFX_WIN_VOLUME);

    for (const slot of [0, 1] as RunnerSlot[]) {
      if (!this.runnerSlotPlaying(slot)) continue;
      const b = this.runners[slot].body as Phaser.Physics.Arcade.Body;
      b.setAccelerationX(0);
      b.setVelocity(0, 0);
      this.startDancing(slot);
    }

    this.physics.pause();

    const [fab, flap] = this.flagBannerPieces;
    this.tweens.add({
      targets: [fab, flap],
      y: `-=${FLAG_VISUAL_RAISE_PX}`,
      duration: FLAG_VISUAL_RAISE_DURATION_MS,
      ease: "Sine.easeOut",
      onComplete: () => {
        if (!this.finished) this.finishVictory();
      },
    });
  }

  private integrateRunner(slot: RunnerSlot) {
    if (this.finished || this.victoryAnimating) return;
    if (this.runnerPurged[slot]) return;
    const player = this.runners[slot];
    const body = player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.touching.down || body.blocked.down;
    if (onGround && body.velocity.y >= -8) {
      this.jumpsRemaining[slot] = 2;
    }

    let leftHeld = false;
    let rightHeld = false;
    let jumpHeld = false;
    let jumpJustPressed = false;
    let downJustPressed = false;

    if (slot === 0) {
      leftHeld = !!(this.keyA?.isDown);
      rightHeld = !!(this.keyD?.isDown);
      jumpHeld = !!(this.keyWJump?.isDown);
      jumpJustPressed = Phaser.Input.Keyboard.JustDown(this.keyWJump);
      downJustPressed = Phaser.Input.Keyboard.JustDown(this.keySDance);
    } else {
      leftHeld = !!(this.cursors.left?.isDown);
      rightHeld = !!(this.cursors.right?.isDown);
      jumpHeld = !!(this.cursors.up?.isDown);
      jumpJustPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up!);
      downJustPressed = Phaser.Input.Keyboard.JustDown(this.cursors.down!);
    }

    if (downJustPressed && onGround && !this.dancing[slot]) {
      this.startDancing(slot);
      return;
    }

    if (this.dancing[slot]) {
      const lockedByGoal = this.goalTouchedEver[slot];
      const wantsToBreak = !lockedByGoal && (leftHeld || rightHeld || jumpHeld);
      if (wantsToBreak) {
        this.dancing[slot] = false;
      } else {
        body.setAccelerationX(0);
        body.setVelocityX(0);
        if (player.anims.currentAnim?.key !== `loop-dance-${slot}`) {
          player.play(`loop-dance-${slot}`, true);
        }
        return;
      }
    }

    let jumped = false;
    if (jumpJustPressed && this.jumpsRemaining[slot] > 0) {
      jumped = true;
    }

    if (jumped) {
      body.setVelocityY(JUMP_VELOCITY_Y);
      this.jumpsRemaining[slot] -= 1;
      player.play(`seq-air-${slot}`, true);
      this.playSfx(SFX_JUMP_KEY, SFX_JUMP_VOLUME);
    }

    let ax = 0;

    if (leftHeld) ax -= 660;
    if (rightHeld) ax += 660;
    body.setAccelerationX(ax);

    if (rightHeld && !leftHeld) {
      player.setFlipX(false);
    } else if (leftHeld && !rightHeld) {
      player.setFlipX(true);
    } else if (!leftHeld && !rightHeld) {
      const vx = body.velocity.x;
      if (vx < -35) player.setFlipX(true);
      else if (vx > 35) player.setFlipX(false);
    }

    if (body.touching.down || body.blocked.down) {
      if (Math.abs(body.velocity.x) > 48) {
        if (player.anims.currentAnim?.key !== `loop-run-${slot}`) {
          player.play(`loop-run-${slot}`, true);
        }
      } else if (player.anims.currentAnim?.key !== `loop-idle-${slot}`) {
        player.play(`loop-idle-${slot}`, true);
      }
    } else if (body.velocity.y > 40 && player.anims.currentAnim?.key !== `seq-air-${slot}`) {
      player.play(`seq-air-${slot}`, true);
    }

    const meters = Math.max(0, Math.floor(player.x / PIXELS_PER_METER));
    if (meters > this.metersPeak[slot]) {
      this.metersPeak[slot] = meters;
      this.emitMeters();
    }
  }

  private emitMeters(): void {
    const p0 = Math.min(this.metersPeak[0], LEVEL_METERS);
    const p1 = Math.min(this.metersPeak[1], LEVEL_METERS);
    this.options.onMeters({
      p0,
      p1,
      p0Eliminated: this.eliminatedForHud[0],
      p1Eliminated: this.eliminatedForHud[1],
    });
  }

  private computeFinalMetersPerPlayer(): PlatformDashMetersPayload {
    return {
      p0: Math.min(this.metersPeak[0], LEVEL_METERS),
      p1: Math.min(this.metersPeak[1], LEVEL_METERS),
      p0Eliminated: true,
      p1Eliminated: true,
    };
  }

  private checkFall(slot: RunnerSlot) {
    if (this.runnerPurged[slot] || this.victoryAnimating) return;
    if (this.runners[slot].y > PIT_KILL_Y) {
      this.killRunner(slot, "fall");
    }
  }

  private tryFinalizeBothEliminated(): void {
    if (this.finished) return;
    if (!this.runnerDead[0] || !this.runnerDead[1]) return;
    this.finished = true;
    for (let s = 0; s < 2; s += 1) {
      if (this.runnerPurged[s]) continue;
      const r = this.runners[s];
      if (!r || !r.active) continue;
      const b = r.body as Phaser.Physics.Arcade.Body;
      b.setAccelerationX(0);
      b.setVelocity(0, 0);
      b.setAllowGravity(false);
    }
    this.physics.pause();
    const metersPerPlayer = this.computeFinalMetersPerPlayer();
    const metersTotal = metersPerPlayer.p0 + metersPerPlayer.p1;
    this.showEndOfGameOverlay();
    this.time.delayedCall(END_OF_GAME_OVERLAY_MS, () => {
      this.options.onEnd({
        reason: this.lastEliminationReason,
        meters: metersTotal,
        metersPerPlayer,
        deathCausePerPlayer: { p0: this.eliminationCausePerSlot[0], p1: this.eliminationCausePerSlot[1] },
      });
    });
  }

  private killRunner(slot: RunnerSlot, reason: EliminationCause) {
    if (this.finished || this.victoryAnimating || this.runnerDead[slot]) return;
    this.playSfx(SFX_DEATH_KEY, SFX_DEATH_VOLUME);
    this.lastEliminationReason = reason;
    this.eliminationCausePerSlot[slot] = reason;
    this.runnerDead[slot] = true;
    this.goalTouchedEver = [false, false];

    const snap = Math.min(Math.max(this.metersPeak[slot], Math.floor(this.runners[slot].x / PIXELS_PER_METER)), LEVEL_METERS);
    this.metersPeak[slot] = snap;
    this.emitMeters();

    const victim = this.runners[slot];
    const body = victim.body as Phaser.Physics.Arcade.Body;
    body.setAccelerationX(0);
    body.setVelocity(0, 0);
    body.setAllowGravity(false);

    let signaled = false;
    const diedSlot = slot;
    const bump = (): void => {
      if (signaled) return;
      signaled = true;
      this.removeRunnerFromWorldAfterDeath(diedSlot);
      this.emitMeters();
      this.tryFinalizeBothEliminated();
    };

    victim.once(Phaser.Animations.Events.ANIMATION_COMPLETE, bump);
    victim.play(`seq-death-${slot}`, true);
    this.time.delayedCall(900, bump);
  }

  /** Tras la animación de muerte: HUD con 💀 en metros y borra sprite + etiqueta del slot. */
  private removeRunnerFromWorldAfterDeath(slot: RunnerSlot): void {
    if (this.runnerPurged[slot]) return;
    this.runnerPurged[slot] = true;
    this.eliminatedForHud[slot] = true;

    const lbl = this.runnerLabels[slot];
    if (lbl) {
      lbl.destroy();
      this.runnerLabels[slot] = null;
    }

    const sprite = this.runners[slot];
    if (sprite && sprite.active) {
      sprite.destroy();
    }
  }

  private finishVictory(): void {
    if (this.finished) return;
    this.finished = true;
    this.victoryAnimating = false;

    for (const s of [0, 1] as RunnerSlot[]) {
      const sp = this.runners[s];
      if (!sp.active || this.runnerPurged[s]) continue;
      const body = sp.body as Phaser.Physics.Arcade.Body;
      body.setAccelerationX(0);
      body.setVelocity(0);
      this.dancing[s] = true;
      if (sp.anims.currentAnim?.key !== `loop-dance-${s}`) {
        sp.play(`loop-dance-${s}`, true);
      }
    }

    const p0m = Math.min(this.metersPeak[0], LEVEL_METERS);
    const p1m = Math.min(this.metersPeak[1], LEVEL_METERS);
    const finalMetersPer = {
      p0: p0m,
      p1: p1m,
      p0Eliminated: this.eliminatedForHud[0],
      p1Eliminated: this.eliminatedForHud[1],
    } satisfies PlatformDashMetersPayload;

    this.physics.pause();
    this.showEndOfGameOverlay();
    this.time.delayedCall(END_OF_GAME_OVERLAY_MS, () => {
      this.options.onEnd({
        reason: "finish",
        meters: p0m + p1m,
        metersPerPlayer: finalMetersPer,
        deathCausePerPlayer: {
          p0: this.eliminatedForHud[0] ? this.eliminationCausePerSlot[0] : null,
          p1: this.eliminatedForHud[1] ? this.eliminationCausePerSlot[1] : null,
        },
      });
    });
  }

  private ensureTextures() {
    if (!this.textures.exists("pix-ground-marble")) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xc26b54);
      g.fillRoundedRect(0, 0, 32, 16, 3);
      g.fillStyle(0x8f4c32);
      g.fillRect(4, 10, 24, 6);
      g.generateTexture("pix-ground-marble", 32, 16);

      const s = this.make.graphics({ x: 0, y: 0 });
      s.fillStyle(0xfcb86b);
      s.fillRoundedRect(0, 10, TILE, TILE - 10, { tl: 3, bl: 0, br: 0, tr: 3 } as never);
      s.fillStyle(0x15803d);
      s.fillEllipse(14, 8, 34, 10);
      s.generateTexture("pix-grass-top", TILE, TILE);

    }
  }

  /** Cielo oscuro + L5 estática + L4/L3 recortadas; L1 frontal al final del `create`. */
  private decorateSky() {
    this.parallaxScrollBands = [];
    const midX = WORLD_WIDTH * 0.5;

    const voidBackdrop = this.add.graphics();
    voidBackdrop.fillStyle(0x0a0818, 1);
    voidBackdrop.fillRect(0, -220, WORLD_WIDTH + 520, GROUND_TOP_Y + 520);
    voidBackdrop.setDepth(-176);

    // Layer 5: cielo estático — anclado al suelo decorativo y extendido hacia arriba para cubrir todo lo visible.
    const l5Tile = this.add.tileSprite(
      midX,
      PARALLAX_STRIP_BOTTOM_Y,
      PARALLAX_TILE_WORLD_W + 2600,
      PARALLAX_L5_DISPLAY_H,
      PARALLAX_L5_KEY,
    );
    l5Tile.setOrigin(0.5, 1);
    l5Tile.setScrollFactor(1, 1);
    l5Tile.setDepth(PARALLAX_DEPTH_L5);
    l5Tile.tilePositionX = 0;
    l5Tile.tilePositionY = 0;
    this.textures.get(PARALLAX_L5_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

    const skyScale = PARALLAX_L5_DISPLAY_H / PARALLAX_TEX_H;
    const pushFullStripOverSky = (key: string, mult: number, depthLayer: number): void => {
      const strip = this.add.tileSprite(
        midX,
        PARALLAX_STRIP_BOTTOM_Y,
        PARALLAX_TILE_WORLD_W,
        PARALLAX_L5_DISPLAY_H,
        key,
      );
      strip.setOrigin(0.5, 1);
      strip.setScrollFactor(1, 1);
      strip.setDepth(depthLayer);
      strip.setTileScale(skyScale, skyScale);
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.parallaxScrollBands.push({ tile: strip, mult });
    };

    pushFullStripOverSky(PARALLAX_L4_KEY, PARALLAX_MULT_L4, PARALLAX_DEPTH_L4);
    pushFullStripOverSky(PARALLAX_L3_KEY, PARALLAX_MULT_L3, PARALLAX_DEPTH_L3);
  }

  /** L2: arbustos al pie, por delante de plataformas pero detrás de jugadores. Sin estirar; altura nativa anclada al borde inferior de la cámara. */
  private addParallaxLayer2(): void {
    const midX = WORLD_WIDTH * 0.5;
    const strip = this.add.tileSprite(
      midX,
      PARALLAX_L2_BOTTOM_Y,
      PARALLAX_TILE_WORLD_W,
      PARALLAX_TEX_H,
      PARALLAX_L2_KEY,
    );
    strip.setOrigin(0.5, 1);
    strip.setScrollFactor(1, 1);
    strip.setDepth(PARALLAX_DEPTH_L2_FG);
    this.textures.get(PARALLAX_L2_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.parallaxScrollBands.push({ tile: strip, mult: PARALLAX_MULT_L2 });
  }

  private addForegroundParallaxLayer1(): void {
    const midX = WORLD_WIDTH * 0.5;
    const cropH = Math.max(72, Math.floor(PARALLAX_TEX_H * PARALLAX_L1_BOTTOM_FRAC));
    const cropY = PARALLAX_TEX_H - cropH;
    const strip = this.add.tileSprite(midX, PARALLAX_STRIP_BOTTOM_Y, PARALLAX_TILE_WORLD_W, PARALLAX_STRIP_DISP_L1_H, PARALLAX_L1_KEY);
    strip.setOrigin(0.5, 1);
    strip.setScrollFactor(1, 1);
    strip.setDepth(PARALLAX_DEPTH_L1_FG);
    this.textures.get(PARALLAX_L1_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    strip.setCrop(0, cropY, PARALLAX_TEX_W, cropH);
    this.parallaxScrollBands.push({ tile: strip, mult: PARALLAX_MULT_L1 });
  }

  private addGrassPlatform(centerX: number, centerY: number, width: number, height: number) {
    const topTiles = Math.max(4, Math.floor(width / TILE));
    let xCursor = centerX - width / 2 + TILE / 2;
    for (let i = 0; i < topTiles; i += 1) {
      const top = this.platforms.create(xCursor, centerY - height / 2, "pix-grass-top");
      top.setDisplaySize(TILE, TILE).refreshBody();
      xCursor += TILE;
    }
    const filler = this.add.rectangle(centerX, centerY + TILE / 2, width, Math.max(height - TILE, TILE + 16), 0x92400e);
    this.physics.add.existing(filler, true);
    this.platforms.add(filler);
  }

  private addStonePlatform(centerX: number, centerY: number, width: number, height: number) {
    const tileCols = Math.max(8, Math.floor(width / 32));
    const rows = Math.max(4, Math.floor(height / 16));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < tileCols; c += 1) {
        const bx = centerX - width / 2 + (c + 0.5) * 32 - 16;
        const by = centerY - height / 2 + r * 16 + 8;
        const block = this.platforms.create(bx, by, "pix-ground-marble");
        block.refreshBody();
      }
    }
  }

  /** Pinchos = cristal rojo o azul/claro elegido al azar por tesela. */
  private applySpikeCrystalTextureFilters(): void {
    for (const key of SPIKE_CRYSTAL_KEYS) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
  }

  private addSpikes(centerX: number, centerY: number, span: number) {
    const repeats = Math.max(2, Math.floor(span / TILE));
    const start = centerX - (repeats * TILE) / 2 + TILE / 2;
    for (let i = 0; i < repeats; i += 1) {
      const crystalKey = Phaser.Math.RND.pick([SPIKE_CRYSTAL_KEYS[0], SPIKE_CRYSTAL_KEYS[1]]);
      const spike = this.spikes.create(start + TILE * i, centerY, crystalKey);
      spike.setDisplaySize(SPIKE_DISPLAY_SIZE, SPIKE_DISPLAY_SIZE).refreshBody();
      spike.setDepth(8);
    }
  }

  private addFlagPoleVisual(x: number, groundSurfaceY: number): void {
    this.add.rectangle(x, groundSurfaceY - 60, 10, 120, 0x475569).setDepth(72);
    const flagY = groundSurfaceY - 120;
    const banner = this.add.rectangle(x + 18, flagY + 28, 40, 26, 0xfbbf24, 1).setDepth(73).setStrokeStyle(2, 0xffffff, 0.85);
    const pennant = this.add.rectangle(x + 50, flagY + 38, 32, 12, 0xf97316, 1).setDepth(74);
    this.flagBannerPieces = [banner, pennant];
  }

  private registerSlimeEnemyWalkAnims(): void {
    if (this.anims.exists("foe-walk-left")) return;

    const key = SLIME_SHEET_KEY;
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.anims.create({
      key: "foe-walk-left",
      frames: this.anims.generateFrameNumbers(key, { start: 16, end: 19 }),
      frameRate: 9,
      repeat: -1,
    });
    this.anims.create({
      key: "foe-walk-right",
      frames: this.anims.generateFrameNumbers(key, { start: 24, end: 27 }),
      frameRate: 9,
      repeat: -1,
    });
  }

  private buildSlimes(): void {
    for (const slime of SLIME_PATCHES) {
      const foe = this.hurts.create(slime.cx, slime.cy + SLIME_FEET_CY_OFFSET, SLIME_SHEET_KEY, 24) as Phaser.Physics.Arcade.Sprite;
      foe.setScale(SLIME_WORLD_SCALE);
      foe.setDisplayOrigin(Math.floor(SLIME_FRAME_SIZE / 2), SLIME_ANCHOR_ROW_Y);
      const b = foe.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      const sx = slime.speed;
      b.setVelocityX(sx);
      b.setImmovable(true);
      b.setOffset(SLIME_HITBOX_OX, SLIME_HITBOX_OY);
      b.setSize(SLIME_HITBOX_W, SLIME_HITBOX_H, false);
      foe.refreshBody();
      foe.setDepth(12);
      foe.setData("cx", slime.cx);
      foe.setData("half", slime.range);
      foe.setData("sx", sx);
      foe.play("foe-walk-right", true);
    }
    this.physics.add.collider(this.hurts, this.platforms);
  }

  private updateEnemyPatrol(deltaMs: number): void {
    this.hurts.children.iterate((obj) => {
      const foe = obj as Phaser.Physics.Arcade.Sprite;
      if (!foe || !foe.body) return true;
      const cx = foe.getData("cx") as number | undefined;
      const half = foe.getData("half") as number | undefined;
      const sx = Math.abs((foe.getData("sx") as number | undefined) ?? 100);
      if (cx !== undefined && half !== undefined) {
        if (foe.x > cx + half) {
          foe.setVelocityX(-sx);
        } else if (foe.x < cx - half) {
          foe.setVelocityX(sx);
        }
        const vx = foe.body.velocity.x;
        if (vx < -2) foe.play("foe-walk-left", true);
        else if (vx > 2) foe.play("foe-walk-right", true);
      }
      void deltaMs;
      return true;
    });
  }
}
