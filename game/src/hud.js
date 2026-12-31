// hud.js — scoreboard, end/hammer banner, power and sweep meters, and the
// title / end-summary / match-result overlays. Big type throughout so the
// state of the match reads clearly even in a shrunken screenshot.

import { VIEW, roundRect, hexA } from './ice-art.js';
import { TEAMS, stonesLeft } from './scoring.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

export function drawTopBar(ctx, match, message) {
  ctx.fillStyle = 'rgba(6,22,42,0.88)';
  roundRect(ctx, 40, 14, 944, 84, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,255,0.4)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 40, 14, 944, 84, 16); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd640';
  ctx.font = `900 34px ${FONT}`;
  const endLabel = match.end > match.endsTotal
    ? 'EXTRA END' : `END ${match.end} OF ${match.endsTotal}`;
  ctx.fillText(endLabel, 62, 54);

  drawTeamChip(ctx, 330, 26, 'you', match.score.you, match.hammer === 'you');
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('—', 512, 56);
  drawTeamChip(ctx, 540, 26, 'rival', match.score.rival, match.hammer === 'rival');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe9ff';
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(message || '', 62, 86);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(`HAMMER: ${TEAMS[match.hammer].name}`, 962, 40);
}

function drawTeamChip(ctx, x, y, teamId, score, hasHammer) {
  const team = TEAMS[teamId];
  ctx.fillStyle = hexA(team.colour, 0.22);
  roundRect(ctx, x, y, 158, 40, 10); ctx.fill();
  ctx.strokeStyle = hasHammer ? '#ffd640' : team.colour;
  ctx.lineWidth = hasHammer ? 3.5 : 2;
  roundRect(ctx, x, y, 158, 40, 10); ctx.stroke();
  ctx.fillStyle = team.colour;
  ctx.beginPath(); ctx.arc(x + 22, y + 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 23px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(team.name, x + 42, y + 29);
  ctx.textAlign = 'right';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(String(score), x + 146, y + 31);
  // The hammer team wears a gold border; the top bar names it in words.
}

export function drawHammerIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.5); ctx.scale(scale, scale);
  ctx.fillStyle = '#b5793a';
  roundRect(ctx, -2.5, -2, 5, 17, 2); ctx.fill();
  ctx.fillStyle = '#d7e6f5';
  roundRect(ctx, -11, -11, 22, 10, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,90,0.5)';
  ctx.lineWidth = 1;
  roundRect(ctx, -11, -11, 22, 10, 3); ctx.stroke();
  ctx.restore();
}

