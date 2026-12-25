"""Check a film for text that drifts, a camera that sways or overshoots, and strips along the frame edge.
Usage: python3 tools/check.py <film> [scene ...] [--style toon] [--fps 24]
Text and camera are read from the film's own code, so this runs before any render. Every frame is stepped through, but the 3D picture
is not drawn, which keeps it fast. The edge check needs pixels: it reads the finished mp4 in films/<film>/out, or the rendered scenes.
Exit code 1 if anything fails. The rules are in docs/api.md, "Keeping the picture steady"."""
import sys, os, subprocess, argparse
import numpy as np
from playwright.sync_api import sync_playwright
from _browser import serve, launch, open_film
from _timeline import timeline, film_dir

SLOW, HELD = 2.0, 0.5        # text moving less than SLOW px a frame for longer than HELD seconds reads as wobble, not as a move

# Logs where every piece of text lands on the frame. Text on a canvas of another size (a laptop screen inside a 3D scene) is skipped.
SPY = """() => { const log = window.__text = [], P = CanvasRenderingContext2D.prototype, draw = P.fillText, seen = new Map();
  P.fillText = function (s, x, y, ...r) { const c = this.canvas, o = document.getElementById('out');
    if (c.width === o.width && c.height === o.height && this.globalAlpha > 0.3 && String(s).trim()) {
      const key = this.font + this.letterSpacing + s; let w = seen.get(key); if (w === undefined) seen.set(key, w = this.measureText(s).width);
      const m = this.getTransform(), x0 = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' || this.textAlign === 'end' ? x - w : x;
      const at = (u, v) => [m.a * u + m.c * v + m.e, m.b * u + m.d * v + m.f], a = at(x0, y), b = at(x0 + w, y);
      if (Math.max(a[0], b[0]) > 0 && Math.min(a[0], b[0]) < o.width && a[1] > 0 && a[1] < o.height + 40) log.push([String(s), ...a, ...b]); }
    return draw.call(this, s, x, y, ...r); }; }"""
# Steps through one scene and returns the text and camera of every frame. three.js still updates its matrices, but draws nothing.
STEP = """async ([i, times, three]) => { let core = null; if (three) { core = await import('/engine/core.js'); core.renderer.render = (s, c) => { s.updateMatrixWorld(); c.updateMatrixWorld(); }; }
  return times.map(t => { window.__text.length = 0; window.frame(i, t, true); const c = core && core.camera; let cam = null;
    if (c) { const d = new core.THREE.Vector3(); c.getWorldDirection(d); cam = [...c.position.toArray(), ...d.toArray(), c.projectionMatrix.elements[5]]; }
    return [window.__text.slice(), cam]; }); }"""

def drifting(frames, fps):
    """Runs of slow movement per piece of text: {text: [(start, end, pixels moved)]}. When nearly all the text on screen moves together
    it is the camera travelling over a flat board, which is a choice and not a fault; those moments are returned separately."""
    live, found, flags = {}, {}, {}
    def close(k, f):
        a, tot = live[k][1:]
        if a is not None and (f - a) / fps > HELD: found.setdefault(k[0], []).append((a / fps, f / fps, tot))
    for f, (texts, _) in enumerate(frames):
        now, count = {}, {}
        for s, *p in texts:
            n = count[s] = count.get(s, 0) + 1; k = (s, n); p = np.array(p); last = live.get(k)
            if last is None: now[k] = [p, None, 0.0]; continue
            d = float(np.abs(p - last[0]).max())
            if 0.02 < d < SLOW: now[k] = [p, last[1] if last[1] is not None else f - 1, last[2] + d]
            else: close(k, f - 1); now[k] = [p, None, 0.0]
        for k in live:
            if k not in now: close(k, f - 1)
        slow = sum(v[1] is not None for v in now.values()); flags[f] = len(now) >= 3 and slow >= 0.8 * len(now)
        live = now
    for k in list(live): close(k, len(frames) - 1)
    together = [f for f in flags if flags[f]]; faults = {}
    for text, runs in found.items():
        keep = [r for r in runs if sum(flags[f] for f in range(int(r[0] * fps + 1.5), int(r[1] * fps))) < 0.5 * (r[1] - r[0]) * fps]
        if keep: faults[text] = keep
    return faults, ((together[0] / fps, together[-1] / fps) if len(together) > HELD * fps and len(faults) < len(found) else None)

