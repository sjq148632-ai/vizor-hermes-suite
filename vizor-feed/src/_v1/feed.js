/* VIZOR FEED v2 — the incoming-feed panel of Advanced Warfare, rebuilt shot by shot, in VIZOR's look.
   Two layers:
   · the PLANE: a 1600x1100 2D canvas holding everything that lies on the panel (glass/frost, streaks, rail, top bar, logo,
     city, labels, card). Drawn by drawPlane(t).
   · the SCENE: the plane is a real quad in 3D, hinged on the panel's left edge, rendered with WebGL (perspective-correct);
     the wireframe (outline + spokes to one vertex), corner dots and the floating INCOMING FEED / END OF TRANSMISSION lines are
     projected with the same camera and drawn on top. compose(out, t, rig) writes one finished frame.
   Every frame is a function of t, so preview and export are identical. */
var VizorFeed = (function () {
  'use strict';
  var PW = 1600, PH = 1100, X0 = 200, Y0 = 150, W = 1200, H = 840, DUR = 17.2, D = 2000;
  var RED = '#e04a3a', LRED = '#B81D24', INK = '#141619', CH = '#474c53';
  var FONT = '"VIZOR UI","Bourgeois","Segoe UI",sans-serif';
  /* the user's own logo (assets/logo/vizor-logo-light.svg) and mark (vizor-mark-light.svg) */
  var LOGO = { w: 3074, h: 588,
    ink: 'M784,22 L784,566 L910,566 L910,118 L1430,118 L1033,466 L1033,566 L2226,566 A114,114 0 0 0 2340,452 L2340,136 A114,114 0 0 0 2226,22 L1774,22 A104,104 0 0 0 1670,126 L1670,392 L1796,392 L1796,118 L2214,118 L2214,466 L1200,466 L1618,118 L1618,22 Z M20,22 L335,566 L422,566 L721,22 L596,22 L385,417 L164,22 Z M2409,22 L2409,566 L2535,566 L2535,358 L2653,358 L2874,566 L3054,566 L2804,358 L2894,358 A104,104 0 0 0 2998,254 L2998,126 A104,104 0 0 0 2894,22 Z M2535,118 L2844,118 A32,32 0 0 1 2876,150 L2876,234 A32,32 0 0 1 2844,266 L2535,266 Z',
    red: 'M2594,444 L2594,566 L2782,566 L2654,444 Z M1592,221 L1361,407 L1592,407 Z M203,32 L384,357 L557,32 L384,136 Z' };
  var MARK = { ink: 'M34,112 L340,656 L428,656 L734,112 L600,112 L384,506 L168,112 Z', red: 'M211,122 L384,438 L557,122 L384,226 Z' };
  var TXT = { feed: 'INCOMING FEED', place: 'HANGZHOU // BINJIANG', target: 'TARGET', sub: 'CORE NODE', card: 'VIZOR // GLASS CORE', end: 'END OF TRANSMISSION' };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lin(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eo(u) { return 1 - Math.pow(1 - u, 3); }
  function ei(u) { return u * u * u; }
  function eio(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function flick(t, a, b, s) { if (t < a) return 0; if (t >= b) return 1; return hash(Math.floor((t - a) * 30) + (s || 0)) < 0.3 + 0.7 * lin(t, a, b) ? 1 : 0.12; }
  var GLY = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#';
  function decode(s, u, seed) {
    var out = '', n = s.length;
    for (var i = 0; i < n; i++) { var c = s[i]; if (c === ' ') { out += ' '; continue; } var at = i / n * 0.7; out += u >= at + 0.3 ? c : u >= at ? GLY[Math.floor(hash(i * 13 + Math.floor(u * 40) + (seed || 0)) * GLY.length)] : ''; }
    return out;
  }
  function text(g, s, x, y, size, col, o) {
    o = o || {}; g.font = (o.w || 600) + ' ' + size + 'px ' + FONT; g.fillStyle = col; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = (o.ls == null ? 0.16 : o.ls) * size + 'px';
    g.fillText(s, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  function mix(a, b, u) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    return 'rgb(' + (((A >> 16) + ((B >> 16) - (A >> 16)) * u) | 0) + ',' + (((A >> 8 & 255) + ((B >> 8 & 255) - (A >> 8 & 255)) * u) | 0) + ',' + (((A & 255) + ((B & 255) - (A & 255)) * u) | 0) + ')';
  }
  var P2 = typeof Path2D !== 'undefined';
  var LP = P2 ? { ink: new Path2D(LOGO.ink), red: new Path2D(LOGO.red) } : null, MP = P2 ? { ink: new Path2D(MARK.ink), red: new Path2D(MARK.red) } : null;
  function mark(g, x, y, size, a) {
    if (!MP) return; g.save(); g.globalAlpha *= a == null ? 1 : a; g.translate(x - size / 2, y - size / 2 - size * .05); g.scale(size / 768, size / 768);
    g.fillStyle = INK; g.fill(MP.ink); g.fillStyle = LRED; g.fill(MP.red); g.restore();
  }

  /* ============ timeline (seconds), read off the reference frame by frame ============ */
  var TL = {
    label: [0.55, 0.95],      /* INCOMING FEED appears on its own */
    seed: [1.0, 1.24],        /* a folded wire chevron opens at the label */
    edge: [1.24, 1.62],       /* the wire stretches into the panel seen edge-on at its hinge */
    swing: [1.62, 1.86],      /* the panel swings open on its left hinge, as clear glass */
    glass: [1.86, 2.08],      /* clear glass, light streaks along the edges */
    frost: [2.06, 2.42],      /* frost ramps to bright white */
    rail: [2.1, 2.5],
    logo: [2.55, 3.3], logoOut: [3.95, 4.2], markUp: [4.25, 4.55],
    city: [4.9, 5.7], place: [5.4, 6.1], swoop: [7.4, 8.9],
    chip: [8.9, 9.5], subL: [10.1, 10.6], card: [10.4, 10.8], cardImg: [11.0, 11.5],
    wash: [14.7, 15.0],       /* content washes out with streaks, back to clear glass */
    endT: [15.35, 15.6],      /* END OF TRANSMISSION */
    fold: [15.75, 16.15],     /* corners collapse into the vertex at the text */
    linger: [16.1, 17.0]      /* a faint outline and the text linger, then go */
  };

  /* ============ the city ============ */
  var CITY = (function () {
    var R = rng(20261208), B = [], LOT = 10, ST = 3.4, N = 8;
    for (var i = -N; i <= N; i++) for (var j = -N; j <= N; j++) {
      var cx = i * (LOT + ST), cz = j * (LOT + ST), d = Math.hypot(i * 0.9, j);
      if (d > N + 0.3 || (Math.abs(i) === 3 && j > -2 && j < 2)) continue;
      var parts = R() < 0.3 ? 1 : R() < 0.55 ? 2 : 4, down = Math.max(0, 1 - d / 5.5);
      for (var p = 0; p < parts; p++) {
        var w = parts === 4 ? LOT / 2 - 0.6 : LOT, dd = parts === 1 ? LOT : LOT / 2 - 0.6;
        var ox = parts === 4 ? (p % 2 ? 1 : -1) * (LOT / 4 + 0.3) : 0, oz = parts >= 2 ? (p < (parts === 2 ? 1 : 2) ? -1 : 1) * (LOT / 4 + 0.3) : 0;
        var ins = 0.4 + R() * 0.9, h = 2 + R() * 5 + Math.pow(R(), 1.6) * 62 * down + 10 * down;
        B.push({ x0: cx + ox - w / 2 + ins, x1: cx + ox + w / 2 - ins, z0: cz + oz - dd / 2 + ins, z1: cz + oz + dd / 2 - ins, h: h, d: d, r: R(), tgt: false });
      }
    }
    var tgt = B.filter(function (b) { var mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2; return Math.abs(mx - 2 * (LOT + ST)) < 6 && Math.abs(mz - (LOT + ST)) < 6; });
    tgt.forEach(function (b) { b.tgt = true; b.h = Math.min(b.h, 14); });
    var s = LOT / 2 + ST / 2, T = tgt[0] || B[0];
    var route = [[-5 * (LOT + ST) - s, 6 * (LOT + ST)], [-5 * (LOT + ST) - s, 3 * (LOT + ST) - s], [-(LOT + ST) - s, 3 * (LOT + ST) - s], [-(LOT + ST) - s, 2 * (LOT + ST) - s], [2 * (LOT + ST) - s, 2 * (LOT + ST) - s], [2 * (LOT + ST) - s, (LOT + ST) + s]];
    return { B: B, T: T, route: route, LOT: LOT, ST: ST };
  })();
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  /* the camera: far and low in white fog, a slow approach, then the swoop to an oblique top-down view */
  function cityCam(t) {
    var a = eio(lin(t, 4.9, 7.4)), b = eio(lin(t, TL.swoop[0], TL.swoop[1])), c = lin(t, TL.swoop[1], 15);
    var yaw = (34 - 14 * a - 46 * b - 6 * c) * Math.PI / 180, pitch = (9 + 9 * a + 46 * b + 4 * c) * Math.PI / 180, dist = 420 - 120 * a - 120 * b - 12 * c;
    var tg = [10 * b, 6 - 6 * b, 6 * b + 3 * c];
    var C = [tg[0] + dist * Math.cos(pitch) * Math.sin(yaw), tg[1] + dist * Math.sin(pitch), tg[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    var F = norm(sub(tg, C)), Rr = norm(cross(F, [0, 1, 0])), U = cross(Rr, F), mu = eio(lin(t, TL.card[0] - 0.3, TL.card[1] + 0.2));
    return { C: C, F: F, R: Rr, U: U, f: 1150, cx: X0 + W * (0.5 - 0.17 * mu), cy: Y0 + H * (0.5 + 0.06 * (1 - b)), fog: [dist * 0.55, dist * 1.9] };
  }
  function cproj(c, p) { var v = sub(p, c.C), z = Math.max(1, dot(v, c.F)); return [c.cx + c.f * dot(v, c.R) / z, c.cy - c.f * dot(v, c.U) / z, z]; }
  function poly(g, p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
  function drawCity(g, t, A) {
    if (A <= 0) return;
    var c = cityCam(t), i, fogF = function (z) { return clamp((z - c.fog[0]) / (c.fog[1] - c.fog[0]), 0, 1); };
    var reveal = lin(t, TL.city[0] - 0.1, TL.city[1] + 0.2);
    g.save(); g.beginPath(); g.rect(X0 + 2, Y0 + 62, W - 4, H - 64); g.clip(); g.globalAlpha = A;
    var L = CITY.LOT + CITY.ST, E = 14 * L;
    g.lineWidth = 1;
    for (i = -14; i <= 14; i++) {
      var k = (i + 0.5) * L;
      [[[k, 0, -E], [k, 0, E]], [[-E, 0, k], [E, 0, k]]].forEach(function (ln) {
        for (var s = 0; s < 8; s++) {
          var p0 = [ln[0][0] + (ln[1][0] - ln[0][0]) * s / 8, 0, ln[0][2] + (ln[1][2] - ln[0][2]) * s / 8], p1 = [ln[0][0] + (ln[1][0] - ln[0][0]) * (s + 1) / 8, 0, ln[0][2] + (ln[1][2] - ln[0][2]) * (s + 1) / 8];
          var a0 = cproj(c, p0), a1 = cproj(c, p1);
          if (a0[2] < 3 || a1[2] < 3) continue;
          g.strokeStyle = 'rgba(71,76,83,' + (0.16 * (1 - fogF((a0[2] + a1[2]) / 2)) * reveal) + ')';
          g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke();
        }
      });
    }
    var list = CITY.B.map(function (b) { var m = [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]; return { b: b, z: dot(sub(m, c.C), c.F) }; });
    list.sort(function (p, q) { return q.z - p.z; });
    var pulse = 0.5 + 0.5 * Math.sin(t * 5);
    list.forEach(function (o) {
      var b = o.b, st = TL.city[0] - 0.05 + b.d * 0.2 + b.r * 0.45, u = eo(lin(t, st, st + 0.9)), h = Math.max(0.05, b.h * u);
      if (u <= 0 || o.z < 3) return;
      var f = fogF(o.z), vis = 1 - f * 0.92, hot = b.tgt ? lin(t, TL.chip[0] - 0.2, TL.chip[0] + 0.3) : 0;
      var P = function (x, y, z) { return cproj(c, [x, y, z]); };
      var v = [P(b.x0, 0, b.z0), P(b.x1, 0, b.z0), P(b.x1, 0, b.z1), P(b.x0, 0, b.z1), P(b.x0, h, b.z0), P(b.x1, h, b.z0), P(b.x1, h, b.z1), P(b.x0, h, b.z1)];
      var mid = [(b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2];
      [[0, 1, 5, 4, [0, 0, -1], '#dde2e6'], [1, 2, 6, 5, [1, 0, 0], '#c9cfd5'], [2, 3, 7, 6, [0, 0, 1], '#dde2e6'], [3, 0, 4, 7, [-1, 0, 0], '#c9cfd5']].forEach(function (fc) {
        var cc = [mid[0] + fc[4][0] * (b.x1 - b.x0) / 2, mid[1], mid[2] + fc[4][2] * (b.z1 - b.z0) / 2];
        if (dot(fc[4], sub(c.C, cc)) <= 0) return;
        g.fillStyle = hot ? mix(fc[5], '#b8392c', hot * (0.8 + 0.2 * pulse)) : mix(fc[5], '#f6f8f9', f * 0.88);
        poly(g, [v[fc[0]], v[fc[1]], v[fc[2]], v[fc[3]]]); g.fill();
        g.strokeStyle = 'rgba(71,76,83,' + (0.4 * vis) + ')'; g.lineWidth = 0.9; g.stroke();
      });
      g.fillStyle = hot ? mix('#fbfcfc', RED, hot * (0.8 + 0.2 * pulse)) : mix('#fbfcfc', '#f6f8f9', f);
      poly(g, [v[4], v[5], v[6], v[7]]); g.fill();
      g.strokeStyle = hot ? 'rgba(150,35,25,.8)' : 'rgba(71,76,83,' + (0.45 * vis) + ')'; g.lineWidth = 1; g.stroke();
    });
    /* white fog over the distance and the horizon; the whole city comes out of the white */
    var far = [c.C[0] + c.F[0] * 4000, 0, c.C[2] + c.F[2] * 4000], hz = cproj(c, far)[1];
    if (hz > Y0 - 200) {
      var fg = g.createLinearGradient(0, hz - 160, 0, hz + 70);
      fg.addColorStop(0, 'rgba(246,248,249,1)'); fg.addColorStop(0.7, 'rgba(246,248,249,0.85)'); fg.addColorStop(1, 'rgba(246,248,249,0)');
      g.fillStyle = fg; g.fillRect(X0, Y0, W, Math.max(0, hz + 70 - Y0));
    }
    g.fillStyle = 'rgba(246,248,249,' + (1 - reveal) + ')'; g.fillRect(X0, Y0, W, H);
    /* route and pin */
    var ru = lin(t, 9.2, 10.4);
    if (ru > 0) {
      var pts = CITY.route.map(function (p) { return cproj(c, [p[0], 0.3, p[1]]); }), tot = 0, segs = [];
      for (i = 1; i < pts.length; i++) { var dl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(dl); tot += dl; }
      var want = tot * eio(ru), acc = 0;
      g.strokeStyle = RED; g.lineWidth = 3.5; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) {
        if (acc + segs[i - 1] <= want) { g.lineTo(pts[i][0], pts[i][1]); acc += segs[i - 1]; }
        else { var f2 = (want - acc) / segs[i - 1]; g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f2, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f2); break; }
      }
      g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.setLineDash([6, 10]); g.lineDashOffset = -t * 40; g.stroke(); g.setLineDash([]);
    }
    var T = CITY.T, top = cproj(c, [(T.x0 + T.x1) / 2, T.h, (T.z0 + T.z1) / 2]);
    CITY._top = top;
    var pu = eo(lin(t, TL.chip[0] + 0.1, TL.chip[0] + 0.5));
    if (pu > 0) {
      var py = top[1] - 54 * pu + Math.sin(t * 2.4) * 3;
      g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.moveTo(top[0], top[1]); g.lineTo(top[0], py + 18); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(top[0], py, 19, 0, Math.PI * 2); g.fill(); g.strokeStyle = RED; g.lineWidth = 3; g.stroke();
      mark(g, top[0], py + 1, 24);
      var ring = (t * 0.8) % 1; g.strokeStyle = 'rgba(224,74,58,' + (0.6 * (1 - ring)) + ')'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(top[0], top[1], 16 + ring * 54, (16 + ring * 54) * 0.5, 0, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  /* ============ logo: the wordmark builds out of fragments, the letters dissolve, the emblem centres and goes to the top ============ */
  var LOGOC = null;
  function logoCanvas() {
    if (LOGOC || typeof document === 'undefined' || !LP) return LOGOC;
    var c = document.createElement('canvas'); c.width = 1100; c.height = Math.round(1100 * LOGO.h / LOGO.w); var g = c.getContext('2d');
    g.scale(c.width / LOGO.w, c.height / LOGO.h); g.fillStyle = INK; g.fill(LP.ink, 'evenodd'); g.fillStyle = LRED; g.fill(LP.red, 'evenodd');
    return (LOGOC = c);
  }
  function drawLogo(g, t, A) {
    var lc = logoCanvas(); if (!lc || A <= 0 || t < TL.logo[0]) return;
    var lw = 520, lh = lw * lc.height / lc.width, lx = X0 + (W - lw) / 2, ly = Y0 + H * 0.26 - lh / 2, s = lw / lc.width;
    var vEnd = 760 / LOGO.w * lc.width;
    var inU = lin(t, TL.logo[0], TL.logo[1]), outU = lin(t, TL.logoOut[0], TL.logoOut[1]);
    g.save(); g.globalAlpha = A;
    if (outU < 1) {
      var cols = 22, rows = 6, bw = lc.width / cols, bh = lc.height / rows;
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        var at = hash(i * 31 + j * 7) * 0.75;
        if (inU <= at) continue;
        var isV = (i + 1) * bw <= vEnd + bw * 0.5;
        if (!isV && hash(i * 17 + j * 3 + 5) < outU * 1.3) continue;          /* the letters drop out block by block */
        if (isV && outU > 0) continue;                                          /* the emblem is drawn whole below */
        var jit = inU < at + 0.18 ? (hash(i + j * 5 + Math.floor(t * 24)) - 0.5) * 26 : 0;
        g.drawImage(lc, i * bw, j * bh, bw, bh, lx + i * bw * s + jit, ly + j * bh * s, bw * s + 0.6, bh * s + 0.6);
      }
    }
    if (outU > 0) {
      var cu = eio(lin(t, TL.logoOut[0] + 0.1, TL.logoOut[1] + 0.15)), uu = eio(lin(t, TL.markUp[0], TL.markUp[1]));
      var vx0 = lx + vEnd * s * 0.5, vy0 = ly + lh * 0.52, sz0 = lh * 1.33;
      var mx = vx0 + (X0 + W / 2 - vx0) * cu, myA = vy0 + (Y0 + H * 0.4 - vy0) * cu, my = myA + (Y0 + 31 - myA) * uu, sz = sz0 + (sz0 * 1.15 - sz0) * cu * (1 - uu) + (36 - sz0) * uu;
      mark(g, mx, my, sz);
    }
    g.restore();
  }

  /* ============ card ============ */
  var IMG = null;
  function setImage(src) { if (!src || typeof Image === 'undefined') return; var im = new Image(); im.onload = function () { IMG = im; }; im.src = src; }
  function drawCard(g, t, A) {
    var u = eo(lin(t, TL.card[0], TL.card[1])); if (u <= 0 || A <= 0) return;
    var cx = X0 + 760, cy = Y0 + 150, cw = 400, ch = 470;
    g.save(); g.globalAlpha = A * u;
    g.fillStyle = 'rgba(214,220,225,0.88)'; g.fillRect(cx, cy, cw, ch);
    var iu = lin(t, TL.cardImg[0], TL.cardImg[1]);
    if (IMG && iu > 0) {
      var s = Math.max(cw / IMG.width, ch / IMG.height) * (1.03 + 0.03 * lin(t, 11.5, 14.7)), iw = IMG.width * s, ih = IMG.height * s;
      g.save(); g.globalAlpha = A * u * iu; g.beginPath(); g.rect(cx, cy, cw, ch); g.clip(); g.drawImage(IMG, cx + (cw - iw) / 2, cy + (ch - ih) / 2, iw, ih); g.restore();
    }
    var nu = lin(t, TL.cardImg[0] + 0.1, TL.cardImg[1] + 0.2);
    if (nu > 0) {
      g.fillStyle = 'rgba(71,76,83,' + (0.92 * nu) + ')'; g.fillRect(cx, cy + ch - 46, cw, 46);
      text(g, decode(TXT.card, nu, 3), cx + cw / 2, cy + ch - 15, 20, '#fff', { align: 'center', w: 700, ls: 0.14 });
    }
    g.strokeStyle = 'rgba(71,76,83,.5)'; g.lineWidth = 1.5; g.strokeRect(cx, cy, cw, ch);
    var bu = lin(t, TL.card[1], TL.card[1] + 0.4);
    if (bu > 0) { var bx = cx + cw - 30, by = cy + 30; g.globalAlpha = A * bu; g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 20, 0, Math.PI * 2); g.fill(); g.strokeStyle = RED; g.lineWidth = 2.5; g.stroke(); mark(g, bx, by + 1, 24); }
    if (t > TL.cardImg[1]) { var sl = ((t - TL.cardImg[1]) * 0.4) % 1; g.globalAlpha = A * 0.5; g.fillStyle = RED; g.fillRect(cx, cy + sl * (ch - 46), cw, 1.5); }
    g.restore();
  }

  /* ============ the plane ============ */
  function glassState(t) {
    var clear = lin(t, TL.swing[0], TL.swing[0] + 0.12), frost = eio(lin(t, TL.frost[0], TL.frost[1])), wash = lin(t, TL.wash[0], TL.wash[1]);
    var fold = lin(t, TL.fold[0], TL.fold[1]);
    return { clear: clear * (1 - fold), frost: frost * (1 - wash), content: (1 - wash) * lin(t, TL.frost[1] - 0.1, TL.frost[1] + 0.1), wash: wash };
  }
  function streaks(g, t, k, seed) {
    for (var i = 0; i < 7; i++) {
      var r = hash(i * 9.1 + seed + Math.floor(t * 18)), y = r < 0.45 ? Y0 + 6 + r * 50 : r > 0.6 ? Y0 + H - 8 - (1 - r) * 70 : Y0 + H * r;
      var len = W * (0.2 + hash(i * 3.3 + Math.floor(t * 12)) * 0.75), x0 = X0 + (hash(i * 5 + seed) < 0.6 ? 0 : W * 0.3 * hash(i));
      var gr = g.createLinearGradient(x0, 0, x0 + len, 0);
      gr.addColorStop(0, 'rgba(255,255,255,' + (0.85 * k) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x0, y, len, 1.5 + hash(i * 7) * 2.5);
    }
  }
  function drawPlane(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, PW, PH);
    var S = glassState(t);
    if (S.clear > 0) {
      g.fillStyle = 'rgba(196,212,230,' + (0.16 * S.clear * (1 - S.frost)) + ')'; g.fillRect(X0, Y0, W, H);
      var rg = g.createLinearGradient(X0, Y0, X0 + W, Y0 + H);
      rg.addColorStop(0, 'rgba(255,255,255,' + 0.10 * S.clear + ')'); rg.addColorStop(0.5, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(255,255,255,' + 0.06 * S.clear + ')');
      g.fillStyle = rg; g.fillRect(X0, Y0, W, H);
    }
    if (S.frost > 0) {
      g.save(); g.globalAlpha = S.frost; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 50;
      var fr = g.createRadialGradient(X0 + W * 0.5, Y0 + H * 0.46, 40, X0 + W * 0.5, Y0 + H * 0.5, W * 0.72);
      fr.addColorStop(0, 'rgba(255,255,255,0.98)'); fr.addColorStop(1, 'rgba(228,233,238,0.93)');
      g.fillStyle = fr; g.fillRect(X0, Y0, W, H); g.restore();
    }
    var sk = lin(t, TL.swing[0], TL.swing[0] + 0.08) * (1 - lin(t, TL.glass[1] - 0.05, TL.frost[0] + 0.25)) + (S.wash > 0 && S.wash < 1 ? 1 : 0) + (t > TL.wash[1] && t < TL.fold[0] ? 0.4 : 0);
    if (sk > 0) streaks(g, t, Math.min(1, sk), t > TL.wash[0] ? 50 : 0);
    for (var r = 0; r < 8; r++) {
      var ra = flick(t, TL.rail[0] + r * 0.045, TL.rail[0] + 0.12 + r * 0.045, 20 + r) * (1 - lin(t, TL.wash[0] + r * 0.02, TL.wash[1] + r * 0.02));
      if (ra <= 0) continue;
      var rx = X0 - 58, ry = Y0 + 12 + r * 48;
      g.globalAlpha = ra; g.strokeStyle = 'rgba(232,236,240,.85)'; g.lineWidth = 1.5; g.strokeRect(rx, ry, 30, 30);
      if (r === 0) { g.fillStyle = RED; g.fillRect(rx + 11, ry + 11, 8, 8); }
      else if (r % 2) { g.beginPath(); g.moveTo(rx + 9, ry + 9); g.lineTo(rx + 21, ry + 21); g.moveTo(rx + 21, ry + 9); g.lineTo(rx + 9, ry + 21); g.stroke(); }
      else { g.fillStyle = 'rgba(232,236,240,.85)'; g.fillRect(rx + 12, ry + 12, 6, 6); }
      g.globalAlpha = 1;
    }
    var CA = S.content;
    if (CA > 0) {
      g.save();
      var ta = lin(t, TL.markUp[0], TL.markUp[1]) * CA;
      if (ta > 0) { g.globalAlpha = ta; g.fillStyle = 'rgba(71,76,83,.35)'; g.fillRect(X0 + 30, Y0 + 30, W / 2 - 70, 1.5); g.fillRect(X0 + W / 2 + 40, Y0 + 30, W / 2 - 70, 1.5); g.globalAlpha = 1; }
      drawLogo(g, t, CA);
      drawCity(g, t, CA * lin(t, TL.city[0], TL.city[0] + 0.3));
      var pa = lin(t, TL.place[0], TL.place[0] + 0.2) * CA;
      if (pa > 0) {
        g.globalAlpha = pa; var lg = g.createLinearGradient(X0, 0, X0 + 560, 0); lg.addColorStop(0, 'rgba(246,248,249,.95)'); lg.addColorStop(1, 'rgba(246,248,249,0)');
        g.fillStyle = lg; g.fillRect(X0 + 2, Y0 + H - 78, 560, 76);
        g.fillStyle = RED; g.fillRect(X0 + 34, Y0 + H - 58, 5, 26);
        text(g, decode(TXT.place, lin(t, TL.place[0], TL.place[1]), 4), X0 + 50, Y0 + H - 36, 22, RED, { w: 700, ls: 0.14 }); g.globalAlpha = 1;
      }
      var cu = lin(t, TL.chip[0], TL.chip[1]) * CA;
      if (cu > 0 && CITY._top) {
        var tp = CITY._top, bx = tp[0] - 120, by = tp[1] - 150;
        g.globalAlpha = cu;
        g.font = '700 24px ' + FONT; if ('letterSpacing' in g) g.letterSpacing = '4px'; var tw = g.measureText(TXT.target).width + 30; if ('letterSpacing' in g) g.letterSpacing = '0px';
        g.fillStyle = CH; g.fillRect(bx, by, Math.max(150, tw), 40);
        text(g, decode(TXT.target, cu, 6), bx + 15, by + 28, 24, '#fff', { w: 700, ls: 0.16 });
        g.strokeStyle = CH; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx + 40, by + 40); g.lineTo(tp[0] - 4, tp[1] - 8); g.stroke();
        var su = lin(t, TL.subL[0], TL.subL[1]);
        if (su > 0) { g.fillStyle = 'rgba(246,248,249,.9)'; g.fillRect(bx - 4, by + 44, Math.max(150, tw) + 8, 28); text(g, decode(TXT.sub, su, 12), bx, by + 64, 17, RED, { w: 700, ls: 0.2 }); }
        g.globalAlpha = 1;
      }
      drawCard(g, t, CA);
      g.restore();
    }
    if (S.wash > 0 && S.wash < 1) {
      for (var k = 0; k < 6; k++) { var y = Y0 + hash(k * 3.1 + Math.floor(t * 24)) * H, hh = 8 + hash(k + 9) * 34, dx = (hash(k * 5.7 + Math.floor(t * 30)) - 0.5) * 80; try { g.drawImage(g.canvas, X0, y, W, hh, X0 + dx, y, W, hh); } catch (e) {} }
    }
  }

  /* ============ the 3D scene ============ */
  /* edge-on means edge-on to the camera: the rig's own turn (ry) is taken off the hinge's start angle */
  function edgeAngle(rig) { return 87 - rig.ry; }
  function hingeAngle(t, rig) {
    var h0 = edgeAngle(rig);
    if (t < TL.swing[0]) return h0;
    var u = lin(t, TL.swing[0], TL.swing[1]); return h0 * (1 - eo(u)) - 3 * Math.sin(u * Math.PI) * (1 - u);
  }
  /* plane-local point → camera space: hinge (about the panel's left edge), then the rig's tilt */
  function xf(rig, px, py, hinge) {
    var s = rig.scale, x = (px - PW / 2) * s, y = (py - PH / 2) * s, z = 0, hx = (X0 - PW / 2) * s;
    if (hinge) { var a = hinge * Math.PI / 180, dx = x - hx; x = hx + dx * Math.cos(a); z = -dx * Math.sin(a); }
    var b = rig.rx * Math.PI / 180, y1 = y * Math.cos(b) - z * Math.sin(b), z1 = y * Math.sin(b) + z * Math.cos(b);
    var a2 = rig.ry * Math.PI / 180, x2 = x * Math.cos(a2) + z1 * Math.sin(a2), z2 = -x * Math.sin(a2) + z1 * Math.cos(a2);
    return [x2 + rig.ox, y1 + rig.oy, z2];
  }
  function proj(out, p) { var k = D / (D - p[2]); return [out.width / 2 + p[0] * k * out.width / 1920, out.height / 2 + p[1] * k * out.width / 1920, k]; }
  function rigAt(t, base) {
    base = base || {}; var sw = base.sway === false ? 0 : 1;
    return { ry: (base.ry == null ? -22 : base.ry) + sw * (Math.sin(t * 0.7) * 1.6 + Math.sin(t * 1.9) * 0.4), rx: (base.rx == null ? 6 : base.rx) + sw * Math.sin(t * 0.9 + 1) * 1.1,
             ox: (base.ox || 0) + sw * Math.sin(t * 0.5) * 10, oy: (base.oy || 0) + sw * Math.sin(t * 0.8 + 2) * 6, scale: base.scale || 0.76 };
  }
  var GL = null;
  function glFor(w, h) {
    if (typeof document === 'undefined') return null;
    if (!GL) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true });
      if (!gl) return null;
      var vs = '#version 300 es\nin vec4 p; in vec2 uv; out vec2 v; void main(){ v = uv; gl_Position = p; }';
      var fs = '#version 300 es\nprecision highp float; in vec2 v; uniform sampler2D T; out vec4 o; void main(){ o = texture(T, v); }';
      var pr = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(pr, s); });
      gl.linkProgram(pr); gl.useProgram(pr);
      var buf = gl.createBuffer(), tex = gl.createTexture();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      var lp = gl.getAttribLocation(pr, 'p'), lu = gl.getAttribLocation(pr, 'uv');
      gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 4, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 24, 16);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      GL = { cv: cv, gl: gl };
    }
    if (GL.cv.width !== w || GL.cv.height !== h) { GL.cv.width = w; GL.cv.height = h; }
    GL.gl.viewport(0, 0, w, h);
    return GL;
  }
  function drawQuad(G, src, P) {
    var gl = G.gl, w = G.cv.width, h = G.cv.height, d = [], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    [0, 1, 2, 0, 2, 3].forEach(function (i) { var q = 1 / P[i][2]; d.push((P[i][0] / w * 2 - 1) * q, (1 - P[i][1] / h * 2) * q, 0, q, uv[i][0], uv[i][1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function outline(o, Q) { o.beginPath(); for (var i = 0; i < 4; i++) { o.moveTo(Q[i][0], Q[i][1]); o.lineTo(Q[(i + 1) % 4][0], Q[(i + 1) % 4][1]); } o.stroke(); }
  var PLANE = null;
  function compose(out, t, base) {
    var o = out.getContext('2d'), rig = rigAt(t, base), i;
    if (!PLANE) { PLANE = document.createElement('canvas'); PLANE.width = PW; PLANE.height = PH; }
    drawPlane(PLANE.getContext('2d'), t);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.clearRect(0, 0, out.width, out.height);
    var hg = hingeAngle(t, rig), fold = lin(t, TL.fold[0], TL.fold[1]);
    var pc = [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H]];
    var G = glFor(out.width, out.height);
    if (G && t >= TL.swing[0] - 0.02 && fold < 1) {
      var gl = G.gl; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      drawQuad(G, PLANE, [[0, 0], [PW, 0], [PW, PH], [0, PH]].map(function (c) { return proj(out, xf(rig, c[0], c[1], hg)); }));
      o.save(); o.globalAlpha = 1 - fold; o.drawImage(G.cv, 0, 0); o.restore();
    }
    /* the wire: the panel's outline with spokes from its corners to one vertex */
    var lab = [X0 + W * 0.2, Y0 + H * 0.47], vtxIn = xf(rig, lab[0], lab[1], 0), wireA = 0, Cs = null, V = null, spokes = 0;
    if (t >= TL.seed[0] && t < TL.glass[1]) {
      var su = lin(t, TL.seed[0], TL.seed[1]), eu = eio(lin(t, TL.edge[0], TL.edge[1]));
      var edgeC = pc.map(function (c) { return xf(rig, c[0], c[1], hg); });
      var sz = 70 * eo(su) + 20, sa = t * 9;
      var seedC = [[-1, -0.35], [0.9, -0.7], [1.1, 0.5], [-0.6, 0.25]].map(function (q, k) {
        var ca = Math.cos(sa + k * 0.4), sn = Math.sin(sa + k * 0.4);
        return [vtxIn[0] + q[0] * ca * sz * 1.6, vtxIn[1] + q[1] * sz, vtxIn[2] + q[0] * sn * sz * 2];
      });
      Cs = seedC.map(function (s, k) { var e = edgeC[k]; return [s[0] + (e[0] - s[0]) * eu, s[1] + (e[1] - s[1]) * eu, s[2] + (e[2] - s[2]) * eu]; });
      var hb = xf(rig, X0 + 6, Y0 + H - 4, edgeAngle(rig));
      V = [vtxIn[0] + (hb[0] - vtxIn[0]) * eu, vtxIn[1] + (hb[1] - vtxIn[1]) * eu, vtxIn[2] + (hb[2] - vtxIn[2]) * eu];
      wireA = flick(t, TL.seed[0], TL.seed[0] + 0.1, 4) * (1 - lin(t, TL.swing[1] - 0.05, TL.glass[1]));
      spokes = 1 - lin(t, TL.swing[0], TL.swing[0] + 0.14);
    } else if (t >= TL.fold[0] - 0.1 && t < TL.fold[1] + 0.05) {
      var fu = ei(lin(t, TL.fold[0], TL.fold[1])), vtx = xf(rig, X0 + W * 0.36, Y0 + H * 0.5, 0);
      Cs = pc.map(function (c, k) { var p = xf(rig, c[0], c[1], 0), tw = Math.sin(fu * Math.PI) * 60 * (k % 2 ? 1 : -1); return [p[0] + (vtx[0] - p[0]) * fu, p[1] + (vtx[1] - p[1]) * fu + tw * 0.3, p[2] + (vtx[2] - p[2]) * fu + tw]; });
      V = vtx; wireA = lin(t, TL.fold[0] - 0.1, TL.fold[0]) * (1 - lin(t, TL.fold[1] - 0.06, TL.fold[1] + 0.05)); spokes = 1;
    }
    if (Cs && wireA > 0) {
      var Q = Cs.map(function (p) { return proj(out, p); }), Vp = proj(out, V);
      o.save(); o.globalAlpha = wireA; o.lineWidth = 1.4; o.strokeStyle = 'rgba(255,255,255,.92)'; o.shadowColor = 'rgba(255,255,255,.9)'; o.shadowBlur = 6;
      outline(o, Q);
      if (spokes > 0) {
        o.globalAlpha = wireA * spokes; o.lineWidth = 1;
        o.beginPath(); for (i = 0; i < 4; i++) { o.moveTo(Q[i][0], Q[i][1]); o.lineTo(Vp[0], Vp[1]); }
        o.moveTo(Q[0][0], Q[0][1]); o.lineTo(Q[2][0], Q[2][1]); o.moveTo(Q[1][0], Q[1][1]); o.lineTo(Q[3][0], Q[3][1]); o.stroke();
        o.fillStyle = '#fff'; o.beginPath(); o.arc(Vp[0], Vp[1], 2.6, 0, Math.PI * 2); o.fill();
      }
      o.restore();
    }
    /* rims and corner dots while the panel is glass */
    var S = glassState(t), rim = S.clear * (1 - S.frost * 0.75) * (t < TL.swing[0] ? 0 : 1);
    if (rim > 0.02) {
      var R4 = pc.map(function (c) { return proj(out, xf(rig, c[0], c[1], hg)); });
      o.save(); o.globalAlpha = rim * (1 - fold); o.strokeStyle = 'rgba(255,255,255,.75)'; o.lineWidth = 1.2; outline(o, R4);
      o.fillStyle = '#fff'; R4.forEach(function (p) { o.beginPath(); o.arc(p[0], p[1], 3, 0, Math.PI * 2); o.fill(); }); o.restore();
    }
    var lg = lin(t, TL.fold[0], TL.fold[0] + 0.2) * (1 - lin(t, TL.linger[1] - 0.35, TL.linger[1]));
    if (lg > 0) { o.save(); o.globalAlpha = lg * 0.35; o.strokeStyle = '#fff'; o.lineWidth = 1; outline(o, pc.map(function (c) { return proj(out, xf(rig, c[0], c[1], 0)); })); o.restore(); }
    var la = flick(t, TL.label[0], TL.label[1], 2) * (1 - lin(t, TL.frost[0], TL.frost[0] + 0.25));
    if (la > 0) label(o, out, rig, decode(TXT.feed, lin(t, TL.label[0], TL.label[1] + 0.2), 1), lab[0], lab[1], la);
    var ea = flick(t, TL.endT[0], TL.endT[1], 17) * (1 - lin(t, TL.linger[1] - 0.25, TL.linger[1]));
    if (ea > 0) label(o, out, rig, decode(TXT.end, lin(t, TL.endT[0], TL.endT[1] + 0.3), 21), X0 + W * 0.36, Y0 + H * 0.5, ea);
  }
  /* a red line of type laid on the panel's plane (affine fit of the local frame) */
  function label(o, out, rig, s, px, py, a) {
    var p0 = proj(out, xf(rig, px, py, 0)), p1 = proj(out, xf(rig, px + 100, py, 0)), p2 = proj(out, xf(rig, px, py + 100, 0));
    o.save(); o.globalAlpha = a;
    o.setTransform((p1[0] - p0[0]) / 100, (p1[1] - p0[1]) / 100, (p2[0] - p0[0]) / 100, (p2[1] - p0[1]) / 100, p0[0], p0[1]);
    o.shadowColor = 'rgba(224,74,58,.7)'; o.shadowBlur = 8;
    text(o, s, 0, 0, 30, '#ff5a4a', { w: 700, ls: 0.12, base: 'middle' });
    o.restore();
  }
  return { PW: PW, PH: PH, DUR: DUR, TXT: TXT, TL: TL, compose: compose, drawPlane: drawPlane, setImage: setImage, rigAt: rigAt };
})();
