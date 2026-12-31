// ice-art.js — everything painted on the rink: aurora night boards, pebbled
// ice, the house, granite stones with team handles, sweepers and brush trails.

import { SHEET } from './physics.js';
import { TEAMS } from './scoring.js';

export const VIEW = { w: 1280, h: 720, panelX: 1024 };

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Pre-rendered pebble speckle so the ice texture is stable frame to frame.
let pebbleLayer = null;
function buildPebbles() {
  pebbleLayer = document.createElement('canvas');
  pebbleLayer.width = VIEW.w; pebbleLayer.height = VIEW.h;
  const c = pebbleLayer.getContext('2d');
  const rand = seededRandom(20261231);
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    const r = 0.6 + rand() * 1.7;
    c.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,170,215,0.28)';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  for (let i = 0; i < 46; i++) { // faint skate scratches
    const x = SHEET.left + rand() * 900, y = SHEET.top + rand() * 500;
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + 40 + rand() * 80, y + (rand() - 0.5) * 36,
      x + 110 + rand() * 130, y + (rand() - 0.5) * 50);
    c.stroke();
  }
}

export function drawArena(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#0a1f3d');
  bg.addColorStop(0.55, '#0d2c52');
  bg.addColorStop(1, '#071426');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawAurora(ctx, time);
  drawCrowd(ctx);
}

function drawAurora(ctx, time) {
  const ribbons = [
    ['rgba(64,255,190,0.20)', 26, 0.0],
    ['rgba(80,200,255,0.16)', 44, 1.7],
    ['rgba(170,110,255,0.13)', 62, 3.4],
  ];
  for (const [colour, baseY, phase] of ribbons) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, baseY + 34);
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = baseY + Math.sin(x * 0.006 + phase + time * 0.00022) * 13
        + Math.sin(x * 0.017 + phase * 2) * 5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW.w, 0); ctx.lineTo(0, 0);
    ctx.closePath(); ctx.fill();
  }
  const rand = seededRandom(777);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i++) {
    const x = rand() * VIEW.w, y = rand() * 86;
    ctx.globalAlpha = 0.25 + rand() * 0.7;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

function drawCrowd(ctx) {
  const rand = seededRandom(4242);
  const coats = ['#274b73', '#33587f', '#1d3a5c', '#3d6390', '#59395e', '#6e4a3a'];
  for (let row = 0; row < 2; row++) {
    for (let x = 18; x < VIEW.w - 10; x += 17) {
      const y = 668 + row * 24 + rand() * 4;
      ctx.fillStyle = coats[Math.floor(rand() * coats.length)];
      ctx.beginPath(); ctx.arc(x + rand() * 5, y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8c39a';
      ctx.beginPath(); ctx.arc(x + rand() * 5, y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawSheet(ctx) {
  if (!pebbleLayer) buildPebbles();
  // Boards and shadow under the sheet.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, SHEET.left - 14, SHEET.top - 12, SHEET.right - SHEET.left + 28,
    SHEET.bottom - SHEET.top + 26, 18); ctx.fill();
  ctx.fillStyle = '#123a66';
  roundRect(ctx, SHEET.left - 12, SHEET.top - 10, SHEET.right - SHEET.left + 24,
    SHEET.bottom - SHEET.top + 22, 16); ctx.fill();
  // Ice with a soft centre glow.
  const ice = ctx.createRadialGradient(560, 378, 120, 560, 378, 760);
  ice.addColorStop(0, '#f4faff');
  ice.addColorStop(0.55, '#dceefc');
  ice.addColorStop(1, '#b9d7f2');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left,
    SHEET.bottom - SHEET.top, 10); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left,
    SHEET.bottom - SHEET.top, 10); ctx.clip();
  ctx.drawImage(pebbleLayer, 0, 0);
  drawHouse(ctx);
  drawSheetLines(ctx);
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,130,190,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left,
    SHEET.bottom - SHEET.top, 10); ctx.stroke();
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.rings[0], '#1c5fa8'],
    [SHEET.rings[1], '#f7fbff'],
    [SHEET.rings[2], '#d92b32'],
    [SHEET.rings[3], '#f7fbff'],
  ];
  for (const [r, colour] of rings) {
    const g = ctx.createRadialGradient(
      SHEET.houseX - r * 0.35, SHEET.houseY - r * 0.4, r * 0.1,
      SHEET.houseX, SHEET.houseY, r);
    g.addColorStop(0, shade(colour, 26));
    g.addColorStop(1, colour);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,60,110,0.35)';
  ctx.lineWidth = 1.5;
  for (const r of SHEET.rings) {
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.stroke();
  }
  // The button.
  ctx.fillStyle = '#123a66';
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(SHEET.houseX - 1.5, SHEET.houseY - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
}

function drawSheetLines(ctx) {
  ctx.lineWidth = 3;
  // Centre line and tee line.
  ctx.strokeStyle = 'rgba(28,95,168,0.4)';
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.centreY);
  ctx.lineTo(SHEET.right, SHEET.centreY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.houseX, SHEET.top);
  ctx.lineTo(SHEET.houseX, SHEET.bottom); ctx.stroke();
  // Hog line (must cross) and back line.
  ctx.strokeStyle = 'rgba(217,43,50,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.top);
  ctx.lineTo(SHEET.hogX, SHEET.bottom); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.backX, SHEET.top);
  ctx.lineTo(SHEET.backX, SHEET.bottom); ctx.stroke();
  // The hack at the delivery end.
  ctx.fillStyle = '#274b73';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 9, 30, 18, 5); ctx.fill();
  ctx.fillStyle = '#8fd0ff';
  roundRect(ctx, SHEET.hackX - 22, SHEET.centreY - 5, 22, 10, 4); ctx.fill();
  // Small line labels a judge can read at a glance.
  ctx.fillStyle = 'rgba(18,58,102,0.72)';
  ctx.font = '700 13px "Avenir Next", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX, SHEET.top + 20);
  ctx.textAlign = 'right';
  ctx.fillText('BACK LINE', SHEET.backX - 8, SHEET.top + 20);
  ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE', SHEET.houseX, SHEET.houseY + SHEET.rings[0] + 24);
  // Faint arena branding frozen into the ice at the delivery end.
  ctx.save();
  ctx.translate(300, SHEET.centreY + 128);
  ctx.fillStyle = 'rgba(28,95,168,0.16)';
  ctx.font = '900 44px "Avenir Next", "Segoe UI", sans-serif';
  ctx.fillText('AURORA BUTTON', 0, 0);
  ctx.font = '800 17px "Avenir Next", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(28,95,168,0.30)';
  ctx.fillText('★ CHAMPIONSHIP SHEET ★', 0, 28);
  ctx.restore();
}

