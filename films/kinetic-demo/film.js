// Kinetic demo: three scenes, five shots, one vertical reel. Copy it to begin a typography-led film (npm run new <name> kinetic).
import { frameSize, W, H, clear, disc, ring, box, clamp, settle, prog, io3, play, loadJSON } from '../../engine/flat.js';
import { reel, beat, slam, rise, count, hit, pushIn, within } from '../../engine/parts/kinetic.js';
frameSize(1080, 1920);
const CUES = await loadJSON('./cues.json', import.meta.url), ORDER = ['hook', 'count', 'cut'];
const HOT = '#FF4500', NIGHT = '#14151A', PAPER = '#FBFAF7', SOFT = '#EFEBE2', GREY = '#8A8D96';
const R = reel(ORDER, CUES, { accent: HOT }), BEAT = beat({ bpm: 120 }), X = W / 2;       // the music in audio.py runs at the same tempo
const q = (scene, i) => R.start[scene] + CUES[scene].q[i];                               // when phrase i of a scene is spoken

R.shot('hook', 0, (T, t0) => { clear(PAPER); const a = q('hook', 0);
  pushIn(T, t0, () => { for (let i = 0; i < 4; i++) ring(X, 1330, 90 + i * 90, 10, i ? '#E3E2DD' : HOT, settle(prog(T, a + i * 0.12, 0.5)), 1); disc(X, 1330, 46 + 14 * BEAT.pulse(T), HOT); });
  slam('Big', X, 480, T, a, { size: 330 }); slam('words', X, 780, T, a + 0.26, { size: 330, col: HOT }); });
R.shot('hook', CUES.hook.q[1] - 0.12, T => { clear(NIGHT); const a = q('hook', 1);
  slam('land', X, 880, T, a, { size: 380, col: PAPER }); rise('on the voice', X, 1080, T, [a + 0.3, a + 0.42, a + 0.55], { size: 130, col: PAPER, hi: 2, hiCol: HOT }); }, 'slab');
R.shot('count', 0, (T, t0) => { clear(SOFT); const a = q('count', 0), b = q('count', 1), k = io3(prog(T, a, 0.9));
  pushIn(T, t0, () => { ring(X, 830, 370, 54, '#DDD7CA'); ring(X, 830, 370, 54, HOT, k); });
  count(0, 100, X, 902, T, a, { size: 200, fmt: n => Math.round(n) + '%' });
  rise('then hold still', X, 1480, T, [b, b + 0.22, b + 0.95], { size: 120 }); }, 'zoom');
R.shot('cut', 0, T => { clear(HOT); const a = q('cut', 0); slam('Every', X, 860, T, a + 0.1, { size: 300, col: PAPER }); slam('scene', X, 1140, T, a + 0.36, { size: 300, col: NIGHT }); }, 'whip');
R.shot('cut', CUES.cut.q[1] - 0.1, (T, t0) => { clear(PAPER); const a = q('cut', 1);
  pushIn(T, t0, () => { for (let i = 0; i < 8; i++) { const k = settle(prog(T, a + i * 0.05, 0.4)), on = Math.floor((T - BEAT.offset) / BEAT.period) % 8 === i, h = (on ? 300 : 150) * k; box(150 + i * 100, 1500 - h, 76, h, 14, on ? HOT : '#D6D2C6'); } });
  rise('starts on', X, 640, T, [a, a + 0.3], { size: 150 }); slam('the beat', X, 880, T, a + 0.5, { size: 240 }); }, 'push');
play(ORDER, CUES, R.draw, { cam: R.cam });
