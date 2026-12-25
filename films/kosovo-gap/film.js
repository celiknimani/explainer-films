// The winter peak, rebuilt: one scene of kosovo-electricity ("gap") with the same words and timing. The town is the chart:
// 1,624 windows light up, one for each megawatt of the record peak, and the 363 that Kosovo's own plants could not cover turn red.
import * as C from '../../engine/core.js';
import { ctx, wipe } from '../../engine/overlay.js';
import { ENV, env, aim, finish, play, loadJSON } from '../../engine/stage.js';
const { THREE, V, W, H, scene, camera, clamp, lerp, ease, sstep, proj } = C;
const CUES = await loadJSON('./cues.json', import.meta.url);
document.fonts.add(await new FontFace('InterNum', `url(${new URL('../../engine/fonts/Inter-ExtraBold.otf', import.meta.url).href})`, { weight: '800', featureSettings: '"tnum"' }).load());

const PEAK = 1624, PLANTS = 1261, SHORT = PEAK - PLANTS;          // MW; sources in SOURCES.md
const WARM = '#FFC35A', RED = '#FF3D30', WHITE = '#FFFFFF', SOFT = '#B9C4E8';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- the town: rows of buildings up a hillside, so that no row hides the windows of the one behind
const TOWN = new THREE.Group(); scene.add(TOWN);
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const WALLS = ['#8E9BC4', '#A7A3BF', '#7F8DB8', '#B3A5B0', '#94A7BF', '#9C94B8'].map(c => lam(c)), SNOW = lam('#E9EEFB'), DARK = lam('#4A5174'), WOOD = lam('#5B4A5C');
const BOX = new THREE.BoxGeometry(1, 1, 1), boxes = new Map(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
const put = (mat, x, y, z, w, h, d) => { if (!boxes.has(mat)) boxes.set(mat, []); boxes.get(mat).push([x, y, z, w, h, d]); };
const hill = (x, z) => z > -2 ? 0 : 0.36 * (-2 - z) + 1.2 * Math.sin(x * 0.045 + z * 0.02) * clamp((-2 - z) / 20);
const roofs = [], win = [];
const gable = (x, y, z, w, d, h) => roofs.push([x, y, z, w, d, h]);
const HERO = { x: -58, z: 2, w: 2.3, h: 1.9, y: 2.0 };             // the window the scene opens on
const ROWS = 10, HALF = 93;
for (let r = 0; r < ROWS; r++) { const z = 2 - r * 11.5, back = r === ROWS - 1, half = HALF * (1 + r * 0.047); let x = -half + rnd() * 3;
  while (x < half - 5) { const block = back || rnd() < 0.42 + r * 0.03, cols = block ? 4 + Math.floor(rnd() * 4) : 2 + Math.floor(rnd() * 2), floors = back ? 4 + Math.floor(rnd() * 5) : block ? 3 : 1 + (rnd() < 0.35 ? 1 : 0);
    const w = cols * 1.72 + 1.1, d = block ? 5 : 4.6, h = floors * 1.92 + 0.75, cx = x + w / 2, hero = r === 0 && Math.abs(cx - HERO.x) < 9; x += w + 1.1 + rnd() * 1.8; if (hero) continue;
    const y = hill(cx, z), wall = WALLS[Math.floor(rnd() * WALLS.length)]; put(wall, cx, y + h / 2 - 1, z - d / 2, w, h + 2, d);
    if (block) { put(SNOW, cx, y + h + 0.16, z - d / 2, w + 0.35, 0.34, d + 0.35); if (rnd() < 0.6) put(DARK, cx + (rnd() - 0.5) * w * 0.5, y + h + 0.8, z - d / 2, 1.1, 1.2, 1.1); }
    else { gable(cx, y + h, z - d / 2, w + 0.7, d + 0.7, w * 0.26); put(WOOD, cx + w * 0.24, y + h + w * 0.2, z - d * 0.6, 0.55, 1.5, 0.55); }
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) win.push({ x: cx + (c - (cols - 1) / 2) * 1.72, y: y + 1.2 + f * 1.92, z: z + 0.04, w: 0.92, h: 1.16 }); } }
{ const { x, z } = HERO, wall = lam('#7B86B6'), seam = lam('#6A75A6'), stone = lam('#5E678F'); put(wall, x, 1.6, z - 2.5, 15, 5.6, 5); put(stone, x, 0.2, z - 2.45, 15.2, 0.9, 5.2); gable(x, 4.4, z - 2.5, 16, 6, 3.6); put(WOOD, x + 3.6, 6.8, z - 3, 0.8, 2.4, 0.8); put(SNOW, x + 3.6, 8.1, z - 3, 1, 0.25, 1);
  for (let y = 0.9; y < 4.3; y += 0.31) put(seam, x, y, z + 0.005, 15, 0.028, 0.03);
  for (const dx of [-4.6, 0, 4.6]) { win.push({ x: x + dx, y: HERO.y, z: z + 0.04, w: HERO.w, h: HERO.h, hero: dx === 0, room: true }); put(SNOW, x + dx, HERO.y - HERO.h / 2 - 0.05, z + 0.2, HERO.w + 0.42, 0.17, 0.44); put(lam('#9AA3CC'), x + dx, HERO.y - HERO.h / 2 - 0.17, z + 0.16, HERO.w + 0.3, 0.1, 0.36); }
  const ice = lam('#DCE6FF'), cone = new THREE.ConeGeometry(0.06, 1, 6); cone.rotateX(Math.PI); cone.translate(0, -0.5, 0); for (let i = 0; i < 44; i++) { const m = new THREE.Mesh(cone, ice); m.position.set(x - 7.6 + i * 0.35 + rnd() * 0.12, 4.42, z + 0.42); m.scale.set(1, 0.12 + 0.5 * rnd() ** 2, 1); TOWN.add(m); } }
