"""Sound for the kinetic demo. m.reel() reads the shots and slams from film.js, so nothing is timed by hand here."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from synth import *
m = Mix("kinetic-demo", fps=30, kit="digital"); m.music("tech", bpm=120, energy=[0.6, 0.85, 1.0]); m.reel(); m.write()
