// CPU mirror of the shader's palette() (engine/glsl.js), for the Iris library:
// swatches for the picked Iris gradient and "Save to Iris" of whatever palette is active.
import { PALETTES } from './palettes.js';
import { hex3 } from './uniforms.js';

export const IRIS_PAL = 10;   // palette index the shader reads from the u_iris texture

// same a, b, c, d as palette() in glsl.js, in the same order (0-8)
const COS = [
  [[.5,.5,.5],[.5,.5,.5],[1,1,1],[0,.33,.67]],
  [[.5,.5,.5],[.5,.5,.5],[2,1,0],[.5,.2,.25]],
  [[0,.1,.3],[.5,.5,.5],[1,1,1],[0,.1,.3]],
  [[.1,.5,.3],[.2,.4,.2],[2,1,1],[0,.25,.25]],
  [[.15,.1,.05],[.6,.5,.3],[1,.7,.4],[0,.15,.2]],
  [[.5,.5,.5],[.5,.5,.5],[1,1,1],[.3,.2,.2]],
  [[.3,.05,0],[.6,.4,.2],[1,.8,.5],[.05,.1,.15]],
  [[0,.2,.4],[.5,.4,.3],[.8,1,1.2],[.1,.2,0]],
  [[.4,.1,.3],[.4,.4,.2],[1.5,1,.5],[.3,0,.1]],
];

export function irisBytes(b64) {
  try { const s = atob(b64 || ''); if (s.length === 768) return Uint8Array.from(s, ch => ch.charCodeAt(0)); } catch (_) {}
  return null;
}

export function irisCss(b64) {
  const b = irisBytes(b64);
  if (!b) return '#222';
  const stops = [];
  for (let k = 0; k <= 16; k++) { const i = Math.round(k / 16 * 255); stops.push(`rgb(${b[i*3]},${b[i*3+1]},${b[i*3+2]}) ${(k / 16 * 100).toFixed(1)}%`); }
  return `linear-gradient(90deg,${stops.join(',')})`;
}

export function paletteName(S) {
  if (S.pal === IRIS_PAL) return S.irisName || 'Iris';
  return (PALETTES[S.pal] || PALETTES[9]).n;
}

// 256 sRGB colours for the active palette over one period (t in [0,1)).
// Custom saves its four colours as a plain c0 -> c3 ramp, not the shader's ping-pong.
export function paletteColours(S) {
  const out = [];
  if (S.pal === IRIS_PAL) {
    const b = irisBytes(S.iris);
    if (b) { for (let i = 0; i < 256; i++) out.push([b[i*3], b[i*3+1], b[i*3+2]]); return out; }
  }
  const P = COS[S.pal];
  if (!P) {
    const k = [S.c0, S.c1, S.c2, S.c3].map(h => hex3(h).map(v => v * 255));
    for (let i = 0; i < 256; i++) {
      const x = i / 255 * 3, j = Math.min(2, Math.floor(x)), f = x - j;
      out.push(k[j].map((v, c) => Math.round(v + (k[j + 1][c] - v) * f)));
    }
    return out;
  }
  const [a, b, c, d] = P;
  for (let i = 0; i < 256; i++) {
    const t = i / 256;
    // the shader treats palette values as linear light; show them as sRGB
    out.push([0, 1, 2].map(ch => Math.round(255 * Math.pow(Math.min(1, Math.max(0, a[ch] + b[ch] * Math.cos(6.28318 * (c[ch] * t + d[ch])))), 1 / 2.2))));
  }
  return out;
}
