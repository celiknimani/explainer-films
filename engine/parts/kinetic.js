// Kinetic reels: short shots joined by real transitions, big type that lands on spoken words, cuts on the beat.
// Works on top of flat.js: everything flat.js draws can be used inside a shot. See docs/api.md, "Kinetic reels". films/kinetic-demo is the example.
import { ctx, out, W, H, INK, clamp, lerp, prog, io3, settle, font, screen, timeline } from '../flat.js';

// ---------- beat
// A grid from a tempo or from a measured track: beat({ bpm: 120 }) or beat({ period: 0.484, offset: 0.058 }).
// snap(t): the nearest beat. pulse(T): 1 on each beat, fading before the next; for graphics only, never for type.
export function beat({ bpm, period = 60 / bpm, offset = 0 }) { return { period, offset, snap: (t, n = 1) => offset + Math.round((t - offset) / (period * n)) * period * n,
  pulse: T => Math.exp(-((((T - offset) / period) % 1 + 1) % 1) * 7) }; }
// Time of a spoken word, from words.json (written by tools/voice.py): const say = spoken(WORDS, start); say('hook', 'claims') or say('hook', 'the', 1) for the second "the".
export const spoken = (words, start) => (scene, word, nth = 0) => { const k = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), m = words[scene].filter(w => k(w[0]) === k(word))[nth];
  if (!m) throw new Error(`"${word}" is not spoken in ${scene}`); return start[scene] + m[1]; };

// ---------- type: it arrives fast, stops exactly in place and then does not move
const HITS = new Set();
export const hit = T => { HITS.add(+T.toFixed(3)); return T; };         // marks a moment that gets a thud in the soundtrack; returns the time
const fitted = (s, size, max, w, fam, ls) => { font(size, w, fam, ls); while (max && size > 24 && ctx.measureText(s).width > max) font(size -= 2, w, fam, ls); return size; };
const start = (x, tw, align) => align === 'c' ? x : align === 'r' ? x - tw / 2 : x + tw / 2;
// One line that drops onto the frame: larger, then its own size. o: size, w, fam, ls, col, align, from (first scale), d, t1 (leaves), max (widest allowed), quiet (no thud)
export function slam(s, x, y, T, t0, o = {}) {
  const { size = 160, w = 800, fam = 'Inter', ls = -0.03, col = INK, align = 'c', from = 1.25, d = 0.35, t1, max = W * 0.86 } = o; if (!o.quiet) hit(t0);
  const e = t1 === undefined ? 0 : io3(prog(T, t1, 0.28)); if (T < t0 || e >= 1) return; const k = settle(prog(T, t0, d));
  ctx.save(); const sz = fitted(s, size, max, w, fam, ls), z = lerp(from, 1, k); ctx.globalAlpha *= clamp(k * 3) * (1 - e); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.translate(start(x, ctx.measureText(s).width, align), y - sz * 0.35 - e * sz); ctx.scale(z, z); ctx.fillText(s, 0, sz * 0.35); ctx.restore();
}
// A line whose words rise from behind their own baseline. times: one time per word (the moment each is spoken), or a single start time.
// hi: index of a word to colour with hiCol.
export function rise(s, x, y, T, times, o = {}) {
  const { size = 80, w = 600, fam = 'Inter', ls = -0.02, col = INK, align = 'c', t1, max = W * 0.86, hi = -1, hiCol = col, d = 0.38 } = o, words = s.split(' '), at = i => Array.isArray(times) ? times[Math.min(i, times.length - 1)] : times + i * 0.07;
  const e = t1 === undefined ? 0 : io3(prog(T, t1, 0.3)); if (T < at(0) || e >= 1) return;
  ctx.save(); const sz = fitted(s, size, max, w, fam, ls), sp = ctx.measureText(' ').width, ws = words.map(q => ctx.measureText(q).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const base = ctx.globalAlpha; let xx = align === 'c' ? x - tw / 2 : align === 'r' ? x - tw : x;
  words.forEach((q, i) => { const k = settle(prog(T, at(i), d)); if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(xx - sz * 0.2, y - sz * 1.05, ws[i] + sz * 0.4, sz * 1.38); ctx.clip(); ctx.globalAlpha = base * clamp(k * 2.5);
    ctx.fillStyle = i === hi ? hiCol : col; ctx.fillText(q, xx, y + sz * 1.1 * (1 - k) - sz * 1.3 * e); ctx.restore(); } xx += ws[i] + sp; });
  ctx.restore();
}
// A figure that counts from a to b while it lands. o.fmt turns the number into text; digits are tabular, so the figure does not shift sideways as it runs.
export function count(a, b, x, y, T, t0, o = {}) { const { d = 0.9, fmt = n => String(Math.round(n)) } = o; slam(fmt(lerp(a, b, io3(prog(T, t0, d)))), x, y, T, t0, { fam: 'InterNum', from: 1.12, ...o }); }

