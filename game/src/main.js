// main.js — Aurora Button game flow: title, aiming with a curl preview,
// delivery, live sweeping, the rival skip's turn, end scoring and rematch.

import {
  SHEET, makeStone, stepStones, anyMoving, settleStones, simulateThrow,
  powerToSpeed, drawPowerFor, speedOf,
} from './physics.js';
import {
  TEAMS, makeMatch, nextThrower, recordEnd, scoreEnd, shotStone, otherTeam,
} from './scoring.js';
import { chooseShot, DIFFICULTIES } from './ai-skip.js';
import {
  VIEW, drawArena, drawSheet, drawStone, drawSweeper, drawBrushTrail,
  drawTrajectory,
} from './ice-art.js';
import {
  drawTopBar, drawSidePanel, drawBanner, drawTitleScreen, drawMatchEnd,
} from './hud.js';
import {
  playClack, startRumble, stopRumble, playSwish, playCheer, playWhistle,
  setMuted, isMuted,
} from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();

const game = {
  mode: 'title',           // title | aim | charge | sliding | aiAim | endBanner | matchEnd
  match: makeMatch(4, 8),
  stones: [],
  difficulty: 'pro',
  aimAngle: 0,
  aimY: SHEET.centreY,
  power: 62,
  spin: 0.8,
  charging: false,
  chargeDir: 1,
  movingStone: null,
  sweepPower: 0,           // 0..100, built by mashing, decays fast
  sweepPhase: 0,
  brushTrail: [],
  fadingTrails: [],        // [{points, team, alpha}]
  sparks: [],
  message: 'Welcome to the Aurora Button',
  banner: null,            // {title, subtitle, until, next}
  aiTimer: 0,
  aiPlan: null,
  lastTime: 0,
  shotMode: null,
};

const DRAW_POWER = drawPowerFor(SHEET.houseX - SHEET.hackX);

function resetMatch() {
  game.match = makeMatch(4, 8);
  game.stones = [];
  game.fadingTrails = [];
  game.brushTrail = [];
  beginTurn();
}

function beginTurn() {
  const thrower = nextThrower(game.match);
  if (!thrower) { finishEnd(); return; }
  game.movingStone = null;
  game.sweepPower = 0;
  if (thrower === 'you') {
    game.mode = 'aim';
    game.power = DRAW_POWER;
    game.message = game.match.hammer === 'you'
      && game.match.thrown.you === game.match.stonesPerEnd - 1
      ? 'Last stone — the hammer is yours. Make it count!'
      : 'Your stone: aim, hold to charge, release to throw';
  } else {
    game.mode = 'aiAim';
    game.aiTimer = 1.15;
    game.aiPlan = chooseShot(game.stones, 'rival', game.difficulty);
    game.message = `Rival skip calls: ${game.aiPlan.label}…`;
  }
}

function deliver(team, angle, power, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  const speed = powerToSpeed(power);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  game.stones.push(stone);
  game.match.thrown[team] += 1;
  game.movingStone = stone;
  game.brushTrail = [{ x: stone.x, y: stone.y }];
  game.sweepPower = 0;
  game.mode = 'sliding';
  game.message = team === 'you'
    ? 'Stone away — mash SPACE to sweep it home!'
    : 'Rival stone sliding — watch the line…';
  startRumble();
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  const wasEnd = game.match.end;
  recordEnd(game.match, result);
  stopRumble();
  if (result.team) playCheer(result.points >= 2);
  const title = result.team
    ? `END ${wasEnd}: ${TEAMS[result.team].name} SCORE${result.team === 'you' ? '' : 'S'} ${result.points}`
    : `END ${wasEnd}: BLANK`;
  const subtitle = game.match.finished
    ? 'That settles the match.'
    : `Hammer to ${TEAMS[game.match.hammer].name} next end · You ${game.match.score.you} — ${game.match.score.rival} Rival`;
  game.banner = { title, subtitle, until: performance.now() + 2600 };
  game.mode = 'endBanner';
}

function afterBanner() {
  game.banner = null;
  if (game.match.finished) {
    game.mode = 'matchEnd';
    playWhistle();
    return;
  }
  game.stones = [];
  game.fadingTrails = [];
  game.brushTrail = [];
  beginTurn();
}

// ---- simulation tick -------------------------------------------------------