for (const [mat, L] of boxes) { const im = new THREE.InstancedMesh(BOX, mat, L.length); L.forEach(([x, y, z, w, h, d], i) => im.setMatrixAt(i, m4.compose(V(x, y, z), q0, V(w, h, d)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; TOWN.add(im); }
{ const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5);
  const im = new THREE.InstancedMesh(g, SNOW, roofs.length); roofs.forEach(([x, y, z, w, d, h], i) => im.setMatrixAt(i, m4.compose(V(x, y, z), q0, V(w, h, d)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; TOWN.add(im); }
{ const g = new THREE.PlaneGeometry(700, 330, 140, 110); g.rotateX(-Math.PI / 2); g.translate(0, 0, -95); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i)) - 0.02 - (p.getZ(i) < -112 ? (-112 - p.getZ(i)) * 0.5 : 0)); g.computeVertexNormals(); const m = new THREE.Mesh(g, SNOW); m.receiveShadow = true; TOWN.add(m); }
// ridges behind the town
for (const [z, y0, amp, col, k] of [[-190, 26, 26, '#4C5690', 0.021], [-280, 34, 40, '#5D639F', 0.013]]) { const s = new THREE.Shape(); s.moveTo(-600, -60); for (let x = -600; x <= 600; x += 8) s.lineTo(x, y0 + amp * (0.5 * Math.sin(x * k + z) + 0.3 * Math.sin(x * k * 2.3 + 1) + 0.12 * Math.sin(x * k * 6.1)));
  s.lineTo(600, -60); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.z = z; m.userData.base = new THREE.Color(col); TOWN.add(m); (TOWN.userData.ridges ??= []).push(m); }
// Trees on the slopes either side of the town and a few in front.
{ const A = [], green = lam('#3E5C6B'), g1 = new THREE.ConeGeometry(1, 1, 7), add = (g, mat, f) => { const im = new THREE.InstancedMesh(g, mat, A.length); A.forEach(([x, z, h], i) => im.setMatrixAt(i, m4.compose(V(x, hill(x, z) + f[0] * h, z), q0, V(f[1] * h, f[2] * h, f[1] * h)))); im.castShadow = im.frustumCulled = false; TOWN.add(im); };
  while (A.length < 260) { const z = 6 - rnd() * 118, r = (2 - z) / 11.5, edge = HALF * (1 + Math.max(0, r) * 0.047) + 4, x = (edge + rnd() ** 1.6 * 75) * (rnd() < 0.5 ? -1 : 1); A.push([x, z, 3.4 + rnd() * 3.6]); }
  add(g1, green, [0.5, 0.3, 1]); add(g1, SNOW, [0.79, 0.15, 0.5]); }
// Rooms behind the three large windows of the first house, painted once on a canvas: an electric heater and a cat in the middle one, curtains in the others.
function room(kind) { const c = document.createElement('canvas'); c.width = 1150; c.height = 950; const g = c.getContext('2d'), rr = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  let q = g.createRadialGradient(800, 260, 40, 700, 420, 900); q.addColorStop(0, '#FFE3A6'); q.addColorStop(0.5, '#F6B45C'); q.addColorStop(1, '#C9783F'); g.fillStyle = q; g.fillRect(0, 0, 1150, 950);
  if (kind === 'heater') { rr(0, 800, 1150, 150, 0, '#9A5A36'); rr(0, 790, 1150, 14, 0, '#B66E42');
    rr(250, 170, 210, 260, 8, '#8E5333'); rr(266, 186, 178, 228, 4, '#FBE3B4'); g.fillStyle = '#7FA08C'; g.beginPath(); g.moveTo(266, 414); g.lineTo(340, 290); g.lineTo(385, 350); g.lineTo(415, 310); g.lineTo(444, 350); g.lineTo(444, 414); g.fill();       // a picture on the wall
    rr(868, 330, 12, 470, 4, '#7A472E'); g.fillStyle = '#FFF4D6'; g.beginPath(); g.moveTo(820, 200); g.lineTo(928, 200); g.lineTo(968, 345); g.lineTo(780, 345); g.fill(); rr(826, 788, 96, 16, 8, '#7A472E');                                                 // lamp
    rr(430, 535, 330, 236, 26, '#F5F1EC'); rr(452, 560, 286, 186, 14, '#4A2F2C'); rr(462, 771, 34, 34, 6, '#CFC6BF'); rr(694, 771, 34, 34, 6, '#CFC6BF'); g.strokeStyle = '#5E3A2A'; g.lineWidth = 7; g.beginPath(); g.moveTo(430, 740); g.bezierCurveTo(360, 740, 380, 812, 300, 806); g.stroke();   // heater
    g.fillStyle = '#4B3340'; g.beginPath(); g.ellipse(905, 792, 92, 46, 0, 0, 7); g.fill(); g.beginPath(); g.arc(826, 772, 34, 0, 7); g.fill(); g.beginPath(); g.moveTo(800, 754); g.lineTo(803, 722); g.lineTo(824, 742); g.lineTo(846, 722); g.lineTo(852, 758); g.fill(); g.strokeStyle = '#4B3340'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(990, 800); g.quadraticCurveTo(1040, 836, 960, 836); g.lineTo(890, 834); g.stroke(); }   // cat, asleep
  const fold = (x0, w, dir) => { for (let i = 0; i < 6; i++) { rr(x0 + i * w / 6, 0, w / 6 + 2, 950, 0, i % 2 ? '#E98E5B' : '#D97A4B'); } };
  if (kind === 'heater') { fold(0, 150); fold(1000, 150); } else { fold(0, 380); fold(770, 380); }
  const F = '#F4F1F8'; rr(0, 0, 1150, 42, 0, F); rr(0, 908, 1150, 42, 0, F); rr(0, 0, 42, 950, 0, F); rr(1108, 0, 42, 950, 0, F); rr(558, 0, 30, kind === 'heater' ? 0 : 950, 0, F); if (kind === 'heater') rr(180, 0, 26, 950, 0, F);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; }
const ROOMS = win.filter(w => w.room).map(w => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), new THREE.MeshBasicMaterial({ map: room(w.hero ? 'heater' : 'curtain'), fog: false })); m.position.set(w.x, w.y, w.z + 0.03); TOWN.add(m); return { w, m }; });
const bars = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(HERO.w * 256 / 1150, HERO.h * 26 / 950), new THREE.MeshBasicMaterial({ fog: false })); m.position.set(HERO.x + (595 / 1150 - 0.5) * HERO.w, HERO.y + (0.5 - (600 + i * 53) / 950) * HERO.h, HERO.z + 0.08); TOWN.add(m); return m; });