// ---------- graphics
export function within(x, y, s, deg, fn) { ctx.save(); ctx.translate(x, y); ctx.rotate(deg * Math.PI / 180); ctx.scale(s, s); fn(); ctx.restore(); }
// A slow zoom that keeps a held shot alive. Wrap pictures, shapes and charts in it, never type: letters under a slow zoom shimmer.
export function pushIn(T, t0, fn, o = {}) { const { by = 0.04, over = 4, x = W / 2, y = H / 2 } = o, z = 1 + by * prog(T, t0, over); ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-x, -y); fn(); ctx.restore(); }

// ---------- shots
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
export const JOINS = { cut: 0, flash: 0.3, slab: 0.42, push: 0.42, whip: 0.42, zoom: 0.42, iris: 0.6 };
// const R = reel(ORDER, CUES, { accent }); R.shot('hook', 0, draw); R.shot('hook', 2.4, draw, 'slab'); then play(ORDER, CUES, R.draw, { cam: R.cam }).
// shot(scene, t, draw, join, o): from t seconds into the scene, draw(T, t0) paints the full frame. join is how it replaces the shot before it:
// cut, flash, slab (a slanted bar wipes across), push (upwards), whip (sideways), zoom (through), iris (o.at: its centre). o.d: seconds, o.col: bar colour.
export function reel(order, cues, { accent = '#FF4500' } = {}) {
  const { start, end } = timeline(order, cues), S = []; let A, B;
  const shot = (scene, t, draw, join = 'cut', o = {}) => { if (!(join in JOINS)) throw new Error(`No join "${join}". Use ${Object.keys(JOINS).join(', ')}`); S.push({ scene, t0: start[scene] + t, draw, join, d: o.d ?? JOINS[join], col: o.col, at: o.at }); S.sort((a, b) => a.t0 - b.t0); };
  const now = T => { let i = 0; while (i + 1 < S.length && S[i + 1].t0 <= T) i++; const s = S[i]; return { s, prev: S[i - 1], k: i && s.d && T - s.t0 < s.d ? (T - s.t0) / s.d : 1 }; };
  const paint = (s, T) => { screen(); ctx.globalAlpha = 1; ctx.save(); s.draw(T, s.t0); ctx.restore(); screen(); ctx.globalAlpha = 1; };
  const keep = (L, s, T) => { paint(s, T); L.getContext('2d').drawImage(out, 0, 0); };
  const zoomed = (L, z, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(L, -W / 2, -H / 2); ctx.restore(); };
  function draw(T) { const { s, prev, k } = now(T); if (k >= 1 || !prev) return paint(s, T);
    A ??= layer(); B ??= layer(); keep(A, prev, T); keep(B, s, T); const e = io3(k); ctx.drawImage(A, 0, 0);
    if (s.join === 'push') { ctx.drawImage(A, 0, -e * H); ctx.drawImage(B, 0, H * (1 - e)); }
    else if (s.join === 'whip') { ctx.drawImage(A, -e * W, 0); ctx.drawImage(B, W * (1 - e), 0); }
    else if (s.join === 'zoom') { ctx.drawImage(B, 0, 0); zoomed(B, lerp(0.94, 1, settle(k)), 1); zoomed(A, 1 + 0.1 * k, 1 - clamp(k * 1.5)); }
    else if (s.join === 'iris') { const [cx, cy] = s.at || [W / 2, H / 2], r = e * Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
      ctx.save(); ctx.strokeStyle = s.col || accent; ctx.lineWidth = 40 * (1 - e); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.restore(); }
    else if (s.join === 'slab') { const lean = H * 0.27, bar = Math.max(24, W * 0.024), f = lerp(-lean - bar, W + bar, e), slant = (x0, x1) => { ctx.beginPath(); ctx.moveTo(x0 + lean, -5); ctx.lineTo(x1 + lean, -5); ctx.lineTo(x1, H + 5); ctx.lineTo(x0, H + 5); ctx.closePath(); };
      ctx.save(); slant(-W * 2, f); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore(); ctx.fillStyle = s.col || accent; slant(f, f + bar); ctx.fill(); }
    else { ctx.drawImage(B, 0, 0); ctx.fillStyle = `rgba(255,255,255,${1 - e})`; ctx.fillRect(0, 0, W, H); }
  }
  // Motion blur for the joins that travel (pass it to play() as cam).
  const cam = T => { const { s, k } = now(T), e = k < 1 ? io3(k) : 0; return { x: s.join === 'whip' ? e * W : s.join === 'slab' ? e * W * 0.6 : 0, y: s.join === 'push' ? e * H : 0, z: 1 }; };
  // For the soundtrack (Mix.reel() in tools/synth.py): when each shot starts and how it joins, and every hit.
  window.reel = () => { S.forEach((s, i) => paint(s, (S[i + 1]?.t0 ?? end) - 0.01)); return { shots: S.map(({ t0, join }) => ({ t: t0, join })), hits: [...HITS].sort((a, b) => a - b) }; };
  return { shot, draw, cam, start, end };
}
