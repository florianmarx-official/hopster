import { describe, it, before } from "node:test";
import assert from "node:assert/strict";

function installHeadlessDom(): void {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<(e?: unknown) => void>>();
  const on = (type: string, fn: (e?: unknown) => void) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const off = (type: string, fn: (e?: unknown) => void) => listeners.get(type)?.delete(fn);
  const noop = (): void => undefined;
  const gradient = { addColorStop: noop };
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    translate: noop,
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arcTo: noop,
    arc: noop,
    ellipse: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    fillText: noop,
    clip: noop,
    drawImage: noop,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: () => ({ width: 12 }),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    lineJoin: "round",
    lineCap: "round",
    shadowColor: "",
    shadowBlur: 0,
  };

  const canvas = {
    width: 420,
    height: 720,
    clientWidth: 420,
    clientHeight: 720,
    style: {},
    getContext: () => ctx,
    addEventListener: on,
    removeEventListener: off,
    setPointerCapture: () => {
      throw new Error("setPointerCapture rejected");
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 420, height: 720, right: 420, bottom: 720 }),
  };

  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };

  const document = { hidden: false, addEventListener: on, removeEventListener: off };
  const windowObj = {
    addEventListener: on,
    removeEventListener: off,
    devicePixelRatio: 1,
    AudioContext: undefined,
    localStorage,
    document,
    HopsterNative: undefined as unknown,
    DeviceOrientationEvent: undefined,
  };
  const g = globalThis as typeof globalThis & {
    window: typeof windowObj;
    document: typeof document;
    localStorage: typeof localStorage;
    requestAnimationFrame: (cb: FrameRequestCallback) => number;
    cancelAnimationFrame: (id: number) => void;
    hopsterCanvas: typeof canvas;
  };
  g.window = windowObj;
  g.document = document;
  g.localStorage = localStorage;
  g.requestAnimationFrame = () => 1;
  g.cancelAnimationFrame = noop;
  g.hopsterCanvas = canvas;
}

before(installHeadlessDom);

describe("Hopster hop loop", () => {
  it("keeps bouncing after hop 1 even if native bridges throw", async () => {
    const g = globalThis as typeof globalThis & {
      hopsterCanvas: HTMLCanvasElement;
      window: { HopsterNative?: Record<string, unknown> };
    };
    let achievements = 0;
    let huds = 0;
    g.window.HopsterNative = {
      onReady: () => {
        throw new Error("onReady boom");
      },
      onAchievement: () => {
        achievements += 1;
        throw new Error("onAchievement boom");
      },
      onHud: () => {
        huds += 1;
        throw new Error("onHud boom");
      },
      onPause: () => {
        throw new Error("onPause boom");
      },
      onGameOver: () => {
        throw new Error("onGameOver boom");
      },
    };

    const { HopsterGame } = await import("./game.ts");
    const game = new HopsterGame(g.hopsterCanvas, () => {
      throw new Error("web onHud boom");
    });
    game.prepareHopTest();
    const hops: number[] = [];
    for (let i = 0; i < 900; i++) {
      game.advanceForTest(1);
      if (game.hops !== hops.at(-1)) hops.push(game.hops);
      if (game.hops >= 6) break;
    }
    assert.ok(game.hops >= 5, `expected 5+ bounces, got ${game.hops} after ${hops.join(",")}`);
    assert.equal(game.phase, "playing");
    assert.ok(achievements >= 1, "first landing should still try federstart");
    assert.ok(huds >= 1, "HUD updates must keep firing after hop 1");
    game.destroy();
  });

  it("shows paused and over phases instead of a silent still", async () => {
    const g = globalThis as typeof globalThis & { hopsterCanvas: HTMLCanvasElement };
    const { HopsterGame } = await import("./game.ts");
    const phases: string[] = [];
    const game = new HopsterGame(g.hopsterCanvas, (hud) => {
      phases.push(hud.phase);
    });
    game.prepareHopTest();
    game.pause();
    assert.equal(game.phase, "paused");
    game.resume();
    assert.equal(game.phase, "playing");
    game.world.player.y = game.world.cameraY + game.world.viewH + 80;
    game.advanceForTest(1);
    assert.equal(game.phase, "over");
    game.destroy();
  });
});
