// Bounce charts for flat films: a ball that hops along a baseline and leaves its arcs behind as a line.
// Hop heights tell the story (spend that fades, growth that compounds), a dashed goal line gives the scale,
// "+ $" marks where something is put in, and a flag goes up where the ball first clears the goal.
// Light serif titles on one deep background colour. See "Bounce charts" in docs/api.md; films/paid-plus-organic is the example.
import { ctx, clamp, lerp, prog, settle, pop, path, trace, along, at, disc, ring, rule, font, type } from '../flat.js';

// Two looks. "plum" is a deep background with light lines; "paper" is the light version. Colours: AgenticInbound's palette.
export const THEMES = {
  plum: { bg: '#2A1520', ink: '#F4EDE8', mute: 'rgba(244,237,232,0.58)', faint: 'rgba(244,237,232,0.30)', dots: 'rgba(244,237,232,0.05)',
    lines: ['#FF8FA0', '#FFB79A', 'grad'], grad: ['#FF8A5B', '#FF5C34', '#FF3D6E'], button: ['#C8401E', '#B0245A'], buttonInk: '#FFFFFF' },
  paper: { bg: '#FFFFFF', ink: '#131313', mute: '#6E6863', faint: '#D8D2CD', dots: '#EFEDEB',
    lines: ['#A3224A', '#B23A12', 'grad'], grad: ['#E0602F', '#C8401E', '#B0245A'], button: ['#C8401E', '#B0245A'], buttonInk: '#FFFFFF' },
};
// The theme named by the render tools' --style flag (paper), otherwise plum.
export const themeFromStyle = () => THEMES[new URLSearchParams(location.search).get('style')] || THEMES.plum;
export const SERIF = 'Fraunces';
export const serifFonts = () => [{ family: SERIF, url: new URL('../fonts/Fraunces.woff2', import.meta.url).href, weight: '100 900' },
  { family: SERIF + ' Italic', url: new URL('../fonts/Fraunces-Italic.woff2', import.meta.url).href, weight: '100 900' }];
// Serif text with the same rise-in as type(). o.it for italic.
export const serif = (s, x, y, T, t0, o = {}) => type(s, x, y, T, t0, { w: 300, ls: -0.01, ...o, fam: o.it ? SERIF + ' Italic' : SERIF });

// A track from hops [[width, height, kick], ...] laid left to right from (x0, y0). Height 0 rolls flat for that width.
export function track(hops, x0, y0) {
  const pts = [[x0, y0]], kicks = [], tops = []; let x = x0;
  for (const [w, h, k] of hops) {
    if (k) kicks.push(x);
    if (h < 1) pts.push([x + w, y0]);
    else { for (let j = 1; j <= 28; j++) { const u = j / 28; pts.push([x + u * w, y0 - 4 * h * u * (1 - u)]); } tops.push([x + w / 2, y0 - h, h]); }
    x += w;
  }
  return { P: path(pts), kicks, tops, x0, y0, x1: x };
}
// The first hop top that clears a goal height, or null.
export const firstOver = (tr, goal) => tr.tops.find(t => t[2] >= goal) || null;
// Board x of the ball at time T when it crosses the track at a steady pace between t0 and t1.
export const headX = (tr, T, t0, t1) => lerp(tr.x0, tr.x1, clamp((T - t0) / (t1 - t0)));
// When the ball reaches board x.
export const timeAt = (tr, x, t0, t1) => t0 + (x - tr.x0) / (tr.x1 - tr.x0) * (t1 - t0);

// Draw one panel: baseline, goal, the trail up to the ball, the ball, "+ $" marks and the flag.
// o: th (theme), col (a colour or 'grad'), goal (height), a (alpha, for dimming), t0, t1 (the ball's run), kick ('+ $'), w (line width)
export function drawTrack(tr, T, o) {
  const { th, col, goal, a = 1, t0, t1, kick = '+ $', w = 5, appear = t0 - 0.8, flagAt = goal } = o;
  const kIn = settle(prog(T, appear, 0.8)); if (kIn <= 0) return;
  const hx = headX(tr, T, t0, t1), s = along(tr.P, hx), A = a * kIn;
  rule(tr.x0 - 20, tr.y0, tr.x1 + 30, tr.y0, kIn, th.faint, 3, a);
  if (goal) { ctx.save(); ctx.setLineDash([12, 10]); rule(tr.x0 - 20, tr.y0 - goal, tr.x1 + 30, tr.y0 - goal, kIn, th.faint, 3, a); ctx.restore();
    serif('goal', tr.x0 - 16, tr.y0 - goal - 14, T, appear + 0.3, { size: 30, col: th.mute, it: true, a }); }
  let stroke = col;
  if (col === 'grad') { const g = ctx.createLinearGradient(tr.x0, 0, tr.x1, 0); th.grad.forEach((c, i) => g.addColorStop(i / (th.grad.length - 1), c)); stroke = g; }
  trace(tr.P, 0, s, { col: stroke, w, a: A });
  tr.kicks.forEach(x => { if (hx >= x) serif(kick, x + 6, tr.y0 + 46, T, timeAt(tr, x, t0, t1), { size: 32, col: th.mute, a }); });
  const f = goal && firstOver(tr, flagAt);
  if (f && hx >= f[0]) { const tf = timeAt(tr, f[0], t0, t1), k = settle(prog(T, tf, 0.5)), fx = f[0], fy = f[1] - 6;
    ctx.save(); ctx.globalAlpha = A; ctx.strokeStyle = th.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 56 * k); ctx.stroke();
    ctx.fillStyle = th.ink; ctx.beginPath(); ctx.moveTo(fx, fy - 56 * k); ctx.lineTo(fx + 34 * k, fy - 46 * k); ctx.lineTo(fx, fy - 34 * k); ctx.closePath(); ctx.fill(); ctx.restore();
    const u = prog(T, tf, 0.9); if (u < 1) ring(fx, fy, 14 + 60 * settle(u), 3, th.ink, 1, A * (1 - u)); }
  if (T >= appear) { const [bx, by] = at(tr.P, s), ballCol = col === 'grad' ? th.grad[1] : col;
    disc(bx, by, 15, ballCol, A * 0.25); disc(bx, by, 10, ballCol, A); }
}
