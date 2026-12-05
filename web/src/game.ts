import { MeadowAudio } from "./audio";
import { notifyNative, type AchievementId, type GameOverPayload, type HudPayload } from "./bridge";
import { GardenInput } from "./input";
import { drawWorld } from "./render";
import { scoreBreakdown, type RunStats } from "./score";
import {
  clingTime,
  gustBoost,
  gustDuration,
  hopJump,
  jarDuration,
  jarLift,
  mooszugDuration,
  mooszugRadius,
  sanitizeUpgrades,
  wallCharges,
  wallKickVy,
  type Upgrades,
} from "./shop";
import { loadSave, writeSave, type SaveData } from "./storage";

export type Phase = "menu" | "playing" | "paused" | "over";
export type PlatformKind = "stone" | "hang" | "crumb" | "drift";
export type PickupKind = "gust" | "jar" | "coin" | "pull";

export interface Platform {
  active: boolean;
  x: number;
  y: number;
  w: number;
  kind: PlatformKind;
  vx: number;
  breaking: boolean;
  breakVy: number;
}

export interface Vine {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
}

export interface Pickup {
  active: boolean;
  x: number;
  y: number;
  kind: PickupKind;
  vx: number;
  vy: number;
}

export interface WallMoss {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  side: -1 | 1;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  spin: number;
  shape: "leaf" | "glow" | "bead";
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: number;
  squash: number;
  glow: number;
  mouthOpen: boolean;
  cling: number;
  clingSide: -1 | 1;
  gustLeft: number;
  jarLeft: number;
  pullLeft: number;
}

export interface World {
  width: number;
  viewH: number;
  cameraY: number;
  time: number;
  trauma: number;
  player: Player;
  platforms: Platform[];
  vines: Vine[];
  pickups: Pickup[];
  walls: WallMoss[];
  particles: Particle[];
}

const W = 420;
const DT = 1 / 60;
/** Original hop feel — not the live clone's bounce/spring/jet numbers. */
const GRAV_UP = 1640;
const GRAV_DOWN = 3120;
/** Play Games height achievements — documented in STORE_LISTING.md */
const ACH_FEDERKERN_M = 150;
const ACH_DAUERFLUG_M = 400;
const ACH_GIPFEL_M = 800;
const MAX_FALL = 1620;
const STEER = 520;

