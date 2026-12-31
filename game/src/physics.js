// physics.js — stone motion on pebbled ice: friction, curl, collisions,
// and the sweeping effect that melts a slick lane under the brush.

export const SHEET = {
  left: 56, right: 1006, top: 118, bottom: 638,
  hackX: 148, centreY: 378,
  houseX: 838, houseY: 378,
  hogX: 566, backX: 992,
  stoneR: 16,
  rings: [152, 104, 58, 24],
};

export const ICE = {
  friction: 54,          // px/s^2 of deceleration on unswept ice
  sweptFriction: 0.52,   // friction multiplier while the brush is working
  sweptCurl: 0.55,       // curl multiplier while sweeping (stone runs straighter)
  restitution: 0.92,     // granite-on-granite bounce
  stopSpeed: 4,          // below this a stone is at rest
};

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, trail: [] };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s, trail: [] }));
}

// One physics step. `sweep` is 0..1 brush intensity on the moving stone.
// Returns collision events [{a, b, impact}] for sound and sparks.
export function stepStones(stones, dt, sweep = 0, sweptStone = null) {
  const events = [];
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = speedOf(s);
    if (speed <= ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const brushed = s === sweptStone ? sweep : 0;
    const friction = ICE.friction * (1 - brushed * (1 - ICE.sweptFriction));
    // Curl: a turning stone bends sideways, harder as it slows down.
    const curlAccel = s.spin * Math.min(17, 1050 / (speed + 70))
      * (1 - brushed * (1 - ICE.sweptCurl));
    s.vx += (-ux * friction - uy * curlAccel) * dt;
    s.vy += (-uy * friction + ux * curlAccel) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (speedOf(s) <= ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; }
  }
  // Equal-mass elastic collisions with a whisper of energy loss.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = SHEET.stoneR * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -(1 + ICE.restitution) * rel / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = speedOf(a) > ICE.stopSpeed;
        b.moving = speedOf(b) > ICE.stopSpeed;
        // A struck stone picks up a little of the striker's turn.
        b.spin = b.spin * 0.6 + a.spin * 0.4;
        events.push({ a, b, impact: -rel });
      }
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Stones that leave the sheet, cross the back line, or stop short of the
// hog line without touching another stone are removed from play.
export function settleStones(stones, thrownStone) {
  for (const s of stones) {
    if (s.out) continue;
    const sideOut = s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6;
    const backOut = s.x - SHEET.stoneR > SHEET.backX;
    if (sideOut || backOut) s.out = true;
  }
  if (thrownStone && !thrownStone.out && thrownStone.x + SHEET.stoneR < SHEET.hogX) {
    const touched = stones.some((s) => s !== thrownStone && !s.out
      && Math.hypot(s.x - thrownStone.x, s.y - thrownStone.y) < SHEET.stoneR * 2 + 2);
    if (!touched) thrownStone.out = true;
  }
  return stones.filter((s) => !s.out);
}

// Simulate a throw on cloned stones until everything stops.
// Used for the aim preview and by the AI skip to search for its shot.
export function simulateThrow(stones, team, angle, power, spin, sweep = 0) {
  const sim = cloneStones(stones.filter((s) => !s.out));
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  const speed = powerToSpeed(power);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  sim.push(stone);
  const path = [{ x: stone.x, y: stone.y }];
  let guard = 0;
  while (anyMoving(sim) && guard++ < 2400) {
    stepStones(sim, 1 / 60, sweep, stone);
    if (guard % 4 === 0) path.push({ x: stone.x, y: stone.y });
  }
  settleStones(sim, stone);
  path.push({ x: stone.x, y: stone.y });
  return { stones: sim, thrown: stone, path };
}

export function powerToSpeed(power) {
  return 118 + (power / 100) * 322;
}

export function speedToPower(speed) {
  return ((speed - 118) / 322) * 100;
}

// Power that stops a stone after travelling `distance` px, unswept.
export function drawPowerFor(distance) {
  const speed = Math.sqrt(2 * ICE.friction * Math.max(10, distance));
  return Math.max(4, Math.min(100, speedToPower(speed)));
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.centreY);
}

export function inHouse(stone) {
  return distanceToButton(stone) <= SHEET.rings[0] + SHEET.stoneR;
}
