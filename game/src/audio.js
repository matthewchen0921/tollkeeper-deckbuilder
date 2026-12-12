// All sound is synthesised with WebAudio: card snaps, hits, block clangs and
// the great bell itself (a stack of inharmonic partials with a long decay).
// Nothing loads, nothing is sampled. Muted state persists in localStorage.

let ctx = null;
let master = null;
let muted = false;
try { muted = localStorage.getItem('tollkeeper-muted') === '1'; } catch { /* offline file */ }

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('tollkeeper-muted', muted ? '1' : '0'); } catch { /* ignore */ }
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.2, gain = 0.2, slide = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ dur = 0.15, gain = 0.15, freq = 1200, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

// The bell: partials of a struck bronze bell, fundamental first.
export function bell(pitch = 196, gain = 0.32) {
  const partials = [[1, 1], [2.02, 0.55], [2.74, 0.38], [3.76, 0.22], [5.4, 0.1]];
  for (const [ratio, amp] of partials) {
    tone(pitch * ratio, { dur: 2.6 / ratio ** 0.5, gain: gain * amp });
  }
  noise({ dur: 0.05, gain: 0.1, freq: 3200 });
}

export const sfx = {
  click() { tone(660, { type: 'triangle', dur: 0.06, gain: 0.08 }); },
  card() { noise({ dur: 0.09, gain: 0.12, freq: 2400 }); tone(880, { type: 'triangle', dur: 0.07, gain: 0.05 }); },
  draw() { noise({ dur: 0.07, gain: 0.06, freq: 1800 }); },
  hit(big = false) {
    noise({ dur: big ? 0.22 : 0.13, gain: big ? 0.3 : 0.2, freq: big ? 500 : 800, type: 'lowpass' });
    tone(big ? 90 : 130, { type: 'sine', dur: 0.18, gain: 0.22, slide: 45 });
  },
  block() { tone(1240, { type: 'square', dur: 0.09, gain: 0.05 }); noise({ dur: 0.08, gain: 0.08, freq: 3600 }); },
  hurt() { tone(220, { type: 'sawtooth', dur: 0.2, gain: 0.12, slide: 110 }); },
  poison() { noise({ dur: 0.25, gain: 0.08, freq: 900, q: 3 }); tone(340, { dur: 0.25, gain: 0.05, slide: 180 }); },
  buff() { tone(523, { type: 'triangle', dur: 0.16, gain: 0.1 }); tone(784, { type: 'triangle', dur: 0.22, gain: 0.1, delay: 0.09 }); },
  debuff() { tone(392, { type: 'triangle', dur: 0.2, gain: 0.1, slide: 262 }); },
  gold() { tone(1568, { dur: 0.12, gain: 0.08 }); tone(2093, { dur: 0.18, gain: 0.08, delay: 0.07 }); },
  potion() { noise({ dur: 0.3, gain: 0.1, freq: 700, q: 2 }); tone(587, { dur: 0.2, gain: 0.07, slide: 880 }); },
  toll() { bell(174, 0.3); },
  pip() { tone(1046, { dur: 0.35, gain: 0.07 }); },
  death() { noise({ dur: 0.4, gain: 0.2, freq: 400, type: 'lowpass' }); tone(160, { dur: 0.5, gain: 0.14, slide: 50 }); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.12, delay: i * 0.14 })); bell(261, 0.2); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.6, gain: 0.12, delay: i * 0.2 })); },
  error() { tone(185, { type: 'square', dur: 0.1, gain: 0.06 }); },
  shuffle() { noise({ dur: 0.28, gain: 0.09, freq: 1500 }); noise({ dur: 0.2, gain: 0.07, freq: 2100, delay: 0.12 }); },
  upgrade() { tone(659, { type: 'triangle', dur: 0.18, gain: 0.1 }); tone(988, { type: 'triangle', dur: 0.3, gain: 0.1, delay: 0.1 }); },
};