export function drawSidePanel(ctx, match, ui) {
  const x = VIEW.panelX + 8, w = VIEW.w - x - 18;
  ctx.fillStyle = 'rgba(6,22,42,0.88)';
  roundRect(ctx, x, 14, w, 644, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,255,0.4)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, 14, w, 644, 16); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 25px ${FONT}`;
  ctx.fillText('AURORA', x + w / 2, 50);
  ctx.fillStyle = '#ffd640';
  ctx.fillText('BUTTON', x + w / 2, 79);
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('CHAMPIONSHIP CURLING', x + w / 2, 99);

  drawScoreTable(ctx, x + 14, 116, w - 28, match);
  drawStonesLeft(ctx, x + 16, 330, match);
  drawPowerMeter(ctx, x + 16, 408, w - 32, ui);
  drawSpinDial(ctx, x + w / 2, 540, ui);
  drawControls(ctx, x + 16, 596, w - 32);
}

function drawScoreTable(ctx, x, y, w, match) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText('SCOREBOARD', x + w / 2, y);
  const rows = Math.max(match.endsTotal, match.endScores.length);
  const colW = w / (rows + 2);
  const top = y + 12;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('END', x + colW / 2, top + 16);
  for (let e = 1; e <= rows; e++) {
    ctx.fillStyle = e === match.end && !match.finished ? '#ffd640' : '#cfe9ff';
    ctx.fillText(String(e), x + colW * (e + 0.5), top + 16);
  }
  ctx.fillText('TOT', x + colW * (rows + 1.5), top + 16);
  const teamRows = [['you', top + 24], ['rival', top + 62]];
  for (const [teamId, ry] of teamRows) {
    const team = TEAMS[teamId];
    ctx.fillStyle = hexA(team.colour, 0.20);
    roundRect(ctx, x, ry, w, 34, 8); ctx.fill();
    ctx.fillStyle = team.colour;
    ctx.beginPath(); ctx.arc(x + colW / 2, ry + 17, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 19px ${FONT}`;
    for (let e = 0; e < rows; e++) {
      const cell = match.endScores[e];
      ctx.fillText(cell ? String(cell[teamId]) : '·', x + colW * (e + 1.5), ry + 24);
    }
    ctx.font = `900 23px ${FONT}`;
    ctx.fillText(String(match.score[teamId]), x + colW * (rows + 1.5), ry + 25);
    if (match.hammer === teamId) {
      ctx.strokeStyle = '#ffd640';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x + colW / 2, ry + 17, 13.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawStonesLeft(ctx, x, y, match) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText('STONES LEFT THIS END', x, y);
  for (const [i, teamId] of ['you', 'rival'].entries()) {
    const ry = y + 14 + i * 26;
    ctx.fillStyle = TEAMS[teamId].colour;
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText(TEAMS[teamId].name, x, ry + 5);
    for (let s = 0; s < match.stonesPerEnd; s++) {
      const cx = x + 62 + s * 16.5;
      if (s < stonesLeft(match, teamId)) {
        ctx.fillStyle = TEAMS[teamId].colour;
        ctx.beginPath(); ctx.arc(cx, ry, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(cx - 2, ry - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(160,200,240,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, ry, 7.5, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
}

function drawPowerMeter(ctx, x, y, w, ui) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText(ui.sweeping ? 'SWEEP! MASH SPACE' : 'DELIVERY POWER', x, y);
  const value = ui.sweeping ? ui.sweepPower : ui.power;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y + 10, w, 24, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#39d98a');
  grad.addColorStop(0.55, '#ffd640');
  grad.addColorStop(1, '#e5383b');
  ctx.fillStyle = grad;
  if (value > 1) { roundRect(ctx, x, y + 10, (w * value) / 100, 24, 8); ctx.fill(); }
  // Draw-weight marker: the power that stops on the button.
  const markerX = x + (w * ui.drawPower) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX - 6, y + 40); ctx.lineTo(markerX + 6, y + 40);
  ctx.lineTo(markerX, y + 32); ctx.closePath(); ctx.fill();
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('DRAW', markerX, y + 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 19px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(value)}%`, x + w, y + 1);
}

function drawSpinDial(ctx, cx, cy, ui) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 14px ${FONT}`;
  ctx.fillText('HANDLE / CURL', cx, cy - 34);
  ctx.strokeStyle = 'rgba(160,200,240,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  const angle = ui.spin * 1.15 - Math.PI / 2;
  ctx.strokeStyle = '#ffd640';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(angle) * 15, cy - Math.sin(angle) * 15);
  ctx.lineTo(cx + Math.cos(angle) * 15, cy + Math.sin(angle) * 15);
  ctx.stroke();
  ctx.fillStyle = '#cfe9ff';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(ui.spin < -0.15 ? '◀ IN-TURN' : ui.spin > 0.15 ? 'OUT-TURN ▶' : 'STRAIGHT', cx, cy + 44);
}

function drawControls(ctx, x, y, w) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(207,233,255,0.85)';
  ctx.font = `600 12.5px ${FONT}`;
  const lines = [
    'Mouse aim · hold, release: throw',
    'A / D handle · W / S fine aim',
    'Mash SPACE to sweep · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * 19));
}

export function drawBanner(ctx, title, subtitle, colour = '#ffd640') {
  ctx.fillStyle = 'rgba(5,18,36,0.78)';
  roundRect(ctx, 262, 252, 500, 150, 20); ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  roundRect(ctx, 262, 252, 500, 150, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText(title, 512, 318);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 22px ${FONT}`;
  wrapText(ctx, subtitle, 512, 356, 460, 27);
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word; yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawTitleScreen(ctx, difficulty, time) {
  ctx.fillStyle = 'rgba(5,18,36,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fd0ff';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText('★  UNDER THE NORTHERN LIGHTS  ★', 512, 128);
  const titleGrad = ctx.createLinearGradient(180, 0, 850, 0);
  titleGrad.addColorStop(0, '#7dfcd4');
  titleGrad.addColorStop(0.5, '#ffffff');
  titleGrad.addColorStop(1, '#ffd640');
  ctx.fillStyle = titleGrad;
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText('AURORA BUTTON', 512, 216);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('CHAMPIONSHIP CURLING — 4 ENDS vs THE RIVAL SKIP', 512, 262);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('Aim with the mouse, hold and release to throw, mash SPACE to sweep the stone home.', 512, 302);

  const cards = [
    ['club', 'CLUB', 'friendly skip'],
    ['pro', 'PRO', 'tour-level skip'],
    ['champion', 'CHAMPION', 'reads the ice'],
  ];
  cards.forEach(([id, label, blurb], i) => {
    const x = 252 + i * 186, y = 340, w = 168, h = 104;
    const selected = difficulty === id;
    ctx.fillStyle = selected ? 'rgba(255,214,64,0.92)' : 'rgba(10,36,66,0.9)';
    roundRect(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : 'rgba(120,200,255,0.55)';
    ctx.lineWidth = selected ? 3.5 : 2;
    roundRect(ctx, x, y, w, h, 16); ctx.stroke();
    ctx.fillStyle = selected ? '#123a66' : '#ffffff';
    ctx.font = `900 27px ${FONT}`;
    ctx.fillText(label, x + w / 2, y + 44);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(blurb, x + w / 2, y + 72);
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(`KEY ${i + 1}`, x + w / 2, y + 93);
  });

  const pulse = 0.75 + Math.sin(time * 0.005) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd640';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 512, 512);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#cfe9ff';
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText('A / D set the handle · the hammer throws last · only the shot stone scores', 512, 552);
}

export function drawMatchEnd(ctx, match) {
  const won = match.winner === 'you';
  ctx.fillStyle = 'rgba(5,18,36,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd640' : '#ff8f8a';
  ctx.font = `900 76px ${FONT}`;
  ctx.fillText(won ? '🏆 YOU WIN THE BUTTON' : 'RIVAL TAKES THE BUTTON', 512, 238);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText(`YOU ${match.score.you} — ${match.score.rival} RIVAL`, 512, 322);
  ctx.font = `700 23px ${FONT}`;
  ctx.fillStyle = '#cfe9ff';
  const ends = match.endScores.map((r, i) => `E${i + 1}: ${r.you}–${r.rival}`).join('   ');
  ctx.fillText(ends, 512, 372);
  ctx.fillStyle = '#ffd640';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('PRESS ENTER FOR A REMATCH', 512, 452);
}
