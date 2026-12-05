export class GardenInput {
  moveX = 0;
  justPause = false;
  kickPressed = false;
  private keys = new Set<string>();
  private pointerX: number | null = null;
  private tiltX = 0;
  private tiltEnabled = false;
  private pauseHeld = false;
  private prevPause = false;
  private kickHeld = false;

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.onKey = this.onKey.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onOrient = this.onOrient.bind(this);
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
  }

  destroy(): void {
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    window.removeEventListener("deviceorientation", this.onOrient);
  }

  async requestTilt(): Promise<void> {
    try {
      const DOE = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };
      if (typeof DOE.requestPermission === "function") {
        if ((await DOE.requestPermission()) !== "granted") return;
      }
      this.tiltEnabled = true;
      window.addEventListener("deviceorientation", this.onOrient);
    } catch {
      /* tilt optional */
    }
  }

  sample(): void {
    let x = 0;
    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) x -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) x += 1;
    let pads: (Gamepad | null)[] = [];
    try {
      pads = navigator.getGamepads?.() ?? [];
    } catch {
      pads = [];
    }
    for (const pad of pads) {
      if (!pad) continue;
      const axis = pad.axes[0] ?? 0;
      if (Math.abs(axis) > 0.16) x += Math.sign(axis) * ((Math.abs(axis) - 0.16) / 0.84);
      if (pad.buttons[14]?.pressed) x -= 1;
      if (pad.buttons[15]?.pressed) x += 1;
      if (pad.buttons[9]?.pressed) this.pauseHeld = true;
      if (pad.buttons[0]?.pressed) this.kickHeld = true;
    }
    if (this.pointerX !== null) x = this.pointerX;
    else if (this.tiltEnabled && Math.abs(this.tiltX) > 0.05) x += this.tiltX;
    this.moveX = Math.max(-1, Math.min(1, x));
    const pause = this.pauseHeld || this.keys.has("Escape") || this.keys.has("KeyP");
    this.justPause = pause && !this.prevPause;
    this.prevPause = pause;
    this.pauseHeld = false;
    this.kickPressed = this.kickHeld || this.keys.has("Space") || this.keys.has("ArrowUp") || this.keys.has("KeyW");
    this.kickHeld = false;
  }

  private onKey(e: KeyboardEvent): void {
    const watch = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW", "Space", "Escape", "KeyP"]);
    if (watch.has(e.code)) e.preventDefault();
    this.keys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onBlur(): void {
    this.keys.clear();
    this.pointerX = null;
  }

  private onPointerDown(e: PointerEvent): void {
    if (e.button === 0 || e.pointerType !== "mouse") {
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        /* some WebViews reject capture */
      }
      this.updatePointer(e);
      this.kickHeld = true;
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.pointerX !== null) this.updatePointer(e);
  }

  private onPointerUp(): void {
    this.pointerX = null;
  }

  private updatePointer(e: PointerEvent): void {
    const box = this.canvas.getBoundingClientRect();
    if (box.width <= 0) return;
    const n = (e.clientX - box.left) / box.width;
    this.pointerX = Math.max(-1, Math.min(1, (n - 0.5) * 2.15));
  }

  private onOrient(e: DeviceOrientationEvent): void {
    if (e.gamma == null) return;
    this.tiltX = Math.max(-1, Math.min(1, e.gamma / 24));
  }
}