def camera(frames, fps):
    """Sway: three or more turns back and forth. Overshoot: a quick, small step back at the end of a move."""
    C = np.array([c for _, c in frames]) if frames and frames[0][1] else None
    if C is None or len(C) < 3: return []
    V = np.diff(C, axis=0); legs, out = [], []
    move = np.linalg.norm(V[:, :3], axis=1); typical = np.median(move[move > 1e-6]) if (move > 1e-6).any() else 0
    cut = lambda i: move[i] > max(30 * typical, 25)                # a cut to another place, not a move
    for i in range(len(V)):                                         # split the path into legs that keep one direction
        if move[i] < 1e-6 or cut(i): legs.append(None); continue
        if legs and legs[-1] and np.dot(V[i, :3], legs[-1]['v']) > 0: L = legs[-1]; L['b'] = i + 1; L['len'] += move[i]; L['v'] = 0.8 * L['v'] + V[i, :3]
        else: legs.append(dict(a=i, b=i + 1, len=move[i], v=V[i, :3].copy()))
    run = []
    for L in legs + [None]:
        if L is None:
            for k in range(len(run) - 3):                           # a tour between stops also turns, but its legs differ in length; a sway repeats itself
                w = [r['len'] for r in run[k:k + 4]]
                if max(w) < 2.5 * min(w): out.append(f"camera sways back and forth from {run[k]['a'] / fps:.1f}s"); break
            run = []; continue
        if run and L['len'] < 0.12 * run[-1]['len'] and (L['b'] - L['a']) < 0.8 * (run[-1]['b'] - run[-1]['a']): out.append(f"camera overshoots its target at {L['a'] / fps:.1f}s and comes back")
        run.append(L)
    return out

def edges(path):
    """A thin, even strip along one edge that differs from the picture just inside it: a full-frame layer that was moved or scaled short."""
    fps = 8
    pw, ph = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout.strip().split(',')[:2])
    W, H = pw // 2, ph // 2; ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'fps={fps},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE); hits, n = {}, 0
    while len(b := ff.stdout.read(W * H * 3)) == W * H * 3:
        im = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.int16)
        for side, a, c in (('top', im[:2, 8:-8], im[6:8, 8:-8]), ('bottom', im[-2:, 8:-8], im[-8:-6, 8:-8]), ('left', im[8:-8, :2], im[8:-8, 6:8]), ('right', im[8:-8, -2:], im[8:-8, -8:-6])):
            a, c = a.reshape(-1, 3), c.reshape(-1, 3)
            if a.std(0).max() < 6 and np.abs(a.mean(0) - c.mean(0)).max() > 10: hits.setdefault(side, []).append(n)
        n += 1
    out = []
    for side, f in hits.items():
        for r in np.split(np.array(f), np.where(np.diff(f) > 1)[0] + 1):
            if len(r) >= 3: out.append(f'{side} edge strip {r[0] / fps:.1f}-{r[-1] / fps:.1f}s')       # shorter ones are transitions passing by
    return out

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('film'); ap.add_argument('scenes', nargs='*'); ap.add_argument('--style', default='toon'); ap.add_argument('--fps', type=int, default=24); ap.add_argument('--motion')
    a = ap.parse_args(); port = serve(); bad = 0
    with sync_playwright() as p:
        b = launch(p); pg = open_film(b, port, a.film, a.style, verbose=False, extra=f'&motion={a.motion}' if a.motion else ''); pg.evaluate(SPY); info = pg.evaluate('window.info')
        three = pg.evaluate("performance.getEntriesByType('resource').some(r => r.name.endsWith('/engine/core.js'))")
        if a.scenes and set(a.scenes) - {s['n'] for s in info}: raise SystemExit(f"No such scene in {a.film}. Scenes: {', '.join(s['n'] for s in info)}")
        for i, s in enumerate(info):
            if a.scenes and s['n'] not in a.scenes: continue
            frames = pg.evaluate(STEP, [i, [f / a.fps for f in range(int(s['D'] * a.fps))], three]); lines = camera(frames, a.fps); faults, travel = drifting(frames, a.fps)
            for text, runs in faults.items(): lines.append(f'text drifts "{text[:44]}"  ' + ', '.join(f'{x:.1f}-{y:.1f}s ({px:.0f} px)' for x, y, px in runs))
            print(f"{s['n']:12} {'steady' if not lines else ''}{f'  (note: slow camera move with text on screen, {travel[0]:.1f}-{travel[1]:.1f}s)' if travel else ''}"); [print('   ', l) for l in lines]; bad += len(lines)
        b.close()
    out = os.path.join(film_dir(a.film), 'out'); final = os.path.join(out, a.film + '.mp4')
    vids = [final] if os.path.exists(final) and not a.scenes else [v for t in timeline(a.film, a.fps)[0] if (not a.scenes or t['n'] in a.scenes) and os.path.exists(v := os.path.join(out, t['n'] + '.mp4'))]
    for v in vids: lines = edges(v); print(f"{os.path.basename(v):12} {'edges clean' if not lines else ''}"); [print('   ', l) for l in lines]; bad += len(lines)
    if not vids: print('edges        not checked: nothing rendered yet')
    print(f'{bad} problem(s) found' if bad else 'all clear'); sys.exit(1 if bad else 0)