export function drawBrushTrail(ctx, trail, team, strength = 1) {
  if (!trail || trail.length < 2) return;
  const colour = TEAMS[team].colour;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Segment by segment so the polished lane fades back toward the hack
  // and glows brightest right behind the stone, where the brush just worked.
  for (let i = 1; i < trail.length; i++) {
    const fade = 0.25 + 0.75 * (i / trail.length);
    const a = trail[i - 1], b = trail[i];
    const passes = [
      [34, `rgba(110,210,255,${0.30 * strength * fade})`],
      [19, hexA(colour, 0.42 * strength * fade)],
      [7, `rgba(255,255,255,${0.75 * strength * fade})`],
    ];
    for (const [width, style] of passes) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Melt sparkles along the polished lane.
  ctx.fillStyle = `rgba(255,255,255,${0.85 * strength})`;
  for (let i = 2; i < trail.length; i += 3) {
    const p = trail[i];
    star(ctx, p.x + ((i * 37) % 13) - 6, p.y + ((i * 53) % 15) - 7, 3.4);
  }
}

export function drawTrajectory(ctx, path, team) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.setLineDash([2, 11]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = hexA(TEAMS[team].colour, 0.85);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const end = path[path.length - 1];
  ctx.strokeStyle = TEAMS[team].dark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR + 3, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawStone(ctx, stone, opts = {}) {
  const team = TEAMS[stone.team];
  const { x, y } = stone;
  const r = SHEET.stoneR;
  // Contact shadow.
  ctx.fillStyle = 'rgba(15,45,80,0.32)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 6, r * 0.98, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  // Granite body with a polished running band.
  const body = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.15, x, y, r);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.45, '#dbe7f2');
  body.addColorStop(0.8, '#9db4c9');
  body.addColorStop(1, '#6d87a0');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,70,105,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y, r - 0.7, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, Math.PI * 0.95, Math.PI * 1.55); ctx.stroke();
  // Team handle: a coloured grip bar on a raised hub.
  const hub = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, r * 0.62);
  hub.addColorStop(0, team.light);
  hub.addColorStop(0.55, team.colour);
  hub.addColorStop(1, team.dark);
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
  const turn = opts.handleAngle ?? (stone.spin >= 0 ? -0.6 : 0.6);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(turn);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, -r * 0.52, -3.4, r * 1.04, 6.8, 3.4); ctx.fill();
  ctx.fillStyle = team.dark;
  roundRect(ctx, -r * 0.52, -3.4, 7, 6.8, 3.4); ctx.fill();
  roundRect(ctx, r * 0.52 - 7, -3.4, 7, 6.8, 3.4); ctx.fill();
  ctx.restore();
  if (opts.glow) {
    ctx.strokeStyle = 'rgba(255,214,64,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2); ctx.stroke();
  }
  if (opts.label) {
    ctx.fillStyle = '#123a66';
    ctx.font = '800 12px "Avenir Next", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, x, y - r - 9);
  }
}

