"""VIZOR CORE strip: the glass core floating above a desk emitter, voice wings either side. Emissive, built on black."""
import sys, os, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, '/home/claude/strip'); from voice import env
SRC, OUT = '/home/claude/strip/frames', '/home/claude/strip/out'; os.makedirs(OUT, exist_ok=True)
W, H, FPS, N = 1920, 480, 30, 469
CX, BASE = W // 2, 236
RED = np.array([58, 74, 224], np.float32) / 255     # BGR
WHITE = np.array([238, 236, 232], np.float32) / 255
fB = ImageFont.truetype('/home/claude/strip/Bourgeois-Bold.ttf', 17); fM = ImageFont.truetype('/home/claude/strip/Bourgeois-Medium.ttf', 14)
def lin(t, a, b): return min(1.0, max(0.0, (t - a) / (b - a)))
def txt(img, s, x, y, font, col, spacing=3, anchor='la'):
    d = ImageDraw.Draw(img); xx = x
    if anchor == 'ra': xx = x - sum(d.textlength(ch, font=font) + spacing for ch in s) + spacing
    for ch in s: d.text((xx, y), ch, font=font, fill=col); xx += d.textlength(ch, font=font) + spacing
NB, GAP = 54, 8
def frame(i):
    t = i / FPS
    fx = np.zeros((H, W, 3), np.float32)                                        # graphics layer (gets the glow)
    # projection cone + emitter
    ca = lin(t, 0.0, 0.8) * (1 - lin(t, 15.2, 15.6))
    if ca > 0:
        ys = np.arange(H, dtype=np.float32)[:, None]; xs = np.arange(W, dtype=np.float32)[None, :]
        u = np.clip((468 - ys) / 420, 0, 1); half = 40 + u * 330
        inside = np.clip(1 - np.abs(xs - CX) / half, 0, 1) ** 1.6
        cone = inside * (1 - u) ** 1.4 * 0.16 * ca
        streak = 0.5 + 0.5 * np.sin((xs - CX) * 0.09 + 0.3 * np.sin(xs * 0.013)) ** 8
        fx += (cone * (0.75 + 0.25 * streak))[..., None] * (RED * 0.6 + WHITE * 0.4)
        cv2.ellipse(fx, (CX, 468), (int(80 + 20 * ca), 9), 0, 0, 360, tuple(float(c) * 0.9 * ca for c in WHITE), -1, cv2.LINE_AA)
        cv2.ellipse(fx, (CX, 468), (150, 13), 0, 0, 360, tuple(float(c) * 0.8 * ca for c in RED), 2, cv2.LINE_AA)
    # voice wings: newest sound at the core, older sound further out; mirrored about the baseline
    wa = 1 - lin(t, 15.2, 15.6); grow = lin(t, 1.0, 2.0)
    if wa > 0 and grow > 0:
        for side in (-1, 1):
            x0 = CX + side * 372
            cv2.line(fx, (x0, BASE), (int(x0 + side * (NB * GAP) * grow), BASE), tuple(float(c) * 0.35 * wa for c in WHITE), 1, cv2.LINE_AA)
            for k in range(int(NB * grow)):
                e = env(t - k * 0.035); far = k / NB
                h = 3 + e * 118 * (1 - 0.55 * far)
                col = RED * (1 - far) + WHITE * far * 0.8
                a = (0.35 + 0.65 * (1 - far) ** 0.7) * wa * (0.45 + 0.55 * min(1.0, e * 2 + 0.25))
                x = int(x0 + side * k * GAP)
                cv2.rectangle(fx, (x - 1, int(BASE - h)), (x + 1, int(BASE + h)), tuple(float(c) * a for c in col), -1)
            # end brackets
            xe = int(x0 + side * NB * GAP * grow)
            for dy in (-40, 40):
                cv2.line(fx, (xe, BASE + dy), (xe - side * 12, BASE + dy), tuple(float(c) * 0.6 * wa for c in WHITE), 1, cv2.LINE_AA)
            cv2.line(fx, (xe, BASE - 40), (xe, BASE + 40), tuple(float(c) * 0.6 * wa for c in WHITE), 1, cv2.LINE_AA)
    glow = cv2.GaussianBlur(fx, (0, 0), 9) * 1.4 + cv2.GaussianBlur(fx, (0, 0), 26) * 0.9
    out = fx + glow
    # the core
    core = cv2.imread(os.path.join(SRC, '%04d.png' % i), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    al = core[:, :, 3:4]; rgb = core[:, :, :3] * al
    s = 470 / core.shape[0]; cw, chh = int(core.shape[1] * s), int(core.shape[0] * s)
    rgb = cv2.resize(rgb, (cw, chh), interpolation=cv2.INTER_AREA); y0 = -12; xx0 = CX - cw // 2
    # the core's canvas carries a faint haze from its bloom: take its level off (measured on the frame border) and feather the edges
    border = np.concatenate([rgb[:12].reshape(-1, 3), rgb[-12:].reshape(-1, 3), rgb[:, :12].reshape(-1, 3), rgb[:, -12:].reshape(-1, 3)])
    floor = np.percentile(border.max(axis=1), 90) + 0.004
    rgb = np.clip((rgb - floor) / max(1e-3, 1 - floor), 0, None)
    yy = np.linspace(0, 1, chh)[:, None]; xx = np.linspace(0, 1, cw)[None, :]
    fe = lambda v, m: np.clip(np.minimum(v, 1 - v) / m, 0, 1)
    mask = (fe(xx, 0.16) * fe(yy, 0.12)) ** 1.5
    rgb = rgb * mask[..., None]
    ys0, ys1 = max(0, y0), min(H, y0 + chh)
    out[ys0:ys1, xx0:xx0 + cw] += rgb[ys0 - y0:ys1 - y0] * (1 - lin(t, 15.2, 15.6))
    img = Image.fromarray(np.clip(out[:, :, ::-1] * 255, 0, 255).astype(np.uint8))
    # labels (after the glow so they stay crisp)
    la = lin(t, 1.6, 2.2) * (1 - lin(t, 15.2, 15.6))
    if la > 0:
        c1 = tuple(int(v * la) for v in (224, 74, 58)); c2 = tuple(int(v * la) for v in (200, 205, 210)); c3 = tuple(int(v * la) for v in (130, 136, 142))
        lx = CX - 372 - NB * GAP; rx = CX + 372 + NB * GAP
        txt(img, 'VOICE LINK', lx, BASE - 78, fB, c1); txt(img, 'VIZOR // CORE ONLINE', lx, BASE + 52, fM, c2)
        txt(img, '48 KHZ', rx, BASE - 78, fB, c1, anchor='ra')
        tc = '%02d:%02d:%02d' % (int(t // 60), int(t % 60), int((t * 30) % 30))
        txt(img, 'T+ ' + tc, rx, BASE + 52, fM, c3, anchor='ra')
        lv = env(t); d = ImageDraw.Draw(img)
        for k in range(10):                                                     # level dots under the right label
            on = k < int(lv * 10 + 0.5); d.rectangle([rx - 10 - k * 9, BASE + 76, rx - 4 - k * 9, BASE + 80], fill=c1 if on else c3)
    return img
a, b = int(sys.argv[1]), int(sys.argv[2])
for i in range(a, min(b, N)): frame(i).save(os.path.join(OUT, '%04d.png' % i), compress_level=2)
print('composed', a, min(b, N))
