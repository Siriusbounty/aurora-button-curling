// audio.js — synthesized rink sounds with WebAudio: granite clacks, the
// rumble of a sliding stone, brush swishes and a soft crowd swell.
// No audio files, nothing loads over the network.

let ctx = null;
let muted = false;
let rumbleGain = null;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function playClack(impact) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const strength = Math.min(1, impact / 260);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(720, t + 0.09);
  gain.gain.setValueAtTime(0.02 + strength * 0.16, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.16);
}

export function startRumble() {
  if (muted || !ensureContext() || rumbleGain) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(2);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.0;
  source.connect(filter).connect(rumbleGain).connect(ctx.destination);
  source.start();
  rumbleGain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.25);
  rumbleGain._source = source;
}

export function stopRumble() {
  if (!ctx || !rumbleGain) return;
  const gain = rumbleGain;
  rumbleGain = null;
  gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
  setTimeout(() => { try { gain._source.stop(); } catch (e) { /* already stopped */ } }, 400);
}

export function playSwish() {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.18);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2400, t);
  filter.frequency.linearRampToValueAtTime(1500, t + 0.16);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

export function playCheer(big) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(1.6);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(big ? 0.11 : 0.05, t + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

export function playWhistle() {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 2350;
  gain.gain.setValueAtTime(0.035, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.24);
}
