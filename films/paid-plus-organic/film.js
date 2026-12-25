// Paid, organic, or both: three bouncing balls race across three panels at the same pace. A vertical reel for AgenticInbound.
// Style: bounce charts (engine/parts/bounce.js) in AgenticInbound's plum and persimmon. `--style paper` renders the light version.
// The hops are illustrative, not client data: hops.json holds them, so audio.py can put a knock on every landing.
import { frameSize, ctx, clamp, prog, settle, pop, timeline, camAt, world, screen, clear, dots, font, width, type, box, play, loadJSON } from '../../engine/flat.js';
import { themeFromStyle, serifFonts, serif, track, drawTrack } from '../../engine/parts/bounce.js';
frameSize(1080, 1920);
const CUES = await loadJSON('./cues.json', import.meta.url), HOPS = await loadJSON('./hops.json', import.meta.url);
const ORDER = ['intro', 'race', 'outro'];
const { Q, start, end } = timeline(ORDER, CUES);
const TH = themeFromStyle();
const PAGE = 2100, PY = n => n * PAGE;

// ---------- camera: down one page per scene
const CAMK = [{ t: 0, d: 0, x: 540, y: 960, z: 1 },
  { t: start.race + 0.4, d: 1.4, x: 540, y: PY(1) + 960, z: 1 },
  { t: start.outro + 0.5, d: 1.5, x: 540, y: PY(2) + 960, z: 1 },
  { t: end - 0.1, d: 6, x: 540, y: PY(2) + 975, z: 1.03, lift: 0 }];
const cam = T => camAt(T, CAMK);

// ---------- intro
const DEMO = track([[170, 120, 0], [140, 66, 0], [116, 34, 0], [96, 16, 0], [80, 6, 0], [338, 0, 0]], 70, 1500);
function intro(T) {
  const q = Q.intro;
  type('AGENTICINBOUND', 90, 400, T, 0.2, { size: 28, w: 700, ls: 0.22, col: TH.mute, by: 'line' });
  serif('Paid,', 84, 700, T, q[0] + 0.1, { size: 150, col: TH.ink });
  serif('organic,', 84, 860, T, q[0] + 1.0, { size: 150, col: TH.ink });
  serif('or both?', 84, 1020, T, q[0] + 2.1, { size: 150, col: TH.grad[1], it: true, w: 400 });
  serif('Follow the ball.', 90, 1260, T, q[1] + 0.05, { size: 56, col: TH.mute, it: true });
  drawTrack(DEMO, T, { th: TH, col: TH.ink, goal: 0, t0: q[1] + 0.2, t1: q[1] + 2.6, appear: q[1], w: 4 });
}

// ---------- the race: three panels, one pace
const RUN0 = start.race + 0.9, RUN1 = start.race + CUES.race.D - 1.4;
const PANELS = [['Paid marketing', HOPS.paid, 620, 260, 0], ['Organic marketing', HOPS.organic, 1040, 260, 1], ['Paid + Organic', HOPS.both, 1560, 340, 2]]
  .map(([name, hops, base, lift, i]) => ({ name, i, base, lift, tr: track(hops, 70, PY(1) + base), col: TH.lines[i] }));
// The panel the narration is on stays bright and the others dim; all three come back for the last phrase.
const PHASES = [[Q.race[0] + 0.3, 0], [Q.race[1], 1], [Q.race[2], 2], [Q.race[3], -1]];
const focus = (T, i) => PHASES.reduce((a, [ts, f]) => T < ts ? a : a + ((f < 0 || f === i ? 1 : 0.32) - a) * settle(prog(T, ts, 0.6)), 1);
function race(T) {
  PANELS.forEach(p => { const a = focus(T, p.i), y = PY(1) + p.base;
    serif(p.name, 540, y - p.lift, T, start.race + 0.5 + p.i * 0.15, { size: 66, col: TH.ink, align: 'c', a });
    drawTrack(p.tr, T, { th: TH, col: p.col, goal: HOPS.goal, a, t0: RUN0, t1: RUN1, appear: start.race + 0.4 + p.i * 0.1 }); });
}

// ---------- the close
function wordmark(cx, y, size, T, t0) {
  const k = settle(prog(T, t0, 0.7)); if (k <= 0) return; const ls = -0.035;
  const wa = width('agentic', size, 400, 'Inter', ls), wb = width('inbound', size, 700, 'Inter', ls), x = cx - (wa + wb) / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - size * 1.05, wa + wb + 40, size * 1.35); ctx.clip(); ctx.globalAlpha = clamp(k * 2); const dy = size * 1.1 * (1 - k);
  font(size, 400, 'Inter', ls); ctx.textAlign = 'left'; ctx.fillStyle = TH.ink; ctx.fillText('agentic', x, y + dy);
  const g = ctx.createLinearGradient(x + wa, 0, x + wa + wb, 0); TH.grad.forEach((c, i) => g.addColorStop(i / 2, c));
  font(size, 700, 'Inter', ls); ctx.fillStyle = g; ctx.fillText('inbound', x + wa, y + dy); ctx.restore();
}
function button(cx, y, w, h, T, t0, label) {
  const k = pop(T, t0, 0.5); if (k <= 0) return;
  ctx.save(); ctx.translate(cx, y + h / 2); ctx.scale(k, k); const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, TH.button[0]); g.addColorStop(1, TH.button[1]);
  ctx.globalAlpha = clamp(k * 3); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.restore();
  type(label, cx, y + h / 2 + 20, T, t0 + 0.25, { size: 54, w: 700, col: TH.buttonInk, align: 'c' });
}
function outro(T) {
  const q = Q.outro, Y = PY(2);
  wordmark(540, Y + 560, 104, T, q[0] + 0.3);
  serif('Paid, search and AI,\nas one system.', 540, Y + 780, T, q[0] + 1.6, { size: 76, col: TH.ink, align: 'c', lh: 1.15 });
  serif('Want both working for you?', 540, Y + 1100, T, q[1] + 0.05, { size: 64, col: TH.grad[1], align: 'c', it: true, w: 400 });
  button(540, Y + 1200, 780, 136, T, q[2] + 0.5, 'agenticinbound.com');
  type('Reach out and tell us what you sell', 540, Y + 1440, T, q[2] + 1.3, { size: 36, w: 500, col: TH.mute, align: 'c' });
}

function draw(T) {
  const c = cam(T), near = n => Math.abs(PY(n) + 960 - c.y) < 2200;
  clear(TH.bg); world(c); dots(c, 120, TH.dots);
  [intro, race, outro].forEach((f, n) => { if (near(n)) f(T); });
  screen();
}
play(ORDER, CUES, draw, { cam, fonts: serifFonts() });
