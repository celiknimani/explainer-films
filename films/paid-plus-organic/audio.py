"""Music and sound for paid-plus-organic: a soft knock every time the ball in the panel the narration is on lands,
a coin on every "+ $", and a bell when a flag goes up. Landing times come from hops.json, at the pace set in film.js."""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from synth import *
here = os.path.dirname(os.path.abspath(__file__)); H = json.load(open(os.path.join(here, "hops.json")))
m = Mix("paid-plus-organic", fps=30, kit="wood")
m.music("warm", level=0.75, bpm=92, energy=dict(intro=0.35, race=0.75, outro=0.6))
q = m.q("intro")
for i, t in enumerate((q[0] + 0.1, q[0] + 1.0, q[0] + 2.1)): m.ev("intro", t, pop_(420 + 60 * i, 700 + 80 * i, 0.3))
x, T0, T1 = 0, q[1] + 0.2, q[1] + 2.6                                  # the little demo ball in the intro
for w, h, k in [[170, 120, 0], [140, 66, 0], [116, 34, 0], [96, 16, 0], [80, 6, 0]]: x += w; m.ev("intro", T0 + x / 940 * (T1 - T0), tick(0.12 + h / 600, 700), 0.2 + x / 1200)
D = m.cues["race"]["D"] if hasattr(m, "cues") else None
q = m.q("race"); R0, R1 = 0.9, (D or 17.1) - 1.4
phase = lambda t: 0 if t < q[1] else 1 if t < q[2] else 2
for i, name in enumerate(("paid", "organic", "both")):
    x, flagged = 0, False
    for w, h, k in H[name]:
        t = R0 + x / H["width"] * (R1 - R0)
        if k and name == "paid": m.ev("race", t, bell(midi(79), 0.5, 0.12), 0.3)
        top = R0 + (x + w / 2) / H["width"] * (R1 - R0); x += w
        if h > 0 and (phase(t) == i if t < q[3] else name == "both"): m.ev("race", R0 + x / H["width"] * (R1 - R0), tick(0.10 + min(h, 300) / 1400, 520 + 300 * i), 0.15 + 0.7 * x / H["width"])
        if not flagged and h >= H["goal"] and name != "paid": flagged = True; m.ev("race", top, bell(midi(84 + 3 * i), 1.1, 0.18), 0.6)
q = m.q("outro"); m.ev("outro", q[0] + 0.3, pop_(480, 900, 0.35)); m.ev("outro", q[2] + 0.5, pop_(520, 940, 0.45)); m.ev("outro", q[2] + 0.55, bell(midi(88), 1.8, 0.2))
m.write()
