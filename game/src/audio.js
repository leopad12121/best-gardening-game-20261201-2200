// Synthesised WebAudio SFX only — no audio files, no network.
// Every sound is a short oscillator/envelope phrase built at call time.
let ctx = null;
let muted = false;
let master = null;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.22; }
export function isMuted() { return muted; }
export function resumeAudio() { const c = ensureCtx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const c = ensureCtx();
  if (!c || muted || !master) return;
  try {
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  } catch { /* audio is decoration; never break the game */ }
}

function noiseBurst(dur, vol, when = 0, lowpass = 1200) {
  const c = ensureCtx();
  if (!c || muted || !master) return;
  try {
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  } catch { /* ignore */ }
}

export const sfx = {
  plant()   { tone(420, 0.09, 'sine', 0.5, 0, 620); tone(210, 0.08, 'triangle', 0.3, 0.02); },
  water()   { noiseBurst(0.28, 0.5, 0, 900); tone(300, 0.22, 'sine', 0.18, 0, 180); },
  refill()  { tone(240, 0.12, 'sine', 0.4, 0, 480); tone(360, 0.12, 'sine', 0.35, 0.1, 720); },
  harvest(combo = 1) {
    const base = 520 + Math.min(combo, 8) * 45;
    tone(base, 0.12, 'triangle', 0.5);
    tone(base * 1.5, 0.16, 'triangle', 0.45, 0.07);
    tone(base * 2, 0.2, 'sine', 0.3, 0.14);
  },
  coin()    { tone(980, 0.07, 'square', 0.16); tone(1320, 0.1, 'square', 0.14, 0.06); },
  weedPop() { tone(180, 0.1, 'sawtooth', 0.35, 0, 60); noiseBurst(0.08, 0.3, 0, 700); },
  aphid()   { tone(1400, 0.16, 'sawtooth', 0.12, 0, 900); },
  shoo()    { tone(700, 0.08, 'sine', 0.3, 0, 1100); },
  click()   { tone(660, 0.05, 'square', 0.18); },
  error()   { tone(160, 0.14, 'square', 0.25, 0, 110); },
  wilt()    { tone(320, 0.3, 'triangle', 0.35, 0, 140); },
  dayEnd()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.4, i * 0.09)); },
  dawn()    { tone(392, 0.18, 'sine', 0.35); tone(523, 0.22, 'sine', 0.35, 0.1); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.45, i * 0.11)); },
  gameOver(){ [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'triangle', 0.35, i * 0.14)); },
};