function tick(dt) {
  if (game.mode === 'charge') {
    game.power += game.chargeDir * dt * 62;
    if (game.power >= 100) { game.power = 100; game.chargeDir = -1; }
    if (game.power <= 4) { game.power = 4; game.chargeDir = 1; }
  }
  if (game.mode === 'aiAim') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0 && game.aiPlan) {
      const plan = game.aiPlan;
      game.aiPlan = null;
      deliver('rival', plan.angle, plan.power, plan.spin);
    }
  }
  if (game.mode === 'sliding' && game.movingStone) {
    // Sweeping only helps your own stone, and only while it still travels.
    const canSweep = game.movingStone.team === 'you';
    game.sweepPower = Math.max(0, game.sweepPower - dt * 46);
    const sweep = canSweep ? game.sweepPower / 100 : 0;
    if (sweep > 0.05) game.sweepPhase += dt * (7 + sweep * 9);
    else game.sweepPhase += dt * 2.2;
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const events = stepStones(game.stones, dt / steps, sweep, game.movingStone);
      for (const e of events) {
        if (e.impact > 24) {
          playClack(e.impact);
          spawnSparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, e.impact);
        }
      }
    }
    const s = game.movingStone;
    if (s.moving) {
      const last = game.brushTrail[game.brushTrail.length - 1];
      if (!last || Math.hypot(s.x - last.x, s.y - last.y) > 7) {
        game.brushTrail.push({ x: s.x, y: s.y });
      }
    }
    if (!anyMoving(game.stones)) {
      stopRumble();
      const before = game.stones.length;
      game.stones = settleStones(game.stones, s);
      if (game.brushTrail.length > 2) {
        game.fadingTrails.push({ points: game.brushTrail, team: s.team, alpha: 0.85 });
      }
      game.brushTrail = [];
      game.movingStone = null;
      if (game.stones.length < before) {
        game.message = 'Stone out of play — removed from the sheet';
      }
      beginTurn();
    }
  }
  if (game.mode === 'endBanner' && game.banner
      && performance.now() > game.banner.until) {
    afterBanner();
  }
  for (const trail of game.fadingTrails) trail.alpha -= dt * 0.05;
  game.fadingTrails = game.fadingTrails.filter((t) => t.alpha > 0.04);
  for (const spark of game.sparks) {
    spark.x += spark.vx * dt; spark.y += spark.vy * dt;
    spark.vy += 260 * dt; spark.life -= dt;
  }
  game.sparks = game.sparks.filter((s) => s.life > 0);
}

function spawnSparks(x, y, impact) {
  const count = Math.min(14, 4 + Math.floor(impact / 22));
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * impact * 0.55;
    game.sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0.32 + Math.random() * 0.25,
    });
  }
}

// ---- rendering -------------------------------------------------------------