// ---------- windows. Exactly PEAK of them light up, nearest to the first one first; the rest of the panes stay dark.
const N = win.length; 
const END = { el: 0.235, dist: 236, ly: 27, lz: -40 }, CAMZ = END.lz + Math.cos(END.el) * END.dist, across = w => w.x / (CAMZ - w.z);       // the final view, and where a window sits in it from left to right
// Only windows the viewer can see in the final view may light up, so the count on screen is the count in the picture.
{ const eye = V(0, END.ly + Math.sin(END.el) * END.dist, CAMZ), ray = new THREE.Raycaster(), solid = []; TOWN.updateMatrixWorld(true); TOWN.traverse(o => { if (o.isMesh && o.castShadow) solid.push(o); });
  win.forEach(w => { const p = V(w.x, w.y, w.z + 0.03), d = p.sub(eye), far = d.length() - 0.1; ray.set(eye, d.normalize()); ray.far = far; w.seen = ray.intersectObjects(solid, false).length === 0; }); }
win.forEach(w => { w.d = Math.hypot(w.x - HERO.x, (w.z - HERO.z) * 1.1) * (0.8 + 0.4 * rnd()) + (w.hero ? -99 : 0); w.pick = w.room ? -1 : w.seen ? rnd() : 9; });
if (win.filter(w => w.seen).length < PEAK) throw new Error('not enough visible windows');
const LIT = [...win].sort((a, b) => a.pick - b.pick).slice(0, PEAK).sort((a, b) => a.d - b.d);
const RISE0 = 3.4, RISE1 = 12.4, load = t => Math.max(1, Math.min(PEAK, Math.round(1 + (PEAK - 1) * (0.35 * clamp((t - RISE0) / (RISE1 - RISE0)) ** 1.6 + 0.65 * sstep((t - RISE0) / (RISE1 - RISE0))))));
{ let k = 0; for (let t = 0; t <= RISE1 + 0.02; t += 0.01) { const n = load(t); while (k < n) LIT[k++].on = t; } LIT[0].on = -9; }
const ORDERED = [...LIT].sort((a, b) => across(b) - across(a)); ORDERED.slice(0, SHORT).forEach((w, i) => { w.red = i / SHORT; });
const EDGE = (across(ORDERED[SHORT - 1]) + across(ORDERED[SHORT])) / 2 * (CAMZ - HERO.z);                 // where the uncovered part of the town begins
const pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ fog: false }), N); pane.frustumCulled = false; TOWN.add(pane);
const gt = document.createElement('canvas'); gt.width = gt.height = 64; { const g = gt.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,0.75)'); q.addColorStop(0.35, 'rgba(255,255,255,0.24)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gt), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N); halo.frustumCulled = false; halo.renderOrder = 5; TOWN.add(halo);
win.forEach((w, i) => { pane.setMatrixAt(i, m4.compose(V(w.x, w.y, w.z), q0, V(w.w, w.h, 1))); halo.setMatrixAt(i, m4.compose(V(w.x, w.y, w.z - 0.015), q0, V(w.w * (w.room ? 2.6 : 4.4), w.h * (w.room ? 2.8 : 4.0), 1))); });
const OFF = new THREE.Color('#39436F'), ON = new THREE.Color(WARM), ON2 = new THREE.Color('#FFAE45'), HOT = new THREE.Color(RED), FLASH = new THREE.Color('#FFF3D0'), BLACK = new THREE.Color(0), c1 = new THREE.Color(), c2 = new THREE.Color();
function windows(t, sweep) { win.forEach((w, i) => { const k = w.on === undefined ? 0 : clamp((t - w.on) / 0.3), r = w.red === undefined ? 0 : clamp((t - sweep - (1 - w.red) * 0.9) / 0.25);
    c1.copy(i % 3 ? ON : ON2).lerp(FLASH, 0.8 * k * (1 - clamp((t - (w.on ?? 0) - 0.15) / 0.7))).lerp(HOT, r); pane.setColorAt(i, c2.copy(OFF).lerp(c1, k)); halo.setColorAt(i, c2.copy(BLACK).lerp(c1, k * (w.room ? 0.62 : 0.8))); });
  ROOMS.forEach(({ w, m }) => m.material.color.copy(OFF).lerp(c1.set(WHITE), clamp((t - w.on) / 0.5)));
  pane.instanceColor.needsUpdate = halo.instanceColor.needsUpdate = true; }