// One sweeper: team jacket, head, and a broom working the ice ahead of
// the stone. `phase` drives the brush stroke; `side` is -1 or +1.
export function drawSweeper(ctx, stone, side, phase, intensity) {
  const team = TEAMS[stone.team];
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const px = -uy * side, py = ux * side;
  const bob = Math.sin(phase * 2) * 2.2 * intensity;
  const bx = stone.x + ux * 42 + px * 40;
  const by = stone.y + uy * 42 + py * 40 + bob;
  const brushSwing = Math.sin(phase) * 13 * (0.35 + intensity);
  const brushX = stone.x + ux * (26 + brushSwing * 0.4) + px * 7;
  const brushY = stone.y + uy * (26 + brushSwing * 0.4) + py * 7
    + Math.cos(phase) * 6 * intensity;
  // Motion arcs from the brush.
  if (intensity > 0.15) {
    ctx.strokeStyle = `rgba(160,225,255,${0.55 * intensity})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(brushX, brushY, 12 + i * 7, phase + i, phase + i + 1.5);
      ctx.stroke();
    }
  }
  // Broom shaft and brush head.
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(brushX, brushY); ctx.stroke();
  ctx.save();
  ctx.translate(brushX, brushY);
  ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
  ctx.fillStyle = team.colour;
  roundRect(ctx, -13, -4.5, 26, 9, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -10; i <= 10; i += 4) ctx.fillRect(i, 4, 2, 4);
  ctx.restore();
  // Body: jacket capsule, trousers, head with team cap.
  ctx.fillStyle = 'rgba(15,45,80,0.30)';
  ctx.beginPath(); ctx.ellipse(bx + 2, by + 13, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22364e';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx - 4, by + 6); ctx.lineTo(bx - 8, by + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 4, by + 6); ctx.lineTo(bx + 9, by + 15); ctx.stroke();
  const jacket = ctx.createLinearGradient(bx - 11, by - 14, bx + 11, by + 10);
  jacket.addColorStop(0, team.light);
  jacket.addColorStop(0.5, team.colour);
  jacket.addColorStop(1, team.dark);
  ctx.fillStyle = jacket;
  roundRect(ctx, bx - 11, by - 14, 22, 24, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(bx - 11, by - 2, 22, 3.4);
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(bx, by - 20, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(bx, by - 22, 7.6, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(bx - 8, by - 23, 16, 3);
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(angle) * rad, py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount), g = clamp(((n >> 8) & 255) + amount),
    b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}
