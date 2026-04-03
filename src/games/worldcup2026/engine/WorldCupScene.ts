import * as Phaser from "phaser";

import { COUNTRY_CODE_TO_ISO2 } from "@/games/worldcup2026/data/countries";
import { getCircleFlagUrl } from "@/games/worldcup2026/engine/ballTextures";
import type { Country, CountryStanding, GameResult, GameSnapshot } from "@/games/worldcup2026/types";

const BALL_RADIUS = 16;
const MAX_EXITS = 3;
const SNAPSHOT_INTERVAL_MS = 200;
const RESPAWN_DELAY_MS = 550;
const ANTI_STALL_INTERVAL_MS = 1500;
const ANTI_STALL_MIN_SPEED = 1.15;
const FLAG_TEXTURE_PREFIX = "flag-";

type MatterBody = MatterJS.BodyType;

type BallVisual = {
  body: MatterBody;
  circle: Phaser.GameObjects.Arc;
  flag: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc | null;
};

type CountryRuntime = {
  country: Country;
  exits: number;
  eliminated: boolean;
  alive: boolean;
  survivalMs: number;
  lastSpawnAtMs: number | null;
  visual: BallVisual | null;
};

export type WorldCupSceneOptions = {
  countries: Country[];
  selectedCountryCodes: string[];
  playerBorderColorByCountry: Record<string, string>;
  onSnapshot: (snapshot: GameSnapshot) => void;
  onFinish: (result: GameResult) => void;
};

export class WorldCupScene extends Phaser.Scene {
  private readonly options: WorldCupSceneOptions;

  private readonly stateByCode = new Map<string, CountryRuntime>();

  private readonly selectedCountryCodes: Set<string>;
  private readonly playerBorderColorByCountry: Record<string, string>;

  private arenaWidth = 0;

  private arenaHeight = 0;

  private spawnZone = new Phaser.Geom.Rectangle(0, 0, 120, 120);

  private sinkZone = new Phaser.Geom.Rectangle(0, 0, 120, 120);

  private sinkSensorBody: MatterBody | null = null;

  private startedAtMs = 0;

  private championCode: string | null = null;

  private hasFinished = false;

  private lastSnapshotAtMs = 0;

  private lastAntiStallAtMs = 0;

  constructor(options: WorldCupSceneOptions) {
    super({ key: "worldcup-scene" });
    this.options = options;
    this.selectedCountryCodes = new Set(options.selectedCountryCodes);
    this.playerBorderColorByCountry = options.playerBorderColorByCountry;
  }

  preload() {
    this.load.setCORS("anonymous");
    this.options.countries.forEach((country) => {
      const iso = COUNTRY_CODE_TO_ISO2[country.code] ?? "UN";
      const textureKey = `${FLAG_TEXTURE_PREFIX}${country.code}`;
      if (this.textures.exists(textureKey)) {
        return;
      }
      this.load.svg(textureKey, getCircleFlagUrl(country.code, iso));
    });
  }