function render(time) {
  drawArena(ctx, time);
  drawSheet(ctx);
  for (const trail of game.fadingTrails) {
    drawBrushTrail(ctx, trail.points, trail.team, trail.alpha);
  }
  if (game.brushTrail.length > 1 && game.movingStone) {
    drawBrushTrail(ctx, game.brushTrail, game.movingStone.team,
      0.55 + (game.sweepPower / 100) * 0.45);
  }
  if ((game.mode === 'aim' || game.mode === 'charge')) {
    const preview = simulateThrow(game.stones, 'you', game.aimAngle, game.power, game.spin);
    drawTrajectory(ctx, preview.path, 'you');
    drawStone(ctx, makeStone('you', SHEET.hackX, SHEET.centreY),
      { handleAngle: game.spin * 0.9, label: 'YOU' });
  }
  if (game.mode === 'aiAim' && game.aiPlan) {
    const preview = simulateThrow(game.stones, 'rival',
      game.aiPlan.angle, game.aiPlan.power, game.aiPlan.spin);
    drawTrajectory(ctx, preview.path, 'rival');
    drawStone(ctx, makeStone('rival', SHEET.hackX, SHEET.centreY),
      { handleAngle: game.aiPlan.spin * 0.9, label: 'RIVAL' });
  }
  const shot = shotStone(game.stones);
  const sorted = [...game.stones].sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    drawStone(ctx, stone, { glow: stone === shot && game.mode !== 'title' });
  }
  if (game.movingStone && game.movingStone.moving) {
    const intensity = game.movingStone.team === 'you'
      ? 0.35 + (game.sweepPower / 100) * 0.65 : 0.8;
    drawSweeper(ctx, game.movingStone, -1, game.sweepPhase, intensity);
    drawSweeper(ctx, game.movingStone, 1, game.sweepPhase + Math.PI, intensity);
    if (game.movingStone.team === 'you' && game.sweepPower > 18) {
      ctx.fillStyle = '#0b4f96';
      ctx.font = '900 26px "Avenir Next", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWEEP!', game.movingStone.x, game.movingStone.y - 58);
    }
  }
  for (const spark of game.sparks) {
    ctx.fillStyle = `rgba(255,230,150,${Math.min(1, spark.life * 3)})`;
    ctx.beginPath(); ctx.arc(spark.x, spark.y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  drawTopBar(ctx, game.match, game.message);
  drawSidePanel(ctx, game.match, {
    power: game.power,
    drawPower: DRAW_POWER,
    spin: game.spin,
    sweeping: game.mode === 'sliding' && game.movingStone?.team === 'you',
    sweepPower: game.sweepPower,
  });
  if (game.mode === 'title') drawTitleScreen(ctx, game.difficulty, time);
  if (game.mode === 'endBanner' && game.banner) {
    drawBanner(ctx, game.banner.title, game.banner.subtitle);
  }
  if (game.mode === 'matchEnd') drawMatchEnd(ctx, game.match);
}

function frame(time) {
  const dt = Math.min(0.05, (time - game.lastTime) / 1000 || 0.016);
  game.lastTime = time;
  if (!game.shotMode) tick(dt);
  render(time);
  requestAnimationFrame(frame);
}

// ---- input -----------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

function updateAim(point) {
  game.aimY = Math.max(SHEET.top + 20, Math.min(SHEET.bottom - 20, point.y));
  const targetX = Math.max(point.x, SHEET.hackX + 240);
  game.aimAngle = Math.atan2(game.aimY - SHEET.centreY, targetX - SHEET.hackX);
  game.aimAngle = Math.max(-0.16, Math.min(0.16, game.aimAngle));
}

canvas.addEventListener('pointermove', (event) => {
  if (game.mode === 'aim' || game.mode === 'charge') updateAim(canvasPoint(event));
});

canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  if (game.mode === 'title') {
    const cards = ['club', 'pro', 'champion'];
    for (let i = 0; i < 3; i++) {
      const x = 252 + i * 186;
      if (point.x >= x && point.x <= x + 168 && point.y >= 340 && point.y <= 444) {
        game.difficulty = cards[i];
        return;
      }
    }
    resetMatch();
    return;
  }
  if (game.mode === 'matchEnd') { resetMatch(); return; }
  if (game.mode === 'aim') {
    updateAim(point);
    game.mode = 'charge';
    game.charging = true;
    game.chargeDir = 1;
  } else if (game.mode === 'sliding') {
    mashSweep();
  }
});

window.addEventListener('pointerup', () => {
  if (game.mode === 'charge' && game.charging) {
    game.charging = false;
    deliver('you', game.aimAngle, game.power, game.spin);
  }
});

function mashSweep() {
  if (game.mode !== 'sliding' || game.movingStone?.team !== 'you') return;
  game.sweepPower = Math.min(100, game.sweepPower + 17);
  playSwish();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (game.mode === 'title') {
    if (key === '1') game.difficulty = 'club';
    if (key === '2') game.difficulty = 'pro';
    if (key === '3') game.difficulty = 'champion';
    if (key === 'enter' || key === ' ') { event.preventDefault(); resetMatch(); }
    return;
  }
  if (game.mode === 'matchEnd' && (key === 'enter' || key === ' ')) {
    event.preventDefault(); resetMatch(); return;
  }
  if (key === 'a' || key === 'arrowleft') game.spin = Math.max(-1, game.spin - 0.2);
  if (key === 'd' || key === 'arrowright') game.spin = Math.min(1, game.spin + 0.2);
  if (key === 'w' || key === 'arrowup') {
    game.aimAngle = Math.max(-0.16, game.aimAngle - 0.004);
  }
  if (key === 's' || key === 'arrowdown') {
    game.aimAngle = Math.min(0.16, game.aimAngle + 0.004);
  }
  if (key === ' ') {
    event.preventDefault();
    if (game.mode === 'aim' && !event.repeat) {
      game.mode = 'charge'; game.charging = true; game.chargeDir = 1;
    } else if (game.mode === 'sliding') {
      mashSweep();
    }
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ' && game.mode === 'charge' && game.charging) {
    game.charging = false;
    deliver('you', game.aimAngle, game.power, game.spin);
  }
});

// ---- staged scenes for screenshots (the game's own render code) ------------

function placeStone(team, x, y, spin = 0.6) {
  const stone = makeStone(team, x, y);
  stone.spin = spin;
  game.stones.push(stone);
  return stone;
}

