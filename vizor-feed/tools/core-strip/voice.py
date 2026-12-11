"""The narration's stand-in envelope: five phrases, ~5 syllables a second, short pauses. Deterministic."""
import math
PHRASES = [(3.0, 5.4), (6.2, 8.6), (9.6, 12.2), (13.0, 15.0)]
def h(n):
    x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def env(t):
    for a, b in PHRASES:
        if a <= t <= b:
            u = (t - a) / (b - a); shape = math.sin(math.pi * u) ** 0.35
            syl = abs(math.sin(t * 15.5 + math.sin(t * 3.1) * 2)) ** 0.6
            return max(0.0, min(1.0, shape * syl * (0.75 + 0.35 * h(int(t * 30)))))
    return 0.0