  create() {
    this.startedAtMs = this.nowMs();

    this.arenaWidth = this.scale.width;
    this.arenaHeight = this.scale.height;

    this.cameras.main.setBackgroundColor("#020617");
    this.buildArena();
    this.setupCollisions();

    this.options.countries.forEach((country) => {
      this.stateByCode.set(country.code, {
        country,
        exits: 0,
        eliminated: false,
        alive: false,
        survivalMs: 0,
        lastSpawnAtMs: null,
        visual: null,
      });
      this.spawnCountry(country.code);
    });

    this.emitSnapshot();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stateByCode.forEach((runtime) => this.destroyVisual(runtime));
      this.matter.world.off("collisionstart");
    });
  }

  update() {
    if (this.hasFinished) {
      return;
    }

    this.syncVisuals();

    const elapsedMs = this.elapsedMs();
    if (elapsedMs - this.lastAntiStallAtMs >= ANTI_STALL_INTERVAL_MS) {
      this.lastAntiStallAtMs = elapsedMs;
      this.energizeSlowBalls();
    }

    if (elapsedMs - this.lastSnapshotAtMs >= SNAPSHOT_INTERVAL_MS) {
      this.emitSnapshot();
    }
  }

  private buildArena() {
    const w = this.arenaWidth;
    const h = this.arenaHeight;

    this.add.rectangle(w / 2, h / 2, w, h, 0x0f172a, 1);

    const border = this.add.rectangle(w / 2, h / 2, w - 8, h - 8);
    border.setStrokeStyle(4, 0x155e75, 0.9);

    this.matter.world.setBounds(0, 0, w, h, 48, true, true, true, true);

    this.spawnZone = new Phaser.Geom.Rectangle(w * 0.06, h * 0.08, w * 0.23, h * 0.2);
    this.sinkZone = new Phaser.Geom.Rectangle(w * 0.74, h * 0.75, w * 0.21, h * 0.18);

    const spawnRect = this.add.rectangle(
      this.spawnZone.centerX,
      this.spawnZone.centerY,
      this.spawnZone.width,
      this.spawnZone.height,
      0x34d399,
      0.14,
    );
    spawnRect.setStrokeStyle(2, 0x10b981, 0.8);
    this.add
      .text(this.spawnZone.x + 8, this.spawnZone.y + 8, "SPAWN RANDOM", {
        fontFamily: "sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#6ee7b7",
      })
      .setDepth(3);

    const sinkRect = this.add.rectangle(
      this.sinkZone.centerX,
      this.sinkZone.centerY,
      this.sinkZone.width,
      this.sinkZone.height,
      0xf87171,
      0.17,
    );
    sinkRect.setStrokeStyle(2, 0xef4444, 0.9);
    this.add
      .text(this.sinkZone.x + 8, this.sinkZone.y + 8, "SALIDA / PIERDE", {
        fontFamily: "sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fca5a5",
      })
      .setDepth(3);

    this.sinkSensorBody = this.matter.add.rectangle(
      this.sinkZone.centerX,
      this.sinkZone.centerY,
      this.sinkZone.width,
      this.sinkZone.height,
      {
        isStatic: true,
        isSensor: true,
        label: "sink-zone",
      },
    ) as MatterBody;

    this.createStaticObstacle(w * 0.35, h * 0.3, 190, 24, 0.3);
    this.createStaticObstacle(w * 0.54, h * 0.24, 170, 24, -0.45);
    this.createStaticObstacle(w * 0.45, h * 0.52, 220, 30, -0.2);
    this.createStaticObstacle(w * 0.68, h * 0.58, 160, 24, 0.35);
    this.createStaticObstacle(w * 0.3, h * 0.72, 180, 26, -0.5);
    this.createStaticObstacle(w * 0.57, h * 0.82, 180, 24, 0.28);
    // Base inferior unica en declive hacia la salida.
    this.createStaticObstacle(w * 0.47, h * 0.91, w * 1.15, 32, 0.16);

    this.createMovingObstacle({
      x: w * 0.5,
      y: h * 0.38,
      width: 130,
      height: 22,
      toX: w * 0.67,
      toY: h * 0.38,
      duration: 1900,
      angle: 0.2,
    });
    this.createMovingObstacle({
      x: w * 0.24,
      y: h * 0.5,
      width: 120,
      height: 20,
      toX: w * 0.24,
      toY: h * 0.68,
      duration: 2100,
      angle: -0.18,
    });
    this.createMovingObstacle({
      x: w * 0.74,
      y: h * 0.33,
      width: 118,
      height: 20,
      toX: w * 0.74,
      toY: h * 0.54,
      duration: 1700,
      angle: 0.08,
    });
    this.createMovingObstacle({
      x: w * 0.18,
      y: h * 0.84,
      width: 130,
      height: 20,
      toX: w * 0.36,
      toY: h * 0.86,
      duration: 1350,
      angle: -0.25,
    });
    this.createMovingObstacle({
      x: w * 0.52,
      y: h * 0.8,
      width: 120,
      height: 20,
      toX: w * 0.68,
      toY: h * 0.74,
      duration: 1100,
      angle: 0.4,
    });
    this.createMovingObstacle({
      x: w * 0.78,
      y: h * 0.88,
      width: 140,
      height: 20,
      toX: w * 0.9,
      toY: h * 0.8,
      duration: 980,
      angle: -0.35,
    });
    this.createSpinnerObstacle({
      x: w * 0.13,
      y: h * 0.865,
      width: 260,
      height: 18,
      spinDuration: 600,
      initialAngle: 0,
    });
    this.createSpinnerObstacle({
      x: w * 0.13,
      y: h * 0.865,
      width: 180,
      height: 16,
      spinDuration: 600,
      initialAngle: Math.PI / 2,
    });
    this.createSpinnerObstacle({
      x: w * 0.52,
      y: h * 0.83,
      width: 220,
      height: 18,
      spinDuration: 680,
      initialAngle: Math.PI / 6,
    });
    this.createSpinnerObstacle({
      x: w * 0.52,
      y: h * 0.83,
      width: 150,
      height: 16,
      spinDuration: 680,
      initialAngle: Math.PI / 6 + Math.PI / 2,
    });
  }

  private createStaticObstacle(
    x: number,
    y: number,
    width: number,
    height: number,
    angle: number,
  ) {
    const block = this.add.rectangle(x, y, width, height, 0x334155, 0.95);
    block.setStrokeStyle(2, 0x94a3b8, 0.65);
    block.setRotation(angle);

    this.matter.add.rectangle(x, y, width, height, {
      isStatic: true,
      angle,
      restitution: 1.08,
      friction: 0.0008,
      label: "obstacle-static",
    });
  }

  private createMovingObstacle(params: {
    x: number;
    y: number;
    width: number;
    height: number;
    toX: number;
    toY: number;
    duration: number;
    angle: number;
  }) {
    const { x, y, width, height, toX, toY, duration, angle } = params;
    const view = this.add.rectangle(x, y, width, height, 0x0ea5e9, 0.8);
    view.setStrokeStyle(2, 0x67e8f9, 0.8);
    view.setRotation(angle);

    const body = this.matter.add.rectangle(x, y, width, height, {
      isStatic: true,
      angle,
      restitution: 1.1,
      friction: 0.0004,
      label: "obstacle-moving",
    }) as MatterBody;

    const tweenTarget = { t: 0 };
    this.tweens.add({
      targets: tweenTarget,
      t: 1,
      duration,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat: -1,
      onUpdate: () => {
        const nextX = Phaser.Math.Interpolation.Linear([x, toX], tweenTarget.t);
        const nextY = Phaser.Math.Interpolation.Linear([y, toY], tweenTarget.t);
        view.setPosition(nextX, nextY);
        this.matter.body.setPosition(body, { x: nextX, y: nextY });
      },
    });
  }

  private createSpinnerObstacle(params: {
    x: number;
    y: number;
    width: number;
    height: number;
    spinDuration: number;
    initialAngle: number;
  }) {
    const { x, y, width, height, spinDuration, initialAngle } = params;
    const blade = this.add.rectangle(x, y, width, height, 0xf59e0b, 0.95);
    blade.setStrokeStyle(2, 0xfde68a, 0.9);
    blade.setRotation(initialAngle);
    blade.setDepth(4);

    const body = this.matter.add.rectangle(x, y, width, height, {
      isStatic: true,
      angle: initialAngle,
      restitution: 1.18,
      friction: 0.0002,
      label: "obstacle-spinner",
    }) as MatterBody;

    const spinState = { angle: initialAngle };
    this.tweens.add({
      targets: spinState,
      angle: initialAngle + Math.PI * 2,
      duration: spinDuration,
      ease: "Linear",
      repeat: -1,
      onUpdate: () => {
        const current = spinState.angle;
        blade.setRotation(current);
        this.matter.body.setAngle(body, current);
      },
      onRepeat: () => {
        spinState.angle = initialAngle;
      },
    });
  }

  private setupCollisions() {
    this.matter.world.on("collisionstart", (event: { pairs: MatterJS.IPair[] }) => {
      if (!this.sinkSensorBody || this.hasFinished) {
        return;
      }

      event.pairs.forEach((pair) => {
        const bodyA = pair.bodyA as MatterBody;
        const bodyB = pair.bodyB as MatterBody;
        const maybeBall =
          bodyA === this.sinkSensorBody ? bodyB : bodyB === this.sinkSensorBody ? bodyA : null;

        if (maybeBall && maybeBall.label.startsWith("ball-")) {
          const code = maybeBall.label.replace("ball-", "");
          this.processExit(code);
        }
      });
    });
  }

  private spawnCountry(code: string) {
    const runtime = this.stateByCode.get(code);
    if (!runtime || runtime.eliminated || runtime.alive) {
      return;
    }

    const x = Phaser.Math.Between(this.spawnZone.left + 16, this.spawnZone.right - 16);
    const y = Phaser.Math.Between(this.spawnZone.top + 16, this.spawnZone.bottom - 16);

    const textureKey = `${FLAG_TEXTURE_PREFIX}${code}`;

    const circle = this.add.circle(x, y, BALL_RADIUS, 0xffffff, 0);
    circle.setStrokeStyle(1, 0xffffff, 0.45);

    const playerBorderColor = this.playerBorderColorByCountry[code];
    let halo: Phaser.GameObjects.Arc | null = null;
    if (playerBorderColor) {
      halo = this.add.circle(x, y, BALL_RADIUS + 3, this.hexColorToNumber(playerBorderColor), 0);
      halo.setStrokeStyle(5, this.hexColorToNumber(playerBorderColor), 0.45);
      halo.setDepth(9);
    }
    circle.setDepth(10);

    const flag = this.textures.exists(textureKey)
      ? this.add.image(x, y, textureKey)
      : this.add.image(x, y, "__MISSING");
    flag.setDisplaySize(BALL_RADIUS * 2, BALL_RADIUS * 2);
    flag.setDepth(12);

    const body = this.matter.add.circle(x, y, BALL_RADIUS, {
      restitution: 1.04,
      friction: 0.0007,
      frictionAir: 0.0009,
      frictionStatic: 0.0005,
      density: 0.0017,
      label: `ball-${code}`,
    }) as MatterBody;

    this.matter.body.setVelocity(body, {
      x: Phaser.Math.FloatBetween(-4.4, 4.4),
      y: Phaser.Math.FloatBetween(-2.5, 4.1),
    });

    runtime.alive = true;
    runtime.lastSpawnAtMs = this.elapsedMs();
    runtime.visual = { body, circle, flag, halo };
  }

  private processExit(code: string) {
    const runtime = this.stateByCode.get(code);
    if (!runtime || runtime.eliminated || !runtime.alive) {
      return;
    }

    this.captureAliveTime(runtime);
    runtime.alive = false;
    runtime.exits += 1;
    this.destroyVisual(runtime);

    if (runtime.exits >= MAX_EXITS) {
      runtime.eliminated = true;
      runtime.lastSpawnAtMs = null;
    } else {
      runtime.lastSpawnAtMs = null;
      this.time.delayedCall(RESPAWN_DELAY_MS, () => this.spawnCountry(code));
    }

    this.evaluateEndState();
    this.emitSnapshot();
  }

  private evaluateEndState() {
    const survivors = Array.from(this.stateByCode.values()).filter((state) => !state.eliminated);

    if (survivors.length === 1) {
      this.championCode = survivors[0].country.code;
    }

    if (survivors.length <= 1 && !this.hasFinished) {
      this.finishGame();
    }
  }

  private finishGame() {
    this.hasFinished = true;
    this.stateByCode.forEach((runtime) => this.captureAliveTime(runtime));
    this.emitSnapshot();

    const result: GameResult = {
      durationMs: this.elapsedMs(),
      championCode: this.championCode,
      standings: this.buildStandings(),
    };
    this.options.onFinish(result);
  }

  private syncVisuals() {
    this.stateByCode.forEach((runtime) => {
      if (!runtime.visual) {
        return;
      }
      const { body, circle, flag, halo } = runtime.visual;
      halo?.setPosition(body.position.x, body.position.y);
      circle.setPosition(body.position.x, body.position.y);
      flag.setPosition(body.position.x, body.position.y);
    });
  }

  private destroyVisual(runtime: CountryRuntime) {
    if (!runtime.visual) {
      return;
    }

    const { body, circle, flag, halo } = runtime.visual;
    this.matter.world.remove(body);
    halo?.destroy();
    circle.destroy();
    flag.destroy();
    runtime.visual = null;
  }

  private captureAliveTime(runtime: CountryRuntime) {
    if (runtime.lastSpawnAtMs === null) {
      return;
    }
    runtime.survivalMs += this.elapsedMs() - runtime.lastSpawnAtMs;
    runtime.lastSpawnAtMs = null;
  }

  private emitSnapshot() {
    this.lastSnapshotAtMs = this.elapsedMs();
    const snapshot: GameSnapshot = {
      elapsedMs: this.elapsedMs(),
      championCode: this.championCode,
      activeCount: Array.from(this.stateByCode.values()).filter((state) => state.alive).length,
      standings: this.buildStandings(),
    };
    this.options.onSnapshot(snapshot);
  }

  private energizeSlowBalls() {
    this.stateByCode.forEach((runtime) => {
      if (!runtime.alive || !runtime.visual) {
        return;
      }
      const body = runtime.visual.body;
      const speed = Math.hypot(body.velocity.x, body.velocity.y);
      if (speed >= ANTI_STALL_MIN_SPEED) {
        return;
      }

      this.matter.body.setVelocity(body, {
        x: body.velocity.x + Phaser.Math.FloatBetween(-1.1, 1.35),
        y: body.velocity.y + Phaser.Math.FloatBetween(-1.9, -0.8),
      });
    });
  }

  private buildStandings(): CountryStanding[] {
    return Array.from(this.stateByCode.values())
      .map((state) => {
        const runningSurvival =
          state.lastSpawnAtMs !== null ? this.elapsedMs() - state.lastSpawnAtMs : 0;
        return {
          code: state.country.code,
          name: state.country.name,
          exits: state.exits,
          eliminated: state.eliminated,
          alive: state.alive,
          survivalMs: state.survivalMs + runningSurvival,
          isPlayerPick: this.selectedCountryCodes.has(state.country.code),
        };
      })
      .sort((a, b) => {
        if (a.eliminated !== b.eliminated) {
          return a.eliminated ? 1 : -1;
        }
        if (a.exits !== b.exits) {
          return a.exits - b.exits;
        }
        return b.survivalMs - a.survivalMs;
      });
  }

  private elapsedMs() {
    return this.nowMs() - this.startedAtMs;
  }

  private nowMs() {
    return performance.now();
  }

  private hexColorToNumber(color: string): number {
    const sanitized = color.replace("#", "");
    const parsed = Number.parseInt(sanitized, 16);
    return Number.isNaN(parsed) ? 0xffffff : parsed;
  }
}
