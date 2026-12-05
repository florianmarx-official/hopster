import type { Particle, Pickup, Platform, Player, Vine, WallMoss, World } from "./game";

export const PAPER = "#F4EBD0";
export const MOSS = "#3D6B4F";
export const INK = "#1A1814";

function hash(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawWorld(ctx: CanvasRenderingContext2D, world: World, cssW: number, cssH: number, dpr: number): void {
  const scale = cssW / world.width;
  const viewH = cssH / scale;
  world.viewH = viewH;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

  let shakeX = 0;
  let shakeY = 0;
  if (world.trauma > 0) {
    const mag = world.trauma * world.trauma * 8;
    shakeX = (hash(world.time * 41) * 2 - 1) * mag;
    shakeY = (hash(world.time * 67 + 3) * 2 - 1) * mag;
  }
  ctx.translate(shakeX, -world.cameraY + shakeY);

  drawSky(ctx, world);
  drawTerraces(ctx, world, viewH);
  for (const wall of world.walls) if (wall.active) drawWall(ctx, wall);
  for (const plat of world.platforms) if (plat.active) drawPlatform(ctx, plat);
  for (const vine of world.vines) if (vine.active) drawVine(ctx, vine, world.time);
  for (const pick of world.pickups) if (pick.active) drawPickup(ctx, pick, world.time);
  for (const p of world.particles) if (p.active) drawParticle(ctx, p);
  drawPip(ctx, world.player);

  if (world.player.x < 70) {
    ctx.save();
    ctx.translate(world.width, 0);
    drawPip(ctx, world.player);
    ctx.restore();
  } else if (world.player.x > world.width - 70) {
    ctx.save();
    ctx.translate(-world.width, 0);
    drawPip(ctx, world.player);
    ctx.restore();
  }
}

function drawSky(ctx: CanvasRenderingContext2D, world: World): void {
  const top = world.cameraY - 40;
  const h = world.viewH + 80;
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, "#F0C24A");
  g.addColorStop(0.28, "#E8B84A");
  g.addColorStop(0.62, "#7A9A4A");
  g.addColorStop(1, "#2F5640");
  ctx.fillStyle = g;
  ctx.fillRect(-40, top, world.width + 80, h);

  const cam = world.cameraY;
  for (let band = 0; band < 5; band++) {
    const depth = 0.12 + band * 0.07;
    const y0 = cam + (band * 90 + ((cam * depth) % 90)) - 40;
    ctx.fillStyle = `rgba(58, 72, 48, ${0.10 + band * 0.06})`;
    ctx.beginPath();
    ctx.moveTo(-20, y0 + 70);
    let x = -20;
    while (x < world.width + 40) {
      const step = 36 + hash(band * 11 + x) * 28;
      const rise = 18 + hash(band * 7 + x + 3) * 34;
      ctx.lineTo(x + step * 0.4, y0 + 28 - rise);
      ctx.lineTo(x + step, y0 + 70 - rise * 0.25);
      x += step;
    }
    ctx.lineTo(world.width + 40, y0 + 120);
    ctx.lineTo(-20, y0 + 120);
    ctx.fill();
  }

  for (let i = 0; i < 10; i++) {
    const seed = i * 23;
    const x = hash(seed) * world.width;
    const y = cam + hash(seed + 4) * world.viewH;
    ctx.fillStyle = `rgba(62, 54, 40, ${0.12 + hash(seed + 1) * 0.18})`;
    ctx.fillRect(x, y, 22 + hash(seed + 2) * 40, 14 + hash(seed + 8) * 18);
    ctx.fillStyle = "rgba(45, 70, 48, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x + 16, y - 8, 9, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 22; i++) {
    const glow = hash(i * 19 + 2);
    const x = glow * world.width;
    const y = top + hash(i * 31 + world.time * 0.02) * h;
    ctx.fillStyle = `rgba(255, 236, 140, ${0.28 + glow * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + glow * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerraces(ctx: CanvasRenderingContext2D, world: World, viewH: number): void {
  const cam = world.cameraY;
  for (let layer = 0; layer < 3; layer++) {
    const parallax = 0.22 + layer * 0.12;
    const drift = cam * parallax;
    for (let i = 0; i < 5; i++) {
      const seed = layer * 17 + i * 9;
      const x = hash(seed) * world.width - 30;
      const y = ((hash(seed + 3) * 1600 + drift) % 1600) + cam - 220;
      if (y < cam - 140 || y > cam + viewH + 140) continue;
      const w = 48 + hash(seed + 5) * 70;
      const hh = 26 + layer * 8;
      ctx.fillStyle = layer === 0 ? "rgba(90, 78, 58, 0.22)" : "rgba(61, 80, 52, 0.32)";
      ctx.beginPath();
      ctx.moveTo(x, y + hh);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x + w - 6, y + 4);
      ctx.lineTo(x + w, y + hh);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function mossCap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.fillStyle = "#3D6B4F";
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 3);
  ctx.quadraticCurveTo(x + w * 0.25, y - 7, x + w * 0.5, y - 4);
  ctx.quadraticCurveTo(x + w * 0.78, y - 9, x + w - 4, y + 3);
  ctx.lineTo(x + w - 6, y + 8);
  ctx.lineTo(x + 6, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2A4A38";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.3, y - 1, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.62, y - 2, 6, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlatform(ctx: CanvasRenderingContext2D, plat: Platform): void {
  const { x, y, w } = plat;
  ctx.fillStyle = "rgba(26,24,20,0.16)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 18, w * 0.42, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (plat.kind === "drift") {
    ctx.fillStyle = "#5A6A52";
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y + 15);
    ctx.lineTo(x + w * 0.28, y + 2);
    ctx.lineTo(x + w * 0.72, y + 1);
    ctx.lineTo(x + w * 0.9, y + 14);
    ctx.lineTo(x + w * 0.7, y + 20);
    ctx.lineTo(x + w * 0.3, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    mossCap(ctx, x + 8, y + 2, w - 16);
    ctx.fillStyle = "#C97B4A";
    ctx.beginPath();
    ctx.arc(x + w * 0.55, y + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (plat.kind === "crumb") {
    ctx.fillStyle = "#6B3F28";
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x + w * 0.45, y + 3);
    ctx.lineTo(x + w - 6, y + 1);
    ctx.lineTo(x + w, y + 17);
    ctx.lineTo(x + w * 0.6, y + 20);
    ctx.lineTo(x + 4, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4A2A18";
    ctx.fillRect(x + 10, y + 10, 5, 4);
    ctx.fillRect(x + w * 0.55, y + 8, 7, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#3D6B4F";
    ctx.fillRect(x + 12, y - 2, w * 0.28, 5);
    return;
  }

  if (plat.kind === "hang") {
    ctx.strokeStyle = "#355C3A";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 28);
    ctx.quadraticCurveTo(x + 8, y - 10, x + 12, y);
    ctx.moveTo(x + w - 10, y - 28);
    ctx.quadraticCurveTo(x + w - 6, y - 10, x + w - 14, y);
    ctx.stroke();
    ctx.fillStyle = "#7A7460";
    roundRect(ctx, x, y, w, 14, 3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, 14, 3);
    ctx.stroke();
    mossCap(ctx, x, y, w);
    ctx.strokeStyle = "#2F5A38";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const hx = x + 10 + i * ((w - 20) / 3);
      ctx.beginPath();
      ctx.moveTo(hx, y + 14);
      ctx.quadraticCurveTo(hx + 6, y + 24, hx - 3, y + 36);
      ctx.stroke();
    }
    return;
  }

  ctx.fillStyle = "#6E6250";
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 6);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x + w - 8, y + 3);
  ctx.lineTo(x + w + 2, y + 24);
  ctx.lineTo(x + 2, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4E4638";
  ctx.fillRect(x + 6, y + 10, w - 14, 8);
  ctx.strokeStyle = "rgba(244,235,208,0.22)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + 18, y + 14, 5, 0, Math.PI * 1.6);
  ctx.moveTo(x + w * 0.55, y + 9);
  ctx.lineTo(x + w * 0.62, y + 18);
  ctx.lineTo(x + w * 0.7, y + 10);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  mossCap(ctx, x - 2, y, w + 4);
}

function drawWall(ctx: CanvasRenderingContext2D, wall: WallMoss): void {
  ctx.save();
  ctx.fillStyle = "#3D6B4F";
  roundRect(ctx, wall.x, wall.y, wall.w, wall.h, 10);
  ctx.fill();
  ctx.fillStyle = "#2A4E38";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(wall.x + 6 + (i % 2) * 8, wall.y + 10 + i * 12, 7, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, wall.x, wall.y, wall.w, wall.h, 10);
  ctx.stroke();
  ctx.restore();
}

function drawVine(ctx: CanvasRenderingContext2D, vine: Vine, time: number): void {
  const sway = Math.sin(time * 1.7 + vine.phase) * 10;
  ctx.save();
  ctx.translate(vine.x + vine.w / 2, vine.y);
  ctx.rotate(sway * 0.02);
  ctx.strokeStyle = "#4A6B32";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, vine.h * 0.45, 0, vine.h);
  ctx.stroke();
  ctx.fillStyle = "#6B2E2E";
  for (let i = 0; i < 5; i++) {
    const t = 0.15 + i * 0.16;
    const px = sway * t * 0.6;
    const py = vine.h * t;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (i % 2 ? 9 : -9), py + 4);
    ctx.lineTo(px + (i % 2 ? 2 : -2), py + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#3D5A28";
  ctx.beginPath();
  ctx.ellipse(4, 8, 8, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, pick: Pickup, time: number): void {
  const bob = Math.sin(time * 5 + pick.x) * 3;
  const x = pick.x;
  const y = pick.y + bob;
  if (pick.kind === "coin") {
    ctx.fillStyle = "#C97A32";
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 11, 7.2, 5.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#E8B25A";
    ctx.beginPath();
    ctx.ellipse(x + 8.5, y + 9.5, 2.4, 1.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (pick.kind === "pull") {
    ctx.strokeStyle = "#4E6B3A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 12, y + 12, 9, time, time + Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = "#7A9A4A";
    for (let i = 0; i < 6; i++) {
      const a = time * 2 + i;
      ctx.beginPath();
      ctx.arc(x + 12 + Math.cos(a) * 7, y + 12 + Math.sin(a) * 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (pick.kind === "gust") {
    ctx.strokeStyle = "rgba(244,235,208,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 14, y + 12, 10, 0.2, Math.PI * 1.3);
    ctx.stroke();
    ctx.fillStyle = "#6B8F3A";
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(x + 7 + i * 4, y + 9 + (i % 2) * 7);
      ctx.rotate(0.5 * i + time);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  ctx.fillStyle = "#C9D7A8";
  roundRect(ctx, x + 6, y + 4, 18, 22, 5);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, x + 6, y + 4, 18, 22, 5);
  ctx.stroke();
  ctx.fillStyle = "#8A6A3A";
  roundRect(ctx, x + 8, y + 1, 14, 6, 2);
  ctx.fill();
  ctx.fillStyle = "#F6E36A";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + 10 + (i % 3) * 5, y + 12 + Math.floor(i / 3) * 6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, p.life / p.max);
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  if (p.shape === "bead") {
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.38, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === "leaf") {
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPip(ctx: CanvasRenderingContext2D, player: Player): void {
  const squash = player.squash;
  const stretch = 1 + squash * 0.26;
  const thin = 1 - squash * 0.2;
  const headR = 20 * stretch;
  ctx.save();
  ctx.translate(player.x, player.y + player.h);
  ctx.scale(player.facing < 0 ? -1 : 1, 1);
  ctx.scale(thin, stretch);

  if (player.glow > 0) {
    ctx.fillStyle = `rgba(246, 227, 106, ${0.22 + player.glow * 0.25})`;
    ctx.beginPath();
    ctx.arc(0, -46, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  const coils = 5;
  for (let i = 0; i < coils; i++) {
    const cy = -22 + i * 5.2;
    ctx.beginPath();
    ctx.ellipse(0, cy, 7.4 - i * 0.18, 3.2, 0.22, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#2F6B4A" : "#6A9A52";
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#8FBF6A";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-8.5, -17.5, 4.6, 2.3, -0.75, 0, Math.PI * 2);
  ctx.ellipse(8.2, -11.5, 4.3, 2.2, 0.7, 0, Math.PI * 2);
  ctx.ellipse(-6.5, -7.2, 3.7, 2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#2A9D8F";
  roundRect(ctx, -11, -4, 22, 11, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#F4EBD0";
  ctx.fillRect(-11, 5, 22, 4);
  ctx.fillStyle = "#F4EBD0";
  ctx.fillRect(-11, -4, 6, 8);
  ctx.strokeStyle = "#F4EBD0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -1);
  ctx.lineTo(-2, 3);
  ctx.lineTo(0, -1);
  ctx.lineTo(2, 3);
  ctx.lineTo(4, -1);
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = "#E08A3C";
  ctx.beginPath();
  ctx.arc(0, -48, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#D07830";
  ctx.beginPath();
  ctx.ellipse(-13, -64, 5, 6, -0.3, 0, Math.PI * 2);
  ctx.ellipse(13, -64, 5, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#E8A070";
  ctx.beginPath();
  ctx.ellipse(-13, -64, 2.4, 3, -0.3, 0, Math.PI * 2);
  ctx.ellipse(13, -64, 2.4, 3, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.ellipse(1, -42, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(5, -54, 3.3, 0, Math.PI * 2);
  ctx.arc(13, -54, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(6.2, -55.2, 1.1, 0, Math.PI * 2);
  ctx.arc(14.2, -55.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#E89AA8";
  ctx.beginPath();
  ctx.arc(9, -47, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (player.mouthOpen) {
    ctx.arc(9, -42, 3.2, 0.15, Math.PI - 0.15);
  } else {
    ctx.arc(9, -43, 3.4, 0.2, Math.PI - 0.2);
  }
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6, -46);
  ctx.lineTo(-18, -48);
  ctx.moveTo(-6, -44);
  ctx.lineTo(-17, -42);
  ctx.moveTo(16, -46);
  ctx.lineTo(24, -49);
  ctx.stroke();

  ctx.restore();
}