// ---------- sky and air, drawn in 2D: stars, New Year fireworks far off, falling snow
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const FLAKES = [...Array(230)].map(() => ({ x: rnd() * W, y: rnd() * H, v: 60 + rnd() * 120, r: 1.2 + rnd() * 2.8 }));
const STARS = [...Array(120)].map(() => [rnd() * W, rnd() * 330, 0.8 + rnd() * 1.3, 0.25 + rnd() * 0.6]);
function snow(t, a) { ctx.save(); ctx.fillStyle = '#FFFFFF'; FLAKES.forEach(f => { const y = (f.y + t * f.v) % (H + 20) - 10, x = ((f.x - t * f.v * 0.28) % W + W) % W; ctx.globalAlpha = a * (0.35 + 0.13 * f.r); ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); }); ctx.restore(); }
function firework(t, t0, x, y, r, col) { const u = (t - t0) / 1.5; if (u <= 0 || u >= 1) return; const e = 1 - (1 - u) ** 3; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.globalAlpha = (1 - u) ** 1.2;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + x, q = r * (0.72 + 0.28 * Math.abs(Math.sin(i * 5.3 + y))), g = 34 * u * u, d0 = q * Math.max(0, e - 0.16), d1 = q * e; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0 + g); ctx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1 + g); ctx.stroke(); } ctx.restore(); }

