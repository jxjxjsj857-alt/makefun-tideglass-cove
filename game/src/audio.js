// Every sound is synthesized with WebAudio — no files, no network. A soft
// wave bed runs under everything; the bite alarm is the one sound that
// must cut through, so it is deliberately rude.

let ctx = null;
let master = null;
let muted = false;
let waveGain = null;
let rainGain = null;

function ensure() {
  if (ctx) return true;
  if (typeof window === 'undefined') return false;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
  return true;
}

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startAmbience() {
  // Waves: looping noise through a lowpass whose gain breathes.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waveGain = ctx.createGain();
  waveGain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(waveGain.gain);
  src.connect(filter).connect(waveGain).connect(master);
  src.start();
  lfo.start();
  // Rain: brighter noise, gain set by the weather each frame.
  const rain = ctx.createBufferSource();
  rain.buffer = noiseBuffer(3);
  rain.loop = true;
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = 'bandpass';
  rainFilter.frequency.value = 2400;
  rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  rain.connect(rainFilter).connect(rainGain).connect(master);
  rain.start();
}

function tone(freq, dur, { type = 'sine', vol = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { freq = 900, vol = 0.2, type = 'bandpass', slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(60, slideTo), t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sfx = {
  unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
  setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.55;
  },
  setRain(on) {
    if (rainGain) rainGain.gain.setTargetAtTime(on ? 0.045 : 0, ctx.currentTime, 0.6);
  },
  cast() { noiseBurst(0.35, { freq: 1600, slideTo: 500, vol: 0.14 }); },
  splash(big = false) {
    noiseBurst(big ? 0.5 : 0.3, { freq: 1100, slideTo: 300, vol: big ? 0.3 : 0.18, type: 'lowpass' });
    tone(big ? 220 : 330, 0.18, { slideTo: 90, vol: 0.12 });
  },
  nibble() { tone(880, 0.09, { vol: 0.1 }); tone(1174, 0.09, { vol: 0.08, delay: 0.09 }); },
  bite() {
    tone(1568, 0.14, { type: 'square', vol: 0.12 });
    tone(1568, 0.14, { type: 'square', vol: 0.12, delay: 0.17 });
    tone(2093, 0.22, { type: 'square', vol: 0.12, delay: 0.34 });
  },
  hook() { noiseBurst(0.15, { freq: 2600, vol: 0.16 }); tone(520, 0.16, { slideTo: 780, vol: 0.14 }); },
  reelClick() { noiseBurst(0.03, { freq: 3200, vol: 0.05 }); },
  strain() { tone(140, 0.2, { type: 'sawtooth', slideTo: 110, vol: 0.05 }); },
  snap() {
    noiseBurst(0.12, { freq: 3400, vol: 0.3 });
    tone(900, 0.3, { slideTo: 140, vol: 0.16 });
  },
  escape() { tone(620, 0.35, { slideTo: 240, vol: 0.14 }); },
  catchJingle(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.2, delay: i * 0.11 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.2, delay: 0.46 + i * 0.13 }));
  },
  coin() { tone(1319, 0.1, { type: 'square', vol: 0.07 }); tone(1760, 0.22, { type: 'square', vol: 0.07, delay: 0.08 }); },
  buy() { sfx.coin(); tone(784, 0.25, { type: 'triangle', vol: 0.16, delay: 0.16 }); },
  denied() { tone(220, 0.2, { type: 'square', vol: 0.08 }); tone(185, 0.3, { type: 'square', vol: 0.08, delay: 0.14 }); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.18, delay: i * 0.1 })); },
  ui() { tone(740, 0.07, { vol: 0.08 }); },
};
