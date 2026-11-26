// Ambient sounds generated with the Web Audio API — no audio files needed.
let ctx: AudioContext | null = null;
let nodes: { src: AudioBufferSourceNode; gain: GainNode; lfo?: OscillatorNode } | null = null;

export type Ambient = 'off' | 'rain' | 'river' | 'breeze';

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext, kind: 'brown' | 'pink') {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    } else {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      data[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
    }
  }
  return buf;
}

export function playAmbient(kind: Ambient, volume = 0.5) {
  stopAmbient();
  if (kind === 'off') return;
  const c = getCtx();
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, kind === 'rain' ? 'pink' : 'brown');
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = kind === 'rain' ? 'highpass' : 'lowpass';
  filter.frequency.value = kind === 'rain' ? 900 : kind === 'river' ? 700 : 380;
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(volume * 0.6, c.currentTime + 1.5);
  src.connect(filter).connect(gain).connect(c.destination);
  let lfo: OscillatorNode | undefined;
  if (kind !== 'rain') {
    // Slow swell, like water or wind.
    lfo = c.createOscillator();
    lfo.frequency.value = kind === 'breeze' ? 0.08 : 0.18;
    const lg = c.createGain();
    lg.gain.value = kind === 'breeze' ? 220 : 120;
    lfo.connect(lg).connect(filter.frequency);
    lfo.start();
  }
  src.start();
  nodes = { src, gain, lfo };
}

export function setAmbientVolume(v: number) {
  if (nodes && ctx) nodes.gain.gain.linearRampToValueAtTime(v * 0.6, ctx.currentTime + 0.2);
}

export function stopAmbient() {
  if (!nodes || !ctx) return;
  const n = nodes;
  nodes = null;
  n.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
  setTimeout(() => {
    try { n.src.stop(); n.lfo?.stop(); } catch { /* already stopped */ }
  }, 700);
}

/** Soft three-note chime for session completion. */
export function chime() {
  try {
    const c = getCtx();
    [659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = c.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 1.5);
    });
  } catch { /* audio not available */ }
}