function stageScene(name) {
  game.shotMode = name;
  game.match = makeMatch(4, 8);
  game.stones = [];
  game.fadingTrails = [];
  if (name === 'title') {
    game.mode = 'title';
    game.message = 'Four ends. Eight stones each. Hammer throws last.';
    placeStone('you', 838, 372); placeStone('rival', 884, 408, -0.6);
    placeStone('you', 792, 330); placeStone('rival', 760, 452, -0.6);
    placeStone('you', 690, 378);
    return;
  }
  // A lived-in third end: guards, counters in the house, score on the board.
  game.match.end = 3;
  game.match.score = { you: 5, rival: 4 };
  game.match.endScores = [{ you: 2, rival: 0 }, { you: 0, rival: 2 }];
  game.match.hammer = 'you';
  game.match.thrown = { you: 5, rival: 6 };
  placeStone('you', 838, 366);
  placeStone('rival', 886, 402, -0.6);
  placeStone('you', 796, 424);
  placeStone('rival', 806, 322, -0.6);
  placeStone('you', 902, 330);
  placeStone('rival', 716, 356, -0.6);   // centre guard
  placeStone('you', 648, 452);           // corner guard
  placeStone('rival', 758, 486, -0.6);
  if (name === 'cover') {
    game.mode = 'sliding';
    const stone = placeStone('you', 612, 402, 0.8);
    stone.vx = 205; stone.vy = 26; stone.moving = true;
    game.movingStone = stone;
    game.sweepPower = 92;
    game.sweepPhase = 1.1;
    game.brushTrail = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      game.brushTrail.push({
        x: SHEET.hackX + (612 - SHEET.hackX) * t,
        y: SHEET.centreY + 24 * t * t + Math.sin(t * 5.2) * 3,
      });
    }
    game.message = 'Your stone away — sweepers on it, hammer still to come';
  } else if (name === 'aim') {
    game.mode = 'aim';
    game.aimAngle = 0.018;
    game.power = 52;
    game.spin = 0.8;
    game.message = 'Aim the curl around the guard — hold to charge, release to throw';
  } else if (name === 'end') {
    game.mode = 'endBanner';
    game.match.endScores.push({ you: 2, rival: 0 });
    game.match.score = { you: 7, rival: 4 };
    game.match.end = 4;
    game.match.hammer = 'rival';
    game.banner = {
      title: 'END 3: YOU SCORE 2',
      subtitle: 'Hammer to RIVAL next end · You 7 — 4 Rival',
      until: Number.MAX_SAFE_INTEGER,
    };
    game.message = 'Shot stone counting two — one end to play';
  }
}

// ---- self-test hook (?test=1 writes results into the page) ------------------

function runSelfTest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  // Sweeping carries a stone measurably farther than unswept ice.
  const plain = simulateThrow([], 'you', 0, 62, 0, 0);
  const swept = simulateThrow([], 'you', 0, 62, 0, 1);
  check('sweep extends travel', swept.thrown.x > plain.thrown.x + 40);
  // Curl bends the stone sideways.
  const curled = simulateThrow([], 'you', 0, 62, 1, 0);
  check('spin curls the stone', Math.abs(curled.thrown.y - SHEET.centreY) > 18);
  // Scoring counts only stones beating the opponent's best.
  const stones = [
    makeStone('you', 838, 378), makeStone('you', 862, 378),
    makeStone('rival', 900, 378), makeStone('rival', 700, 378),
  ];
  const result = scoreEnd(stones);
  check('scoreEnd counts two', result.team === 'you' && result.points === 2);
  // AI finds a legal shot against a guarded house.
  const aiStones = [makeStone('you', 838, 378), makeStone('you', 716, 378)];
  const plan = chooseShot(aiStones, 'rival', 'champion', () => 0.5);
  check('ai chooses a shot', plan.power > 5 && plan.power <= 100 && !!plan.label);
  // A full match of AI vs AI finishes with a winner.
  const match = makeMatch(4, 8);
  let live = [];
  let guard = 0;
  while (!match.finished && guard++ < 400) {
    const thrower = nextThrower(match);
    if (!thrower) {
      recordEnd(match, scoreEnd(live));
      live = [];
      continue;
    }
    const shot = chooseShot(live, thrower, 'pro', () => 0.5);
    const sim = simulateThrow(live, thrower, shot.angle, shot.power, shot.spin);
    live = sim.stones;
    match.thrown[thrower] += 1;
  }
  check('ai-vs-ai match completes', match.finished && !!match.winner);
  lines.push(`match score you ${match.score.you} rival ${match.score.rival} ends ${match.endScores.length}`);
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = lines.join('\n');
  document.body.appendChild(pre);
  document.title = lines.some((l) => l.startsWith('FAIL')) ? 'SELFTEST FAIL' : 'SELFTEST PASS';
}

const params = new URLSearchParams(location.search);
if (params.get('shot')) stageScene(params.get('shot'));
if (params.get('test')) runSelfTest();
requestAnimationFrame(frame);
