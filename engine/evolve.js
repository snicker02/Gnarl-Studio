// Changed copies of a look (Evolve, More like this) and brand-new ones (Surprise me). A look is the flat state without
// the viewer's and the exports' settings. MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { DEFAULTS } from './state.js';
import { PRESETS } from './presets.js';
import { any, nudge } from '../ui/onpicture.js?v=2.1.0';

export const CAM = ['camTheta', 'camPhi', 'camDist', 'camFov', 'tx', 'ty', 'tz', 'ortho', 'orthoScale'];
export const lookKeys = Object.keys(DEFAULTS).filter(k => !/^(view|live|hq|vid)/.test(k));

const GROUPS = [['Mandalas', s => s.fold === 5], ['Gnarled reliefs', s => s.warp > 0], ['Gnarls', s => s.fold === 0], ['Eyes', s => [3, 6, 7].includes(s.fold)], ['Scrolls and weaves', s => [4, 8].includes(s.fold)], ['Ripples, sand and drums', s => s.fold >= 9], ['Waves and clouds', () => true]];
export function lookGroups(list) {
  const left = [...list]; return GROUPS.map(([name, is]) => { const mine = left.filter(p => is({ ...DEFAULTS, ...p.s })); for (const p of mine) left.splice(left.indexOf(p), 1); return [name, mine.map(p => ({ key: p.n, name: p.n }))]; }).filter(g => g[1].length);
}
// left alone: they frame the picture, or break the distance estimate when pushed
const KEEP = new Set(['planedepth', 'rx', 'ry', 'iters', 'offz', 'sym', 'seed', 'scale']);
const TONE = [['ccyc', 0.6, 5, 0.05], ['cshift', 0, 6.28, 0.01], ['glow', 0.1, 1, 0.01], ['metal', 0, 0.8, 0.01], ['rough', 0.2, 0.8, 0.01], ['laz', -1.6, 1.6, 0.01], ['lel', 0.4, 1.4, 0.01]];
/** s: how far, 0.1 to 1. The view stays. */
export function breedLook(l, s, TABS) {
  const o = { ...l }, shape = TABS[0].items.filter((it, i, a) => it.t === 's' && !KEEP.has(it.key) && (!it.when || it.when(l)) && a.findIndex(x => x.key === it.key && (!x.when || x.when(l))) === i);
  const n = Math.max(2, Math.round(shape.length * (0.3 + 0.4 * s))), mix = [...shape].sort(() => Math.random() - 0.5).slice(0, n);
  for (const it of mix) {   // around where it is, not across the whole slider
    const v = l[it.key], reach = Math.max(Math.abs(v), (it.max - it.min) * 0.12) * 0.9; o[it.key] = nudge(v, Math.max(it.min, v - reach), Math.min(it.max, v + reach), it.step, 0.35 * s + 0.05);
  }
  if ('scale' in l && Math.random() < 0.4) o.scale = nudge(l.scale, Math.max(1, l.scale - 0.3), l.scale + 0.2, 0.01, 0.6 * s);
  if (Math.random() < 0.35 + 0.3 * s) o.seed = Math.floor(Math.random() * 100);
  if (l.fold === 0 && Math.random() < 0.3 * s) o.gmode = 1 + Math.floor(Math.random() * 8);
  for (const [k, lo, hi, st] of TONE) if (Math.random() < 0.3 + 0.3 * s) o[k] = nudge(l[k], Math.min(lo, l[k]), Math.max(hi, l[k]), st, 0.4 * s);
  if (l.pal < 9 && Math.random() < 0.25 + 0.4 * s) o.pal = Math.floor(Math.random() * 9);
  if (l.fold >= 6 && Math.random() < 0.25 * s) o.warp = l.warp > 0 && Math.random() < 0.4 ? 0 : +(0.2 + Math.random() * 0.7).toFixed(2);
  return o;
}
export function surpriseLook(TABS) {
  const p = any(PRESETS), o = { ...DEFAULTS, ...p.s }, l = Object.fromEntries(lookKeys.map(k => [k, o[k]]));
  l.pal = Math.floor(Math.random() * 9); l.seed = Math.floor(Math.random() * 100);
  if (Math.random() < 0.3 && l.camPhi === 0) l.sym = any([3, 4, 5, 6, 8, 10, 12]);   // a kaleidoscope, on the ones seen face-on
  return breedLook(breedLook(l, 0.8, TABS), 0.6, TABS);
}
