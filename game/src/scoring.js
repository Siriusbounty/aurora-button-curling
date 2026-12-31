// scoring.js — end scoring, hammer rotation and match state.
// Real curling rules: only the team with the shot stone scores, one point
// for every stone closer to the button than the opponent's best.

import { distanceToButton, inHouse } from './physics.js';

export const TEAMS = {
  you: { id: 'you', name: 'YOU', colour: '#1f8fff', dark: '#0b4f96', light: '#8fd0ff' },
  rival: { id: 'rival', name: 'RIVAL', colour: '#e5383b', dark: '#8f1d22', light: '#ffb3ab' },
};

export function otherTeam(team) {
  return team === 'you' ? 'rival' : 'you';
}

// Stones in the house, nearest the button first.
export function houseOrder(stones) {
  return stones
    .filter((s) => !s.out && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

export function shotStone(stones) {
  return houseOrder(stones)[0] || null;
}

// Score an end: { team, points } — team null for a blank end.
export function scoreEnd(stones) {
  const order = houseOrder(stones);
  if (order.length === 0) return { team: null, points: 0, counting: [] };
  const winner = order[0].team;
  const counting = [];
  for (const stone of order) {
    if (stone.team !== winner) break;
    counting.push(stone);
  }
  return { team: winner, points: counting.length, counting };
}

// The team that did not score takes the hammer; a blank end keeps it.
export function nextHammer(currentHammer, endResult) {
  if (!endResult.team) return currentHammer;
  return otherTeam(endResult.team);
}

export function makeMatch(endsTotal = 4, stonesPerEnd = 8) {
  return {
    endsTotal,
    stonesPerEnd,
    end: 1,
    hammer: 'you',
    score: { you: 0, rival: 0 },
    endScores: [],       // [{ you, rival }] per finished end
    thrown: { you: 0, rival: 0 },
    finished: false,
    winner: null,
  };
}

// Whose stone is next: the team without hammer throws first, then they
// alternate, so the hammer team always delivers the last stone.
export function nextThrower(match) {
  const first = otherTeam(match.hammer);
  const totalThrown = match.thrown.you + match.thrown.rival;
  if (totalThrown >= match.stonesPerEnd * 2) return null;
  return totalThrown % 2 === 0 ? first : match.hammer;
}

export function recordEnd(match, endResult) {
  const row = { you: 0, rival: 0 };
  if (endResult.team) {
    row[endResult.team] = endResult.points;
    match.score[endResult.team] += endResult.points;
  }
  match.endScores.push(row);
  match.hammer = nextHammer(match.hammer, endResult);
  match.thrown = { you: 0, rival: 0 };
  if (match.end >= match.endsTotal && match.score.you !== match.score.rival) {
    match.finished = true;
    match.winner = match.score.you > match.score.rival ? 'you' : 'rival';
  } else {
    match.end += 1; // a tie after the last end plays an extra end
  }
  return match;
}

export function stonesLeft(match, team) {
  return match.stonesPerEnd - match.thrown[team];
}
