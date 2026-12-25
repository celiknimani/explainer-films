"""Sound for the rebuilt winter-peak scene: the music of kosovo-electricity, effects on the cues of film.js."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from synth import *
m = Mix("kosovo-gap", kit="soft"); m.music("warm", seed="kosovo-electricity"); q = m.q("gap"); s = "gap"
for i in range(3): m.ev(s, 0.8 + i * 0.22, tick(0.16, 700 + 120 * i))                                   # the heater comes on
m.ev(s, 4.3, whoosh(3.2, 0.3, 250, 2200)); m.ev(s, q[1] + 2.4, pop_())                                  # pulling away from the window
for i in range(110):                                                                                    # windows lighting, denser as the town fills
    u = i / 110; m.ev(s, 3.6 + 8.6 * u ** 0.75, tick(0.07 + 0.05 * u, 1500 + int(rng.integers(0, 1500))), 0.15 + 0.7 * rng.random())
for i, d in enumerate((1.3, 1.8, 2.3, 2.9, 3.3)): m.ev(s, q[2] + d, thud(0.22), 0.4 + 0.08 * i)        # fireworks, far off
m.ev(s, 9.4, riser(3.0, 0.3)); m.ev(s, 12.4, thud(0.9)); m.ev(s, 12.75, pop_())                          # the record
m.ev(s, q[3] + 0.3, whoosh(1.4, 0.28)); m.ev(s, q[3] + 1.0, pop_()); m.ev(s, q[3] + 2.0, buzz(0.28)); m.ev(s, q[3] + 2.0, whoosh(1.1, 0.3, 200, 1500)); m.ev(s, q[3] + 2.6, thud(0.7))
m.write()