// ---------- type: plain white on the night, no boxes; it arrives and then stays put
function line(s, x, y, size, t, t0, o = {}) { const { col = WHITE, w = 800, fam = 'Inter', align = 'left', t1 } = o, k = ease(t, t0, 0.45) * (t1 === undefined ? 1 : 1 - ease(t, t1, 0.3)); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = k; ctx.font = `${w} ${size}px ${fam}, Inter, sans-serif`; ctx.letterSpacing = `${size > 60 ? -0.025 * size : 0}px`; ctx.textAlign = align; ctx.fillStyle = col; ctx.shadowColor = 'rgba(16,20,52,0.55)'; ctx.shadowBlur = size * 0.25; ctx.fillText(s, x, y + size * 0.35 * (1 - ease(t, t0, 0.45))); ctx.restore(); }
function bracket(x0, x1, y, k, col) { if (k <= 0) return; const x = lerp(x0, x1, k); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0, y - 18); ctx.lineTo(x0, y); ctx.lineTo(x, y); if (k >= 1) ctx.lineTo(x, y - 18); ctx.stroke(); ctx.restore(); }

function gap(t, D, q) {
  const away = sstep((t - 4.5) / 6.6), night = sstep((t - 1) / 9), sweep = q[3] + 2.0;
  env({ ...ENV.dusk, top: mix('#2B3769', '#0E1433', night), mid: mix('#6A5F9C', '#232C60', night), hor: mix('#F0A583', '#5A5590', night), ground: null, sun: '#C9D2FF', si: lerp(1.5, 0.85, night), hi: lerp(1.5, 0.95, night), hsky: '#A9B8F0', hgr: '#8E8FC0' });
  scene.fog.near = lerp(60, 190, away); scene.fog.far = lerp(320, 620, away); TOWN.userData.ridges.forEach((m, i) => m.material.color.copy(m.userData.base).lerp(c1.set(i ? '#2C3468' : '#222A58'), night));
  // One move: back and up from the first window until the whole town is in frame, then still. Distance grows by a constant ratio, so the pace feels
  // even, and the point looked at follows the distance, so the window stays in the picture while the town opens around it.
  const D0 = 8.2, dist = Math.exp(lerp(Math.log(D0), Math.log(END.dist), away)), u = (dist - D0) / (END.dist - D0), el = lerp(0.02, END.el, sstep(away * 1.1)), lx = lerp(HERO.x - 1.9, 0, u), ly = lerp(HERO.y - 0.12, END.ly, u), lz = lerp(HERO.z, END.lz, u);
  aim(V(lerp(HERO.x, 0, u), lerp(3, 10, u), lerp(0, -45, u)), clamp(dist * 0.8, 14, 118), V(-0.55, 0.62, 0.56).normalize());
  windows(t, sweep); bars.forEach((b, i) => b.material.color.set(mix('#7A3B2A', '#FF7A24', ease(t, 0.7 + i * 0.22, 1.1))));
  C.camKeys(0, [{ t: 0, p: [lx, ly + Math.sin(el) * dist, lz + Math.cos(el) * dist], l: [lx, ly, lz], f: 34 }]); finish();
  const dark = sstep((t - 4.6) / 1.2) * (1 - 0.75 * sstep((t - 9.5) / 1.6)), g = ctx.createLinearGradient(0, 0, 0, 430); g.addColorStop(0, `rgba(14,18,48,${0.86 * dark})`); g.addColorStop(0.55, `rgba(14,18,48,${0.62 * dark})`); g.addColorStop(1, 'rgba(14,18,48,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 430);     // keeps the type readable while buildings pass behind it
  firework(t, q[2] + 1.3, 905, 190, 130, '#FFD27A'); firework(t, q[2] + 1.8, 600, 300, 100, '#9FC0FF'); firework(t, q[2] + 2.3, 1050, 260, 120, '#FF9B8A'); firework(t, q[2] + 2.9, 780, 240, 110, '#C6B3FF'); firework(t, q[2] + 3.3, 960, 150, 100, '#FFD27A');
  ctx.save(); ctx.fillStyle = '#FFFFFF'; STARS.forEach(([x, y, z, a]) => { ctx.globalAlpha = a * sstep((t - 10.2) / 1.2) * clamp((330 - y) / 120); ctx.beginPath(); ctx.arc(x, y * 0.72, z, 0, 7); ctx.fill(); }); ctx.restore();
  snow(t, 0.8);
  line('Demand keeps climbing', 96, 142, 64, t, q[0]); line('6,944 GWh in 2025, up about 5%', 98, 194, 34, t, q[0] + 0.9, { col: SOFT, w: 600 });
  line(`${load(t).toLocaleString('en-US')} MW`, 1826, 200, 164, t, q[1] + 2.4, { fam: 'InterNum', align: 'right' });
  line('Each lit window is one megawatt', 1824, 256, 34, t, q[1] + 2.8, { col: WARM, w: 600, align: 'right', t1: RISE1 + 0.1 }); line('Record peak, 31 December 2025', 1824, 256, 34, t, RISE1 + 0.35, { col: WARM, w: 600, align: 'right' });
  if (t > q[3]) { const y = 958, left = proj(V(-HALF, 0, HERO.z)).x, right = proj(V(HALF, 0, HERO.z)).x, mid = proj(V(EDGE, 0, HERO.z)).x, k = sstep((t - q[3] - 0.3) / 1.5);
    bracket(left, mid - 14, y, k, WARM); bracket(mid + 14, right, y, sstep((t - sweep) / 1.0), RED);
    line('about 1,261 MW', left, y + 74, 60, t, q[3] + 1.0, { col: WARM }); line('all the working plants', left + 484, y + 73, 34, t, q[3] + 1.3, { w: 600 });
    line('at least 363 MW short', right, y + 74, 54, t, sweep + 0.6, { col: '#FF7A6E', align: 'right' }); }
  wipe(t, D, false, false);
}
window.town = { win, TOWN, camera, THREE };      // for tests
play(['gap'], CUES, { gap }, { motion: 'smooth', transition: 'bands', wipe: false });
