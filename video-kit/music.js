const fs = require('fs');

const SR = 44100;
const DUR = 90;
const N = SR * DUR;
const L = new Float32Array(N);
const R = new Float32Array(N);

const BPM = 72;
const beat = 60 / BPM;
const bar = beat * 4;
const bars = Math.ceil(DUR / bar);

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// Am7 Fmaj7 Cmaj7 G6 —— 深夜暖光：小调起，大调收
const PROG = [
  { root: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 72, 67, 72, 76, 81] },
  { root: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 69, 64, 69, 72, 77] },
  { root: 36, pad: [48, 52, 55, 59], arp: [60, 64, 67, 64, 59, 64, 67, 72] },
  { root: 43, pad: [55, 59, 62, 64], arp: [67, 71, 74, 71, 64, 71, 74, 79] }
];

function env(t, a, d, s, r, len) {
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < len - r) return s;
  const k = (t - (len - r)) / r;
  return s * (1 - k) * (1 - k);
}

function voice(start, midi, len, gain, pan) {
  const f = hz(midi);
  const f2 = f * 1.0018;
  const i0 = Math.round(start * SR);
  const n = Math.round(len * SR);
  const gl = gain * (1 - pan) * 0.72;
  const gr = gain * (1 + pan) * 0.72;
  for (let i = 0; i < n; i++) {
    const idx = i0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const e = env(t, 0.012, 0.55, 0.22, Math.min(1.1, len * 0.45), len);
    if (e <= 0) continue;
    const w = 2 * Math.PI * t;
    let s = Math.sin(w * f) * 0.62
      + Math.sin(w * f * 2) * 0.22
      + Math.sin(w * f * 3) * 0.075
      + Math.sin(w * f * 4) * 0.03
      + Math.sin(w * f2) * 0.18;
    s *= e;
    L[idx] += s * gl;
    R[idx] += s * gr;
  }
}

for (let b = 0; b < bars; b++) {
  const t0 = b * bar;
  if (t0 > DUR) break;
  const ch = PROG[b % PROG.length];
  voice(t0, ch.root, bar * 1.15, 0.36, 0);
  voice(t0, ch.root + 7, bar * 0.9, 0.13, 0.1);
  ch.pad.forEach((m, i) => {
    voice(t0 + 0.02 * i, m, bar * 1.02, 0.085, (i % 2 ? 0.28 : -0.28));
  });
  ch.arp.forEach((m, i) => {
    const st = t0 + i * beat * 0.5;
    const vel = 0.19 + (i === 0 ? 0.06 : 0) + (i === 4 ? 0.04 : 0);
    voice(st, m, beat * (i === 7 ? 2.4 : 1.5), vel, i % 2 ? 0.22 : -0.12);
  });
}

// 简易混响：多抽头延迟
const taps = [[0.079, 0.28], [0.149, 0.2], [0.233, 0.15], [0.317, 0.1]];
const rl = new Float32Array(N), rr = new Float32Array(N);
for (const [d, g] of taps) {
  const off = Math.round(d * SR);
  for (let i = off; i < N; i++) {
    rl[i] += L[i - off] * g;
    rr[i] += R[i - off] * g * 0.94;
  }
}
for (let i = 0; i < N; i++) { L[i] += rl[i] * 0.55; R[i] += rr[i] * 0.55; }

// 一阶低通（柔化高频）
function lp(buf, cut) {
  const a = Math.exp(-2 * Math.PI * cut / SR);
  let y = 0;
  for (let i = 0; i < N; i++) { y = (1 - a) * buf[i] + a * y; buf[i] = y; }
}
lp(L, 3200); lp(R, 3200);

// 归一化 + 首尾淡化
let peak = 1e-9;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.82 / peak;
const fi = SR * 1.2, fo = SR * 3.0;
for (let i = 0; i < N; i++) {
  let m = g;
  if (i < fi) m *= i / fi;
  if (i > N - fo) m *= Math.max(0, (N - i) / fo);
  L[i] *= m; R[i] *= m;
}

const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
let p = 44;
for (let i = 0; i < N; i++) {
  const a = Math.max(-1, Math.min(1, L[i]));
  const b2 = Math.max(-1, Math.min(1, R[i]));
  buf.writeInt16LE(Math.round(a * 32767), p); p += 2;
  buf.writeInt16LE(Math.round(b2 * 32767), p); p += 2;
}
fs.writeFileSync(__dirname + '/piano.wav', buf);
console.log('piano.wav', (buf.length / 1048576).toFixed(1) + 'MB', DUR + 's', 'bars=' + bars);