function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function aabb(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function wrapAabb(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return aabb(ax, ay, aw, ah, bx, by, bw, bh) || aabb(ax + W, ay, aw, ah, bx, by, bw, bh) || aabb(ax - W, ay, aw, ah, bx, by, bw, bh);
}

export class HopsterGame {
  readonly world: World;
  phase: Phase = "menu";
  score = 0;
  meters = 0;
  style = 0;
  best = 0;
  newBest = false;
  muted = false;
  runs = 0;
  wallKicks = 0;
  hops = 0;
  gustCombos = 0;
  usedFirefly = false;
  survivedVine = false;
  seenVine = false;
  coins = 0;
  runCoins = 0;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private input: GardenInput;
  private audio = new MeadowAudio();
  private save: SaveData;
  private raf = 0;
  private acc = 0;
  private last = 0;
  private running = false;
  private startY = 0;
  private maxHeightPx = 0;
  private highestPlat = 0;
  private lastKind: PlatformKind = "stone";
  private lastPlatX = W / 2;
  private unlocked = new Set<AchievementId>();
  private onHud: (h: HudPayload) => void;
  private gustAfterKick = 0;
  private upgrades: Upgrades;
  private clingCharges = 1;

  constructor(canvas: HTMLCanvasElement, onHud: (h: HudPayload) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.input = new GardenInput(canvas);
    this.onHud = onHud;
    this.save = loadSave();
    this.best = this.save.best;
    this.muted = this.save.muted;
    this.runs = this.save.runs;
    this.coins = this.save.coins;
    this.upgrades = sanitizeUpgrades(this.save.upgrades);
    this.audio.setMuted(this.muted);
    this.world = {
      width: W,
      viewH: 720,
      cameraY: 0,
      time: 0,
      trauma: 0,
      player: this.freshPlayer(480),
      platforms: [],
      vines: [],
      pickups: [],
      walls: [],
      particles: [],
    };
    this.resetWorld(false);
    this.resize();
    this.emit();
    this.loop = this.loop.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onVis = this.onVis.bind(this);
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVis);
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    notifyNative("onReady");
  }

  destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.destroy();
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVis);
  }

  play(): void {
    this.save = loadSave();
    this.upgrades = sanitizeUpgrades(this.save.upgrades);
    this.coins = this.save.coins;
    this.resetWorld(true);
    this.phase = "playing";
    this.audio.unlock();
    this.audio.ui();
    void this.input.requestTilt();
    this.emit();
  }

  pause(): void {
    if (this.phase !== "playing") return;
    this.phase = "paused";
    this.audio.ui();
    this.emit();
    notifyNative("onPause");
  }

  resume(): void {
    if (this.phase !== "paused") return;
    this.audio.unlock();
    this.audio.resume();
    this.phase = "playing";
    this.emit();
  }

  restart(): void {
    this.audio.unlock();
    this.resetWorld(true);
    this.phase = "playing";
    this.emit();
  }

  toMenu(): void {
    this.phase = "menu";
    this.resetWorld(false);
    this.emit();
  }

  applyProgress(meta: { coins?: number; upgrades?: Partial<Upgrades>; muted?: boolean }): void {
    if (typeof meta.coins === "number") this.coins = Math.max(0, Math.floor(meta.coins));
    if (meta.upgrades) this.upgrades = sanitizeUpgrades({ ...this.upgrades, ...meta.upgrades });
    if (typeof meta.muted === "boolean") {
      this.muted = meta.muted;
      this.audio.setMuted(this.muted);
    }
    this.save.coins = this.coins;
    this.save.upgrades = this.upgrades;
    this.save.muted = this.muted;
    writeSave(this.save);
    this.emit();
  }

  markHintSeen(): void {
    this.save.seenHint = true;
    writeSave(this.save);
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.audio.setMuted(this.muted);
    this.persist();
    this.emit();
  }

  private freshPlayer(y: number): Player {
    return {
      x: W / 2,
      y,
      vx: 0,
      vy: 0,
      w: 36,
      h: 72,
      facing: 1,
      squash: 0,
      glow: 0,
      mouthOpen: false,
      cling: 0,
      clingSide: 1,
      gustLeft: 0,
      jarLeft: 0,
      pullLeft: 0,
    };
  }

  private resetWorld(launch: boolean): void {
    this.score = 0;
    this.meters = 0;
    this.style = 0;
    this.newBest = false;
    this.wallKicks = 0;
    this.hops = 0;
    this.gustCombos = 0;
    this.usedFirefly = false;
    this.survivedVine = false;
    this.seenVine = false;
    this.gustAfterKick = 0;
    this.runCoins = 0;
    this.clingCharges = wallCharges(this.upgrades.wall);
    this.world.time = 0;
    this.world.trauma = 0;
    this.world.player = this.freshPlayer(520);
    if (launch) {
      this.world.player.vy = hopJump(this.upgrades.hop);
      this.world.player.squash = 1;
    }
    this.startY = this.world.player.y;
    this.maxHeightPx = 0;
    this.world.cameraY = this.world.player.y - this.world.viewH * 0.62;
    this.highestPlat = this.world.player.y + 68;
    this.lastKind = "stone";
    this.lastPlatX = W / 2;
    this.world.platforms = [];
    this.world.vines = [];
    this.world.pickups = [];
    this.world.walls = [];
    this.world.particles = [];
    this.spawnPlatform(118, this.highestPlat, 150, "stone");
    let y = this.highestPlat;
    for (let i = 0; i < 24; i++) {
      y -= 48 + Math.random() * 32;
      this.spawnAt(y, i < 6);
    }
  }

  private spawnAt(y: number, easy: boolean): void {
    const t = clamp(this.meters / 420, 0, 1);
    const minW = lerp(108, 68, t);
    const maxW = lerp(140, 96, t);
    const w = easy ? 128 : minW + Math.random() * (maxW - minW);
    const drift = easy ? 50 : lerp(80, 150, t);
    let x = this.lastPlatX - w / 2 + (Math.random() * 2 - 1) * drift;
    x = clamp(x, 12, W - w - 12);
    let kind: PlatformKind = "stone";
    const roll = Math.random();
    if (!easy) {
      if (this.meters > 40 && roll < lerp(0, 0.2, t) && this.lastKind !== "crumb") kind = "crumb";
      else if (this.meters > 18 && roll < lerp(0.08, 0.34, t) && this.lastKind !== "drift") kind = "drift";
      else if (roll > 0.78) kind = "hang";
    }
    this.spawnPlatform(x, y, w, kind);
    this.lastKind = kind;
    this.lastPlatX = x + w / 2;
    this.highestPlat = Math.min(this.highestPlat, y);

    if (!easy && this.meters > 55 && Math.random() < lerp(0.04, 0.16, t) && kind === "stone") {
      this.spawnVine(x + w * 0.35, y - 70);
    }
    if (Math.random() < (easy ? 0.7 : 0.42)) {
      this.spawnPickup(x + 10 + Math.random() * Math.max(8, w - 28), y - 26, "coin");
    }
    if (!easy && this.meters > 70 && Math.random() < 0.09) {
      this.spawnPickup(x + w / 2 - 14, y - 36, "gust");
    }
    if (!easy && this.meters > 140 && Math.random() < 0.045) {
      this.spawnPickup(x + w / 2 - 14, y - 38, "jar");
    }
    if (!easy && this.meters > 20 && Math.random() < 0.08) {
      this.spawnPickup(x + w / 2 - 12, y - 34, "pull");
    }
    if (!easy && Math.random() < 0.28) {
      const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
      this.spawnWall(side, y - 40);
    }
  }

  private spawnPlatform(x: number, y: number, w: number, kind: PlatformKind): Platform {
    let p = this.world.platforms.find((it) => !it.active);
    if (!p) {
      p = { active: true, x, y, w, kind, vx: 0, breaking: false, breakVy: 0 };
      this.world.platforms.push(p);
    }
    p.active = true;
    p.x = x;
    p.y = y;
    p.w = w;
    p.kind = kind;
    p.vx = kind === "drift" ? (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 46) : 0;
    p.breaking = false;
    p.breakVy = 0;
    return p;
  }

  private spawnVine(x: number, y: number): void {
    let v = this.world.vines.find((it) => !it.active);
    if (!v) {
      v = { active: true, x, y, w: 28, h: 68, phase: 0 };
      this.world.vines.push(v);
    }
    v.active = true;
    v.x = x;
    v.y = y;
    v.w = 28;
    v.h = 68;
    v.phase = Math.random() * Math.PI * 2;
  }

  private spawnPickup(x: number, y: number, kind: PickupKind): void {
    let p = this.world.pickups.find((it) => !it.active);
    if (!p) {
      p = { active: true, x, y, kind, vx: 0, vy: 0 };
      this.world.pickups.push(p);
    }
    p.active = true;
    p.x = x;
    p.y = y;
    p.kind = kind;
    p.vx = 0;
    p.vy = 0;
  }

  private spawnWall(side: -1 | 1, y: number): void {
    let w = this.world.walls.find((it) => !it.active);
    if (!w) {
      w = { active: true, x: 0, y, w: 18, h: 86, side };
      this.world.walls.push(w);
    }
    w.active = true;
    w.side = side;
    w.w = 18;
    w.h = 86;
    w.y = y;
    w.x = side < 0 ? 0 : W - 18;
  }

  private burst(x: number, y: number, n: number, color: string, speed: number, shape: Particle["shape"]): void {
    for (let i = 0; i < n; i++) {
      let p = this.world.particles.find((it) => !it.active);
      if (!p) {
        p = { active: true, x, y, vx: 0, vy: 0, life: 1, max: 1, size: 4, color, rot: 0, spin: 0, shape };
        this.world.particles.push(p);
      }
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random());
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s - speed * 0.25;
      p.life = 0.35 + Math.random() * 0.4;
      p.max = p.life;
      p.size = 3 + Math.random() * 5;
      p.color = color;
      p.rot = Math.random() * Math.PI;
      p.spin = (Math.random() * 2 - 1) * 7;
      p.shape = shape;
    }
  }

  private loop(now: number): void {
    if (!this.running) return;
    try {
      const raw = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.acc += raw;
      try {
        this.input.sample();
      } catch {
        /* gamepads / tilt must not freeze the climb */
      }
      if (this.phase === "playing") {
        if (this.input.justPause) this.pause();
        let steps = 0;
        while (this.acc >= DT && steps < 5) {
          try {
            this.step(DT);
          } catch {
            this.acc = 0;
            break;
          }
          this.acc -= DT;
          steps += 1;
        }
      } else {
        this.acc = 0;
        if (this.phase === "menu") this.world.player.squash = Math.sin(now / 280) * 0.08;
      }
      try {
        this.draw();
      } catch {
        /* keep looping even if a frame fails to paint */
      }
    } finally {
      if (this.running) this.raf = requestAnimationFrame(this.loop);
    }
  }

  /** Headless hop check: advance physics without the browser rAF clock. */
  advanceForTest(frames: number): void {
    this.phase = "playing";
    for (let i = 0; i < frames; i++) this.step(DT);
  }

  /** Stone ladder with no vines so a self-check can bounce many times. */
  prepareHopTest(): void {
    this.play();
    for (const list of [this.world.vines, this.world.pickups, this.world.walls]) {
      for (const it of list) it.active = false;
    }
    for (const plat of this.world.platforms) plat.active = false;
    const start = this.world.player.y;
    for (let i = 0; i < 48; i++) {
      this.spawnPlatform(W / 2 - 80, start + 72 - i * 70, 160, "stone");
    }
    this.highestPlat = start + 72 - 47 * 70;
  }

  private step(dt: number): void {
    const p = this.world.player;
    this.world.time += dt;
    this.world.trauma = Math.max(0, this.world.trauma - dt * 2.1);
    p.squash += (0 - p.squash) * Math.min(1, 10 * dt);
    p.glow = Math.max(0, p.glow - dt * 0.7);
    this.gustAfterKick = Math.max(0, this.gustAfterKick - dt);

    if (p.cling > 0) {
      p.cling -= dt;
      p.vx = 0;
      p.vy = 18;
      if (this.input.kickPressed || p.cling <= 0) {
        p.vx = -p.clingSide * 360;
        p.vy = wallKickVy(this.upgrades.hop, this.upgrades.wall);
        p.cling = 0;
        p.squash = 1;
        p.facing = -p.clingSide;
        this.wallKicks += 1;
        this.clingCharges = Math.max(0, this.clingCharges - 1);
        this.gustAfterKick = 0.7;
        this.audio.kick();
        this.burst(p.x, p.y + 40, 8, "#3D6B4F", 160, "leaf");
        if (this.wallKicks === 1) this.achieve("mooskick");
      }
    } else {
      const steer = this.input.moveX;
      p.vx += (steer * STEER - p.vx) * Math.min(1, 15 * dt);
      if (steer > 0.12) p.facing = 1;
      else if (steer < -0.12) p.facing = -1;

      if (p.jarLeft > 0) {
        p.jarLeft -= dt;
        p.vy = jarLift(this.upgrades.jar);
        p.glow = 1;
        if (Math.random() < 0.55) this.burst(p.x, p.y + 50, 1, "#F6E36A", 40, "glow");
      } else if (p.gustLeft > 0) {
        p.gustLeft -= dt;
        p.vy = Math.min(p.vy, gustBoost(this.upgrades.gust));
        if (Math.random() < 0.5) this.burst(p.x, p.y + 48, 1, "#6B8F3A", 70, "leaf");
      } else {
        p.vy += (p.vy > 0 ? GRAV_DOWN : GRAV_UP) * dt;
        p.vy = Math.min(p.vy, MAX_FALL);
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 0) p.x += W;
    if (p.x >= W) p.x -= W;
    p.mouthOpen = p.vy < -200 || p.jarLeft > 0;
    if (p.pullLeft > 0) {
      p.pullLeft -= dt;
      if (Math.random() < 0.35) this.burst(p.x, p.y + 36, 1, "#7A9A58", 50, "leaf");
    }

    const feet = p.y + p.h;
    const bodyX = p.x - p.w / 2;
    const bodyY = p.y + 18;

    for (const plat of this.world.platforms) {
      if (!plat.active) continue;
      if (plat.kind === "drift" && !plat.breaking) {
        plat.x += plat.vx * dt;
        if (plat.x < 8) {
          plat.x = 8;
          plat.vx = Math.abs(plat.vx);
        } else if (plat.x + plat.w > W - 8) {
          plat.x = W - 8 - plat.w;
          plat.vx = -Math.abs(plat.vx);
        }
      }
      if (plat.breaking) {
        plat.breakVy += GRAV_DOWN * dt;
        plat.y += plat.breakVy * dt;
        if (plat.y > this.world.cameraY + this.world.viewH + 80) plat.active = false;
        continue;
      }
      if (p.cling > 0 || p.jarLeft > 0 || p.vy <= 0) continue;
      if (feet > plat.y + 10) continue;
      if (wrapAabb(bodyX, bodyY, p.w, p.h - 18, plat.x, plat.y, plat.w, 22) && feet <= plat.y + 16) {
        p.y = plat.y - p.h;
        p.vy = hopJump(this.upgrades.hop);
        p.squash = 1;
        this.hops += 1;
        try {
          this.audio.hop();
        } catch {
          /* Web Audio must not freeze later landings */
        }
        try {
          this.burst(p.x, plat.y, 6, "#7A8F4A", 120, "leaf");
        } catch {
          /* particles are cosmetic */
        }
        if (this.hops === 1) this.achieve("federstart");
        if (plat.kind === "crumb") {
          plat.breaking = true;
          plat.breakVy = 70;
        }
      }
    }

    for (const vine of this.world.vines) {
      if (!vine.active) continue;
      const sway = Math.sin(this.world.time * 1.7 + vine.phase) * 10;
      if (wrapAabb(bodyX, bodyY, p.w, p.h - 10, vine.x + sway * 0.3, vine.y, vine.w, vine.h)) {
        if (p.vy > 40 || feet < vine.y + 18) {
          this.audio.vine();
          this.die();
          return;
        }
      } else if (p.y + p.h < vine.y - 8) {
        this.seenVine = true;
        this.survivedVine = true;
      }
    }

    for (const pick of this.world.pickups) {
      if (!pick.active) continue;
      if (pick.kind === "coin" && p.pullLeft > 0) {
        const cx = pick.x + 10;
        const cy = pick.y + 10;
        const dx = p.x - cx;
        const dy = p.y + 28 - cy;
        const dist = Math.hypot(dx, dy);
        const reach = mooszugRadius(this.upgrades.mooszug);
        if (dist < reach && dist > 1) {
          pick.x += (dx / dist) * 220 * dt;
          pick.y += (dy / dist) * 220 * dt;
        }
      }
      const hit = pick.kind === "coin" ? 20 : 28;
      if (!wrapAabb(bodyX, bodyY, p.w, p.h - 8, pick.x, pick.y, hit, hit)) continue;
      pick.active = false;
      if (pick.kind === "coin") {
        this.coins += 1;
        this.runCoins += 1;
        this.audio.coin();
        this.burst(pick.x + 8, pick.y + 8, 7, "#D28A3A", 110, "bead");
        this.persist();
        this.emit();
      } else if (pick.kind === "pull") {
        p.pullLeft = mooszugDuration(this.upgrades.mooszug);
        this.audio.pull();
        this.burst(pick.x + 12, pick.y + 12, 10, "#5A7A42", 150, "leaf");
      } else if (pick.kind === "gust") {
        p.gustLeft = gustDuration(this.upgrades.gust);
        p.vy = gustBoost(this.upgrades.gust);
        this.audio.gust();
        this.burst(pick.x + 12, pick.y + 12, 12, "#6B8F3A", 180, "leaf");
        this.achieve("blattwind");
        if (this.gustAfterKick > 0) this.gustCombos += 1;
      } else {
        p.jarLeft = jarDuration(this.upgrades.jar);
        this.usedFirefly = true;
        this.audio.jar();
        this.burst(pick.x + 12, pick.y + 12, 14, "#F6E36A", 140, "glow");
        this.achieve("jar");
      }
    }

    if (p.cling <= 0 && p.jarLeft <= 0) {
      for (const wall of this.world.walls) {
        if (!wall.active) continue;
        if (!wrapAabb(bodyX, p.y + 20, p.w, p.h - 28, wall.x, wall.y, wall.w, wall.h)) continue;
        const toward = wall.side < 0 ? p.vx < -40 || this.input.moveX < -0.2 : p.vx > 40 || this.input.moveX > 0.2;
        if (!toward) continue;
        if (this.clingCharges <= 0) continue;
        p.cling = clingTime(this.upgrades.wall);
        p.clingSide = wall.side;
        p.x = wall.side < 0 ? 22 : W - 22;
        p.vx = 0;
        p.vy = 0;
        this.audio.cling();
        this.burst(p.x, p.y + 36, 5, "#3D6B4F", 80, "leaf");
      }
    }

    for (const part of this.world.particles) {
      if (!part.active) continue;
      part.vy += 820 * dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.rot += part.spin * dt;
      part.life -= dt;
      if (part.life <= 0) part.active = false;
    }

    const heightPx = Math.max(0, this.startY - p.y);
    this.maxHeightPx = Math.max(this.maxHeightPx, heightPx);
    const stats = this.stats();
    const breakdown = scoreBreakdown(stats);
    this.meters = breakdown.meters;
    this.style = breakdown.style;
    const next = breakdown.total;
    if (next !== this.score) {
      this.score = next;
      if (this.score > this.best) {
        this.best = this.score;
        this.newBest = true;
      }
      this.emit();
      if (this.meters >= ACH_FEDERKERN_M) this.achieve("federkern");
      if (this.meters >= ACH_DAUERFLUG_M) this.achieve("dauerflug");
      if (this.meters >= ACH_GIPFEL_M) this.achieve("gipfel");
    }

    const follow = this.world.cameraY + this.world.viewH * 0.38;
    if (p.y < follow) this.world.cameraY -= follow - p.y;
    if (p.y > this.world.cameraY + this.world.viewH + 52) {
      this.die();
      return;
    }

    this.recycle();
    while (this.highestPlat > this.world.cameraY - 90) {
      const gap = lerp(50, 78, clamp(this.meters / 420, 0, 1)) + Math.random() * lerp(24, 44, clamp(this.meters / 420, 0, 1));
      this.spawnAt(this.highestPlat - gap, false);
    }
  }

  private recycle(): void {
    const cut = this.world.cameraY + this.world.viewH + 130;
    for (const list of [this.world.platforms, this.world.vines, this.world.pickups, this.world.walls]) {
      for (const it of list) if (it.active && it.y > cut) it.active = false;
    }
  }

  private stats(): RunStats {
    return {
      maxHeightPx: this.maxHeightPx,
      wallKicks: this.wallKicks,
      gustCombos: this.gustCombos,
      usedFirefly: this.usedFirefly,
      survivedVine: this.survivedVine,
      hops: this.hops,
    };
  }

  private die(): void {
    this.audio.fall();
    this.world.trauma = 1;
    this.burst(this.world.player.x, this.world.player.y + 40, 18, "#E08A3C", 240, "leaf");
    this.phase = "over";
    this.runs += 1;
    if (this.survivedVine && this.seenVine) this.achieve("dornenpass");
    this.persist();
    this.emit();
    const payload: GameOverPayload = {
      score: this.score,
      meters: this.meters,
      style: this.style,
      wallKicks: this.wallKicks,
      hops: this.hops,
      usedFirefly: this.usedFirefly,
      survivedVine: this.survivedVine,
      newBest: this.newBest,
      best: this.best,
      coins: this.coins,
      runCoins: this.runCoins,
    };
    notifyNative("onGameOver", JSON.stringify(payload));
    try {
      navigator.vibrate?.(28);
    } catch {
      /* optional */
    }
  }

  private achieve(id: AchievementId): void {
    if (this.unlocked.has(id)) return;
    this.unlocked.add(id);
    notifyNative("onAchievement", id);
  }

  private persist(): void {
    try {
      this.save.best = this.best;
      this.save.bestMeters = Math.max(this.save.bestMeters, this.meters);
      this.save.muted = this.muted;
      this.save.runs = this.runs;
      this.save.coins = this.coins;
      this.save.upgrades = this.upgrades;
      if (this.phase === "over") {
        this.save.lastScores = [
          { name: this.save.nickname || "Gast", score: this.score, at: Date.now() },
          ...this.save.lastScores,
        ].slice(0, 20);
      }
      writeSave(this.save);
    } catch {
      /* storage must never freeze the climb */
    }
  }

  private emit(): void {
    const hud: HudPayload = {
      phase: this.phase,
      score: this.score,
      meters: this.meters,
      style: this.style,
      best: this.best,
      muted: this.muted,
      wallKicks: this.wallKicks,
      newBest: this.newBest,
      coins: this.coins,
      runCoins: this.runCoins,
    };
    try {
      this.onHud(hud);
    } catch {
      /* overlay paint must never stop the climb */
    }
    notifyNative("onHud", JSON.stringify(hud));
  }

  private onResize(): void {
    this.resize();
  }

  private onVis(): void {
    if (document.hidden) {
      this.persist();
      if (this.phase === "playing") this.pause();
    } else {
      this.audio.resume();
    }
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.world.viewH = (h / w) * W;
  }

  private draw(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    drawWorld(this.ctx, this.world, w, h, dpr);
  }
}

export function attachDebug(game: HopsterGame): void {
  (window as unknown as { __hopster: HopsterGame }).__hopster = game;
}
