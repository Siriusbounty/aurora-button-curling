// ai-skip.js — the rival skip. It searches real throws through the physics
// simulator (draws, guards and takeouts), grades the resulting house, and
// delivers the best one with an error that shrinks as difficulty rises.

import { SHEET, simulateThrow, drawPowerFor, distanceToButton, inHouse } from './physics.js';
import { scoreEnd, shotStone } from './scoring.js';

export const DIFFICULTIES = {
  club: { label: 'CLUB', angleError: 0.011, powerError: 3.4, blurb: 'A friendly club skip' },
  pro: { label: 'PRO', angleError: 0.006, powerError: 1.9, blurb: 'A tour-level skip' },
  champion: { label: 'CHAMPION', angleError: 0.003, powerError: 1.0, blurb: 'Reads the ice like a book' },
};

// Grade a finished position from the AI team's point of view.
export function gradePosition(stones, team) {
  const result = scoreEnd(stones);
  let grade = 0;
  if (result.team === team) grade += 120 + result.points * 55;
  else if (result.team) grade -= 120 + result.points * 55;
  for (const s of stones) {
    if (s.out) continue;
    const d = distanceToButton(s);
    if (inHouse(s)) grade += (s.team === team ? 1 : -1) * Math.max(0, 60 - d * 0.32);
    else if (s.x > SHEET.hogX && s.x < SHEET.houseX - 120 && Math.abs(s.y - SHEET.centreY) < 90) {
      grade += s.team === team ? 9 : -9; // a guard in front of the house
    }
  }
  return grade;
}

function angleTo(x, y) {
  return Math.atan2(y - SHEET.centreY, x - SHEET.hackX);
}

// Candidate shots: draws to spots in the house, guards, and takeouts on
// every opponent stone that matters, each with both turns of the handle.
export function candidateShots(stones, team) {
  const shots = [];
  const drawSpots = [
    [SHEET.houseX, SHEET.centreY, 'Draw to the button'],
    [SHEET.houseX - 46, SHEET.centreY - 40, 'Draw top of the house'],
    [SHEET.houseX - 46, SHEET.centreY + 40, 'Draw top of the house'],
    [SHEET.houseX + 40, SHEET.centreY - 34, 'Draw behind cover'],
    [SHEET.houseX + 40, SHEET.centreY + 34, 'Draw behind cover'],
    [SHEET.houseX - 108, SHEET.centreY, 'Centre guard'],
    [SHEET.houseX - 196, SHEET.centreY - 26, 'Corner guard'],
    [SHEET.houseX - 196, SHEET.centreY + 26, 'Corner guard'],
  ];
  for (const [x, y, label] of drawSpots) {
    const dist = Math.hypot(x - SHEET.hackX, y - SHEET.centreY);
    for (const spin of [-0.8, 0.8]) {
      shots.push({ label, angle: angleTo(x, y) - spin * 0.028, power: drawPowerFor(dist), spin });
    }
  }
  const shot = shotStone(stones);
  for (const s of stones) {
    if (s.out || s.team === team || s.x < SHEET.hogX) continue;
    const dist = Math.hypot(s.x - SHEET.hackX, s.y - SHEET.centreY);
    const weight = s === shot ? 1.34 : 1.22;
    for (const spin of [-0.55, 0.55]) {
      shots.push({
        label: s === shot ? 'Takeout on the shot stone' : 'Clear the guard',
        angle: angleTo(s.x, s.y) - spin * 0.02,
        power: Math.min(100, drawPowerFor(dist) * weight),
        spin,
      });
    }
  }
  return shots;
}

// Pick the best simulated shot, then blur it by the difficulty's error.
// `rng` is injectable so tests can run the skip deterministically.
export function chooseShot(stones, team, difficulty = 'pro', rng = Math.random) {
  const level = DIFFICULTIES[difficulty] || DIFFICULTIES.pro;
  let best = null;
  for (const shot of candidateShots(stones, team)) {
    const sim = simulateThrow(stones, team, shot.angle, shot.power, shot.spin);
    const grade = gradePosition(sim.stones, team)
      + (sim.thrown.out ? -70 : 0);
    if (!best || grade > best.grade) best = { ...shot, grade };
  }
  const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
  return {
    label: best.label,
    angle: best.angle + gauss() * level.angleError,
    power: Math.max(5, Math.min(100, best.power + gauss() * level.powerError)),
    spin: best.spin,
    grade: best.grade,
  };
}
