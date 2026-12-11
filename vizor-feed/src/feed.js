/* VIZOR FEED v2 — the incoming-feed panel of Advanced Warfare's vehicle sequence, rebuilt beat for beat in VIZOR's own brand.
   Design taken from the reference: a red INCOMING FEED and a white wireframe that unfolds into the panel; a smoked-glass pane
   that flashes to white; the logo assembling from fragments, collapsing to its mark, the mark rising to the top bar; a city
   diorama seen low across a horizon, the camera diving to a shadowed top-down map; a charcoal name chip with a red sub-chip
   over the red target block, a teal YOU marker and route; a card that arrives as static and resolves, with a teal tag and a
   charcoal name bar; a hairline rail of cells on the left; and the reverse at the end — pane goes dark, folds back into a
   wireframe, END OF TRANSMISSION.
   Every frame is a pure function of time (drawAt). */
var VizorFeed = (function () {
  'use strict';
  var PW = 1600, PH = 1150, X0 = 250, Y0 = 130, W = 1200, H = 900, DUR = 17.2;
  var RED = '#e04a3a', BRAND = '#b81d24', INK = '#141619', CHAR = '#3b4046', TEAL = '#33aeb1', LINE = 'rgba(255,255,255,0.82)';
  var FONT = '"VIZOR UI","Bourgeois","Segoe UI",sans-serif';
  var LOGO_D = 'M784,22 L784,566 L910,566 L910,118 L1430,118 L1033,466 L1033,566 L2226,566 A114,114 0 0 0 2340,452 L2340,136 A114,114 0 0 0 2226,22 L1774,22 A104,104 0 0 0 1670,126 L1670,392 L1796,392 L1796,118 L2214,118 L2214,466 L1200,466 L1618,118 L1618,22 Z M20,22 L335,566 L422,566 L721,22 L596,22 L385,417 L164,22 Z M2409,22 L2409,566 L2535,566 L2535,358 L2653,358 L2874,566 L3054,566 L2804,358 L2894,358 A104,104 0 0 0 2998,254 L2998,126 A104,104 0 0 0 2894,22 Z M2535,118 L2844,118 A32,32 0 0 1 2876,150 L2876,234 A32,32 0 0 1 2844,266 L2535,266 Z';
  var LOGO_A = ['M203,32 L384,357 L557,32 L384,136 Z', 'M1592,221 L1361,407 L1592,407 Z', 'M2594,444 L2594,566 L2782,566 L2654,444 Z'];
  var MARK_D = 'M34,112 L340,656 L428,656 L734,112 L600,112 L384,506 L168,112 Z', MARK_A = 'M211,122 L384,438 L557,122 L384,226 Z';
  var P2 = typeof Path2D !== 'undefined';
  var PLOGO = P2 ? new Path2D(LOGO_D) : null, PACC = P2 ? LOGO_A.map(function (d) { return new Path2D(d); }) : [], PMK = P2 ? [new Path2D(MARK_D), new Path2D(MARK_A)] : null;
  var TXT = { feed: 'INCOMING FEED', place: 'HANGZHOU // BINJIANG', target: 'CORE NODE', sub: 'AGENT LOCATION', card: 'VIZOR // GLASS CORE', tag: 'ID 0726', you: 'YOU', end: 'END OF TRANSMISSION', logo: 'OPTICAL OS  //  MISSION FEED' };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lin(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eo(u) { return 1 - Math.pow(1 - u, 3); }
  function eio(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function flick(t, a, b, seed) { if (t < a) return 0; if (t >= b) return 1; return hash(Math.floor((t - a) * 30) + (seed || 0)) < 0.3 + 0.7 * lin(t, a, b) ? 1 : 0.12; }
  var GLY = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#<>';
  function decode(s, u, seed) {
    var n = s.length, out = '';
    for (var i = 0; i < n; i++) { var c = s[i]; if (c === ' ') { out += ' '; continue; } var at = i / n * 0.7; out += u >= at + 0.3 ? c : u >= at ? GLY[Math.floor(hash(i * 13 + Math.floor(u * 40) + (seed || 0)) * GLY.length)] : ''; }
    return out;
  }
  function text(g, s, x, y, size, col, o) {
    o = o || {};
    g.font = (o.w || 700) + ' ' + size + 'px ' + FONT; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'middle';
    if ('letterSpacing' in g) g.letterSpacing = (o.ls == null ? 0.14 : o.ls) * size + 'px';
    if (o.halo) { g.strokeStyle = o.halo; g.lineWidth = o.haloW || 5; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
    var w = g.measureText(s).width;
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    return w;
  }
  function textW(g, s, size, o) { o = o || {}; g.font = (o.w || 700) + ' ' + size + 'px ' + FONT; if ('letterSpacing' in g) g.letterSpacing = (o.ls == null ? 0.14 : o.ls) * size + 'px'; var w = g.measureText(s).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return w; }
  function mark(g, x, y, s, a, b) { if (!PMK) return; g.save(); g.translate(x - s / 2, y - s * 0.55); g.scale(s / 768, s / 768); g.fillStyle = a; g.fill(PMK[0]); g.fillStyle = b; g.fill(PMK[1]); g.restore(); }
  function mix(a, b, u) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    return 'rgb(' + ((A >> 16) + ((B >> 16) - (A >> 16)) * u | 0) + ',' + ((A >> 8 & 255) + ((B >> 8 & 255) - (A >> 8 & 255)) * u | 0) + ',' + ((A & 255) + ((B & 255) - (A & 255)) * u | 0) + ')';
  }

  /* ---------------- city ---------------- */
  var LOT = 10, ST = 3.6, L = LOT + ST, N = 7, TI = -1, TJ = -2;
  var CITY = (function () {
    var R = rng(726), B = [], lots = [];
    for (var i = -N; i <= N; i++) for (var j = -N; j <= N; j++) {
      var d = Math.sqrt(i * i + j * j); if (d > N + 0.5) continue;
      var cx = i * L, cz = j * L, down = Math.max(0, 1 - d / (N * 0.85)), isT = i === TI && j === TJ;
      var r = R(), kind = isT ? 'blk' : r < 0.08 && d > 2 ? 'park' : r < 0.12 && d > 1 ? 'plaza' : 'blk';
      lots.push({ i: i, j: j, cx: cx, cz: cz, kind: kind, d: d });
      if (kind !== 'blk') continue;
      var parts = isT ? 3 : R() < 0.3 ? 1 : R() < 0.55 ? 2 : 4;
      for (var p = 0; p < parts; p++) {
        var x0, x1, z0, z1, m = 0.5 + R() * 0.7;
        if (parts === 1) { x0 = -LOT / 2; x1 = LOT / 2; z0 = -LOT / 2; z1 = LOT / 2; }
        else if (parts === 2) { x0 = -LOT / 2; x1 = LOT / 2; z0 = p ? 0.4 : -LOT / 2; z1 = p ? LOT / 2 : -0.4; }
        else if (parts === 3) { if (p === 0) { x0 = -LOT / 2; x1 = -0.4; z0 = -LOT / 2; z1 = LOT / 2; } else { x0 = 0.4; x1 = LOT / 2; z0 = p === 1 ? -LOT / 2 : 0.4; z1 = p === 1 ? -0.4 : LOT / 2; } }
        else { x0 = p % 2 ? 0.4 : -LOT / 2; x1 = p % 2 ? LOT / 2 : -0.4; z0 = p < 2 ? -LOT / 2 : 0.4; z1 = p < 2 ? -0.4 : LOT / 2; }
        var h = isT ? 7 + p * 3 : 1.6 + R() * 4 + Math.pow(R(), 2.0) * 78 * down + 12 * down * R();
        var cyl = !isT && h > 26 && R() < 0.45;
        B.push({ x0: cx + x0 + m, x1: cx + x1 - m, z0: cz + z0 + m, z1: cz + z1 - m, h: h, d: d, r: R(), cyl: cyl, tgt: isT });
      }
    }
    return { B: B, lots: lots };
  })();
  var TGT = { x: TI * L, z: TJ * L };
  var YOU = { x: (TI + 4) * L + L / 2, z: (TJ - 2) * L + L / 2 };           /* an intersection up and to the right */
  var ROUTE = [[YOU.x, YOU.z], [YOU.x, (TJ - 1) * L - L / 2], [TI * L + L / 2, (TJ - 1) * L - L / 2], [TI * L + L / 2, TJ * L - 1]];
  var SV = [-0.72, -0.52];                                                       /* shadow per unit of height: up and to the left on screen */

  function camera(t) {
    var a = eio(lin(t, 4.7, 8.6)), b = eio(lin(t, 8.5, 9.4));
    var Lx = lerp(lerp(0, TGT.x + 10, a), TGT.x + 17, b), Lz = lerp(lerp(0, TGT.z + 12, a), TGT.z + 14, b), Ly = lerp(lerp(16, 4, a), 0, b);
    /* the dive ends on a long lens (same framing, less lean on the towers), like the reference's map view */
    var pitch = lerp(lerp(5, 40, a), 86, b) * Math.PI / 180, yaw = lerp(lerp(34, 12, a), 0, b) * Math.PI / 180, dist = lerp(lerp(320, 190, a), 300, b), fl = lerp(1100, 2950, b);
    var C = [Lx + dist * Math.cos(pitch) * Math.sin(yaw), Ly + dist * Math.sin(pitch), Lz + dist * Math.cos(pitch) * Math.cos(yaw)];
    var F = nrm(sub([Lx, Ly, Lz], C)), Rr = nrm(cross(F, [0, 1, 0])), U = cross(Rr, F);
    return { C: C, F: F, R: Rr, U: U, f: fl, cx: X0 + W / 2, cy: Y0 + H * 0.55, pitch: pitch, top: b };
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function pj(c, x, y, z) { var v = [x - c.C[0], y - c.C[1], z - c.C[2]], zz = Math.max(1, dot(v, c.F)); return [c.cx + c.f * dot(v, c.R) / zz, c.cy - c.f * dot(v, c.U) / zz, zz]; }
  function quad(g, c, pts) { g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  function hull(p) {
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function grow(t, b) { var s = 4.8 + b.d * 0.13 + b.r * 0.5; return eo(lin(t, s, s + 0.8)); }

  function drawCity(g, t, a) {
    if (a <= 0) return;
    var c = camera(t), i, sky = '#e9edf0';
    g.save(); g.beginPath(); g.rect(X0 + 1, Y0 + 1, W - 2, H - 2); g.clip(); g.globalAlpha = a;
    /* horizon: sky above, ground below (only while the camera is low) */
    var hy = c.cy - c.f * Math.tan(c.pitch);
    if (hy > Y0) {
      var sg = g.createLinearGradient(0, Y0, 0, hy); sg.addColorStop(0, '#d5dbe0'); sg.addColorStop(1, '#edf0f2');
      g.fillStyle = sg; g.fillRect(X0, Y0, W, Math.min(H, hy - Y0));
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(X0, hy - 1, W, 2);
    }
    var fog = 1 - lin(t, 6.8, 8.8), E = (N + 0.75) * L;
    /* ground: roads grey, lots white */
    g.fillStyle = '#e4e8eb'; g.beginPath(); quad(g, c, [pj(c, -E, 0, -E), pj(c, E, 0, -E), pj(c, E, 0, E), pj(c, -E, 0, E)]); g.fill();
    var R2 = rng(99);
    CITY.lots.forEach(function (o) {
      var h2 = LOT / 2 + 0.3, P = [pj(c, o.cx - h2, 0, o.cz - h2), pj(c, o.cx + h2, 0, o.cz - h2), pj(c, o.cx + h2, 0, o.cz + h2), pj(c, o.cx - h2, 0, o.cz + h2)];
      g.fillStyle = o.kind === 'plaza' ? '#f0f2f3' : '#f8f9fa'; g.beginPath(); quad(g, c, P); g.fill();
      g.strokeStyle = 'rgba(70,76,84,0.22)'; g.lineWidth = 1; g.stroke();
      if (o.kind === 'park' && c.top > 0.2) {                                /* a car park: rows of small cars */
        g.fillStyle = 'rgba(70,76,84,' + (0.45 * c.top) + ')';
        for (var rr = 0; rr < 4; rr++) for (var k = 0; k < 7; k++) {
          var x = o.cx - 4.2 + k * 1.4, z = o.cz - 3.6 + rr * 2.4;
          g.beginPath(); quad(g, c, [pj(c, x, 0, z), pj(c, x + 0.8, 0, z), pj(c, x + 0.8, 0, z + 1.5), pj(c, x, 0, z + 1.5)]); g.fill();
        }
      }
      if (o.kind === 'plaza') {
        g.strokeStyle = 'rgba(70,76,84,0.35)'; g.lineWidth = 1.2; g.beginPath();
        for (var q = 0; q <= 24; q++) { var an = q / 24 * Math.PI * 2, pp = pj(c, o.cx + Math.cos(an) * 3.6, 0, o.cz + Math.sin(an) * 3.6); q ? g.lineTo(pp[0], pp[1]) : g.moveTo(pp[0], pp[1]); }
        g.stroke();
      }
    });
    /* lane marks on the roads once the view is top-down */
    if (c.top > 0.3) {
      g.strokeStyle = 'rgba(70,76,84,' + (0.28 * c.top) + ')'; g.lineWidth = 1; g.setLineDash([6, 8]);
      for (i = -N; i < N; i++) { var k2 = (i + 0.5) * L, a1 = pj(c, k2, 0, -E), a2 = pj(c, k2, 0, E), b1 = pj(c, -E, 0, k2), b2 = pj(c, E, 0, k2); g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]); g.stroke(); }
      g.setLineDash([]);
    }
    /* shadows, one fill so overlaps don't stack */
    var sh = 0.22 * (0.3 + 0.7 * lin(t, 7.0, 9.4));
    g.fillStyle = 'rgba(64,70,78,' + sh + ')'; g.beginPath();
    CITY.B.forEach(function (b) {
      var h = b.h * grow(t, b); if (h < 0.3) return;
      var f = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]], all = f.concat(f.map(function (p) { return [p[0] + SV[0] * h, p[1] + SV[1] * h]; }));
      quad(g, c, hull(all).map(function (p) { return pj(c, p[0], 0, p[1]); }));
    });
    g.fill('nonzero');
    /* buildings, far to near */
    var list = CITY.B.map(function (b) { return { b: b, z: dot(sub([(b.x0 + b.x1) / 2, b.h * 0.3, (b.z0 + b.z1) / 2], c.C), c.F) }; }).sort(function (p, q) { return q.z - p.z; });
    var red = lin(t, 9.0, 9.4), pulse = 0.85 + 0.15 * Math.sin(t * 5);
    list.forEach(function (o) {
      var b = o.b, u = grow(t, b), h = b.h * u; if (u <= 0) return;
      var fz = fog * clamp((o.z - 160) / 320, 0, 0.85);
      var cTop = '#fbfcfc', cA = '#e5e9ec', cB = '#d3d9de';
      if (b.tgt && red > 0) { cTop = mix(cTop, RED, red * pulse); cA = mix(cA, '#c83a2c', red); cB = mix(cB, '#a92e22', red); }
      if (fz > 0) { cTop = mix(cTop.charAt(0) === '#' ? cTop : '#fbfcfc', sky, fz); cA = mix(cA.charAt(0) === '#' ? cA : '#e5e9ec', sky, fz); cB = mix(cB.charAt(0) === '#' ? cB : '#d3d9de', sky, fz); }
      var edge = 'rgba(70,76,84,' + (0.38 * (1 - fz)) + ')';
      if (b.cyl) {
        var mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, rad = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2, n = 18, ring = [], top = [];
        for (var q = 0; q < n; q++) { var an = q / n * Math.PI * 2; ring.push([mx + Math.cos(an) * rad, mz + Math.sin(an) * rad]); }
        for (q = 0; q < n; q++) {
          var p0 = ring[q], p1 = ring[(q + 1) % n], nm = [(p0[0] + p1[0]) / 2 - mx, 0, (p0[1] + p1[1]) / 2 - mz];
          if (dot(nm, sub(c.C, [(p0[0] + p1[0]) / 2, h / 2, (p0[1] + p1[1]) / 2])) <= 0) continue;
          var lit = 0.5 + 0.5 * dot(nrm(nm), nrm([0.6, 0, 0.5]));
          g.fillStyle = mix(cB.charAt(0) === '#' ? cB : '#d3d9de', cA.charAt(0) === '#' ? cA : '#e5e9ec', lit);
          g.beginPath(); quad(g, c, [pj(c, p0[0], 0, p0[1]), pj(c, p1[0], 0, p1[1]), pj(c, p1[0], h, p1[1]), pj(c, p0[0], h, p0[1])]); g.fill();
        }
        g.fillStyle = cTop; g.beginPath(); quad(g, c, ring.map(function (p) { return pj(c, p[0], h, p[1]); })); g.fill(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke();
        return;
      }
      var v = [pj(c, b.x0, 0, b.z0), pj(c, b.x1, 0, b.z0), pj(c, b.x1, 0, b.z1), pj(c, b.x0, 0, b.z1), pj(c, b.x0, h, b.z0), pj(c, b.x1, h, b.z0), pj(c, b.x1, h, b.z1), pj(c, b.x0, h, b.z1)];
      var mid = [(b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2];
      [[0, 1, 5, 4, [0, 0, -1], cB], [1, 2, 6, 5, [1, 0, 0], cA], [2, 3, 7, 6, [0, 0, 1], cA], [3, 0, 4, 7, [-1, 0, 0], cB]].forEach(function (f) {
        var fc = [mid[0] + f[4][0] * (b.x1 - b.x0) / 2, mid[1], mid[2] + f[4][2] * (b.z1 - b.z0) / 2];
        if (dot(f[4], sub(c.C, fc)) <= 0) return;
        g.fillStyle = f[5]; g.beginPath(); quad(g, c, [v[f[0]], v[f[1]], v[f[2]], v[f[3]]]); g.fill(); g.strokeStyle = edge; g.lineWidth = 0.8; g.stroke();
      });
      g.fillStyle = cTop; g.beginPath(); quad(g, c, [v[4], v[5], v[6], v[7]]); g.fill(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke();
    });
    /* target marker: a dark down-pointing triangle on the red block */
    if (red > 0) {
      var tp = pj(c, TGT.x, 9, TGT.z); g.fillStyle = 'rgba(20,22,25,' + red + ')';
      g.beginPath(); g.moveTo(tp[0] - 13, tp[1] - 10); g.lineTo(tp[0] + 13, tp[1] - 10); g.lineTo(tp[0], tp[1] + 10); g.closePath(); g.fill();
    }
    /* teal route and YOU */
    var ru = lin(t, 9.9, 10.9);
    if (ru > 0) {
      var pts = ROUTE.map(function (p) { return pj(c, p[0], 0.1, p[1]); }), tot = 0, seg = [];
      for (i = 1; i < pts.length; i++) { seg.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); tot += seg[i - 1]; }
      var want = tot * eio(ru), acc = 0;
      g.strokeStyle = TEAL; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) { if (acc + seg[i - 1] <= want) { g.lineTo(pts[i][0], pts[i][1]); acc += seg[i - 1]; } else { var f2 = (want - acc) / seg[i - 1]; g.lineTo(lerp(pts[i - 1][0], pts[i][0], f2), lerp(pts[i - 1][1], pts[i][1], f2)); break; } }
      g.stroke();
    }
    var ya = lin(t, 9.6, 9.85);
    if (ya > 0) {
      var yp = pj(c, YOU.x, 0, YOU.z), s = 0.6 + 0.4 * eo(ya), ring = (t * 0.7) % 1;
      g.strokeStyle = 'rgba(51,174,177,' + 0.55 * (1 - ring) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(yp[0], yp[1], 24 + ring * 30, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(yp[0], yp[1], 24 * s, 0, Math.PI * 2); g.fill();
      g.strokeStyle = TEAL; g.lineWidth = 4; g.stroke();
      g.fillStyle = TEAL; g.beginPath(); g.moveTo(yp[0], yp[1] - 12 * s); g.lineTo(yp[0] + 10 * s, yp[1] + 8 * s); g.lineTo(yp[0], yp[1] + 3 * s); g.lineTo(yp[0] - 10 * s, yp[1] + 8 * s); g.closePath(); g.fill();
      var tw = textW(g, TXT.you, 15, { ls: 0.16 }) + 16;
      g.fillStyle = CHAR; g.fillRect(yp[0] - tw / 2, yp[1] - 58, tw, 22); text(g, TXT.you, yp[0], yp[1] - 46.5, 15, '#fff', { align: 'center', ls: 0.16 });
    }
    CITY._tgt = red > 0 ? pj(c, TGT.x, 12, TGT.z) : null;
    g.restore();
  }

  /* ---------------- logo: fragments → whole → mark → top bar ---------------- */
  var FR = (function () { var R = rng(31), out = []; for (var cI = 0; cI < 30; cI++) for (var rI = 0; rI < 3; rI++) out.push({ c: cI, r: rI, t: 2.25 + R() * 0.85 + cI * 0.008, j: (R() - 0.5) * 40 }); return out; })();
  function drawLogo(g, t, a) {
    if (a <= 0 || !PLOGO || t < 2.2 || t > 4.75) return;
    var LW = 560, s = LW / 3074, lx = X0 + W / 2 - LW / 2, ly = Y0 + H * 0.45 - 588 * s / 2, cw = 3074 / 30, rh = 588 / 3;
    var out = lin(t, 3.85, 4.15);
    g.save(); g.globalAlpha = a;
    if (out < 1) {
      FR.forEach(function (f) {
        var on = t >= f.t, gone = out > 0 && hash(f.c * 3 + f.r) < out && f.c > 7;     /* collapsing: everything but the V goes */
        if (!on || gone) return;
        var jit = t - f.t < 0.12 ? f.j * (1 - (t - f.t) / 0.12) : 0, fl = t - f.t < 0.1 && Math.floor((t - f.t) * 60) % 2;
        if (fl) return;
        g.save(); g.translate(lx + jit, ly); g.scale(s, s);
        g.beginPath(); g.rect(f.c * cw - 0.5, f.r * rh - 0.5, cw + 1, rh + 1); g.clip();
        g.fillStyle = INK; g.fill(PLOGO, 'evenodd'); g.restore();
      });
      PACC.forEach(function (p, k) {
        var at = 3.0 + k * 0.12; if (t < at || (out > 0 && k > 0)) return;
        if (t - at < 0.15 && Math.floor((t - at) * 40) % 2) return;
        g.save(); g.translate(lx, ly); g.scale(s, s); g.fillStyle = BRAND; g.fill(p); g.restore();
      });
      var sa = lin(t, 3.2, 3.5) * (1 - lin(t, 3.8, 3.95));
      if (sa > 0) { g.globalAlpha = a * sa; text(g, decode(TXT.logo, lin(t, 3.2, 3.7), 4), X0 + W / 2, ly + 588 * s + 40, 18, '#5c626a', { align: 'center', w: 600, ls: 0.32 }); g.globalAlpha = a; }
    }
    g.restore();
  }
  function markPos(t) {                                   /* the V mark: appears where the V was, centres, rises to the top bar */
    var u1 = eio(lin(t, 4.0, 4.3)), u2 = eio(lin(t, 4.35, 4.75));
    var LW = 560, s = LW / 3074, vx = X0 + W / 2 - LW / 2 + 380 * s, vy = Y0 + H * 0.45;
    return { x: lerp(lerp(vx, X0 + W / 2, u1), X0 + W / 2, u2), y: lerp(vy, Y0 + 26, u2), s: lerp(lerp(110, 70, u1), 34, u2) };
  }

  /* ---------------- card ---------------- */
  var IMG = null;
  function setImage(src) { if (!src) return; var im = new Image(); im.onload = function () { IMG = im; }; im.src = src; }
  function drawCard(g, t, a) {
    var u = lin(t, 10.9, 11.15); if (u <= 0 || a <= 0) return;
    var cw = 390, ch = 540, cx = X0 + W - 36 - cw, cy = Y0 + H - 34 - ch, ih = ch - 50;
    g.save(); g.globalAlpha = a * flick(t, 10.9, 11.2, 41);
    g.fillStyle = '#c9cfd4'; g.fillRect(cx, cy, cw, ch);
    var res = lin(t, 11.45, 12.0);
    if (res < 1) {                                        /* static */
      for (var y = 0; y < ih; y += 6) for (var x = 0; x < cw; x += 6) { var v = hash(x * 0.37 + y * 1.71 + Math.floor(t * 24) * 7.3); g.fillStyle = 'rgb(' + (150 + v * 90 | 0) + ',' + (155 + v * 88 | 0) + ',' + (160 + v * 86 | 0) + ')'; g.fillRect(cx + x, cy + y, 6, 6); }
    }
    if (IMG && res > 0) {
      g.save(); g.beginPath();
      for (var k = 0; k < 14; k++) if (hash(k * 5.1) * 0.5 + k / 28 < res) g.rect(cx, cy + k * ih / 14, cw, ih / 14 + 1);
      g.clip();
      var sc = Math.max(cw / IMG.width, ih / IMG.height) * 1.02, iw = IMG.width * sc, hh = IMG.height * sc;
      g.drawImage(IMG, cx + (cw - iw) / 2, cy + (ih - hh) / 2, iw, hh); g.restore();
    }
    g.fillStyle = CHAR; g.fillRect(cx, cy + ih, cw, 50);
    text(g, decode(TXT.card, lin(t, 11.8, 12.4), 3), cx + cw / 2, cy + ih + 25, 22, '#eef1f3', { align: 'center', ls: 0.12 });
    var tw = textW(g, TXT.tag, 13, { ls: 0.16 }) + 14;
    g.fillStyle = TEAL; g.fillRect(cx + 14, cy + 14, tw, 20); text(g, TXT.tag, cx + 21, cy + 24.5, 13, '#fff', { ls: 0.16 });
    mark(g, cx + cw - 26, cy + 26, 22, INK, BRAND);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.strokeRect(cx, cy, cw, ch);
    g.restore();
  }

  /* ---------------- wireframe: unfolds into the panel, folds back at the end ---------------- */
  function wire(g, t) {
    var C = [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H]], S, u, apex, k, ua;
    if (t < 1.4) {
      S = [[X0 + W * 0.20, Y0 + H * 0.34], [X0 + W * 0.30, Y0 + H * 0.47], [X0 + W * 0.22, Y0 + H * 0.66], [X0 + W * 0.13, Y0 + H * 0.57]];
      apex = [X0 + W * 0.09, Y0 + H * 0.42]; ua = flick(t, 0.08, 0.4, 5);
      u = [0, 1, 2, 3].map(function (i) { return eio(lin(t, 0.5 + i * 0.07, 1.2 + i * 0.05)); });
    } else if (t > 15.6) {
      S = [[X0 + W * 0.46, Y0 + H * 0.40], [X0 + W * 0.56, Y0 + H * 0.50], [X0 + W * 0.47, Y0 + H * 0.62], [X0 + W * 0.40, Y0 + H * 0.52]];
      apex = [X0 + W * 0.36, Y0 + H * 0.42]; ua = 1 - lin(t, 16.55, 16.75);
      if (t > 16.4 && hash(Math.floor(t * 30)) > 0.55) ua *= 0.15;
      u = [0, 1, 2, 3].map(function (i) { return 1 - eio(lin(t, 15.7 + i * 0.06, 16.25 + i * 0.05)); });
    } else return false;
    if (ua <= 0) return true;
    var V = C.map(function (p, i) { return [lerp(S[i][0], p[0], u[i]), lerp(S[i][1], p[1], u[i])]; });
    var open = Math.min.apply(null, u);
    g.save(); g.globalAlpha = ua; g.strokeStyle = LINE; g.lineWidth = 1.6;
    g.beginPath(); for (k = 0; k < 4; k++) { g.moveTo(V[k][0], V[k][1]); g.lineTo(V[(k + 1) % 4][0], V[(k + 1) % 4][1]); } g.stroke();
    g.globalAlpha = ua * (1 - open) * 0.8; g.beginPath();                  /* the folded edges: a fan to the apex, one diagonal */
    for (k = 0; k < 4; k++) { g.moveTo(apex[0], apex[1]); g.lineTo(V[k][0], V[k][1]); }
    g.moveTo(V[0][0], V[0][1]); g.lineTo(V[2][0], V[2][1]); g.stroke();
    g.globalAlpha = ua; g.fillStyle = '#fff'; V.forEach(function (p) { g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); });
    g.restore();
    return true;
  }

  /* ---------------- one frame ---------------- */
  function drawAt(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH);
    var glassA = lin(t, 1.15, 1.6) * (1 - lin(t, 16.2, 16.6));                    /* smoked glass under everything */
    var whiteA = flick(t, 1.85, 2.15, 9) * (1 - eio(lin(t, 15.2, 15.7)));
    var ca = lin(t, 2.1, 2.2) * (1 - lin(t, 15.1, 15.35));                         /* content */
    var frameA = (t < 1.3 ? 0 : 1) * (1 - lin(t, 15.6, 15.75));                     /* panel edges (the wire takes over at the ends) */
    /* smoked glass with horizontal streaks */
    if (glassA > 0) {
      g.save(); g.globalAlpha = glassA * flick(t, 1.15, 1.6, 2);
      g.fillStyle = 'rgba(18,22,26,0.56)'; g.fillRect(X0, Y0, W, H);
      for (var k = 0; k < 7; k++) {
        var yy = Y0 + ((hash(k * 2.3) + t * (0.02 + hash(k) * 0.03)) % 1) * H, hh = 8 + hash(k * 9.1) * 40;
        var sg = g.createLinearGradient(0, yy, 0, yy + hh); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,' + (0.05 + hash(k * 4.4) * 0.09) + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sg; g.fillRect(X0, yy, W, hh);
      }
      var dg = g.createLinearGradient(X0, Y0, X0 + W, Y0 + H); dg.addColorStop(0, 'rgba(255,255,255,0.10)'); dg.addColorStop(0.45, 'rgba(255,255,255,0)'); dg.addColorStop(1, 'rgba(255,255,255,0.05)');
      g.fillStyle = dg; g.fillRect(X0, Y0, W, H);
      g.restore();
    }
    /* white pane */
    if (whiteA > 0) {
      g.save(); g.globalAlpha = whiteA;
      g.shadowColor = 'rgba(255,255,255,0.85)'; g.shadowBlur = 50;
      var gr = g.createRadialGradient(X0 + W * 0.5, Y0 + H * 0.42, 40, X0 + W / 2, Y0 + H / 2, W * 0.72);
      gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(1, 'rgba(222,228,233,0.94)');
      g.fillStyle = gr; g.fillRect(X0, Y0, W, H); g.shadowBlur = 0;
      if (t < 2.35) { g.fillStyle = 'rgba(255,255,255,' + (1 - lin(t, 1.95, 2.35)) * 0.8 + ')'; g.fillRect(X0, Y0, W, H); }   /* the flash */
      g.restore();
    }
    /* content */
    if (ca > 0) {
      drawLogo(g, t, ca);
      drawCity(g, t, lin(t, 4.7, 5.3) * ca);
      var mp = markPos(t);
      if (t >= 4.0) { g.globalAlpha = ca; mark(g, mp.x, mp.y, mp.s, INK, BRAND); g.globalAlpha = 1; }
      /* place */
      var pa = lin(t, 5.4, 5.6) * ca;
      if (pa > 0) {
        g.globalAlpha = pa; g.fillStyle = RED; g.fillRect(X0 + 30, Y0 + H - 54, 4, 30);
        text(g, decode(TXT.place, lin(t, 5.4, 6.2), 2), X0 + 44, Y0 + H - 38, 26, RED, { ls: 0.1, halo: 'rgba(248,249,250,0.9)', haloW: 6 });
        g.globalAlpha = 1;
      }
      /* name chip + red sub-chip over the target */
      var cu = lin(t, 9.2, 9.35) * ca;
      if (cu > 0 && CITY._tgt) {
        var tp = CITY._tgt, w1 = textW(g, TXT.target, 28, { ls: 0.12 }) + 34, x1 = tp[0] - w1 / 2, y1 = tp[1] - 118;
        g.globalAlpha = cu; g.fillStyle = CHAR; g.fillRect(x1, y1, w1, 46);
        text(g, decode(TXT.target, lin(t, 9.2, 9.8), 7), tp[0], y1 + 24, 28, '#fff', { align: 'center', ls: 0.12 });
        var su = lin(t, 12.3, 12.45);
        if (su > 0) {
          var w2 = textW(g, TXT.sub, 19, { ls: 0.14 }) + 28; g.globalAlpha = cu * su;
          g.fillStyle = RED; g.fillRect(tp[0] - w2 / 2, y1 + 50, w2, 32);
          text(g, decode(TXT.sub, lin(t, 12.3, 12.9), 8), tp[0], y1 + 66.5, 19, '#fff', { align: 'center', ls: 0.14 });
        }
        g.globalAlpha = 1;
      }
      drawCard(g, t, ca);
      /* top bar */
      var ta = lin(t, 1.5, 1.9) * ca + (t < 2.2 ? lin(t, 1.5, 1.9) : 0) * 0;
      if (ta > 0) {
        g.globalAlpha = ta; g.fillStyle = 'rgba(59,64,70,0.75)'; g.fillRect(X0 + 26, Y0 + 24, W * 0.2, 3); g.fillRect(X0 + 26 + W * 0.2, Y0 + 25, W * 0.22, 1);
        g.fillRect(X0 + W * 0.58, Y0 + 25, W * 0.42 - 70, 1); g.fillStyle = RED; g.fillRect(X0 + W - 70, Y0 + 24, 44, 3);
        g.globalAlpha = 1;
      }
    }
    /* INCOMING FEED: in the middle of the view, through the wire and the smoked glass, gone at the flash */
    var fa = flick(t, 0.0, 0.35, 1) * (1 - lin(t, 1.9, 1.95));
    if (fa > 0) { g.globalAlpha = fa; text(g, decode(TXT.feed, lin(t, 0.0, 0.5), 3), X0 + W * 0.5, Y0 + H * 0.47, 30, RED, { align: 'center', ls: 0.12 }); g.globalAlpha = 1; }
    /* edges + corner dots */
    var inWire = wire(g, t);
    if (!inWire && frameA > 0) {
      g.save(); g.globalAlpha = frameA; g.strokeStyle = LINE; g.lineWidth = 1.6; g.strokeRect(X0, Y0, W, H);
      g.fillStyle = '#fff'; [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H]].forEach(function (p) { g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); });
      g.restore();
    }
    /* left rail: hairline cells with corner dots */
    for (var r = 0; r < 5; r++) {
      var ra = flick(t, 1.3 + r * 0.08, 1.6 + r * 0.08, 20 + r) * (1 - lin(t, 15.2 + r * 0.04, 15.5 + r * 0.04));
      if (ra <= 0) continue;
      var rx = X0 - 104, ry = Y0 + 22 + r * 92, rw = 92, rh = 78;
      g.save(); g.globalAlpha = ra; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.3; g.strokeRect(rx, ry, rw, rh);
      g.fillStyle = '#fff'; [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]].forEach(function (p) { g.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
      var ix = rx + 30, iy = ry + rh / 2;
      if (r === 1) { g.fillStyle = '#fff'; g.fillRect(ix - 8, iy - 6, 12, 12); g.fillRect(ix + 10, iy - 1, 34, 2); }
      else { g.strokeStyle = r === 0 ? RED : '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(ix - 10, iy - 10); g.lineTo(ix + 10, iy + 10); g.moveTo(ix + 10, iy - 10); g.lineTo(ix - 10, iy + 10); g.stroke(); }
      g.restore();
    }
    var pa2 = lin(t, 1.3, 1.5) * (1 - lin(t, 15.2, 15.5));
    if (pa2 > 0) { g.globalAlpha = pa2; g.fillStyle = RED; g.fillRect(X0 - 40, Y0 - 14, 28, 6); g.globalAlpha = 1; }
    /* END OF TRANSMISSION */
    var ea = flick(t, 15.95, 16.3, 17) * (1 - lin(t, 16.75, 17.05));
    if (ea > 0) { g.globalAlpha = ea; text(g, decode(TXT.end, lin(t, 15.95, 16.5), 21), X0 + W / 2, Y0 + H * 0.5, 30, RED, { align: 'center', ls: 0.12 }); g.globalAlpha = 1; }
  }

  /* ---------------- the finished frame: the plane, tilted in perspective with a slow hand-held sway, in 1920x1080 ---------------- */
  var D = 2000;
  function rigAt(t, base) {
    base = base || {}; var sw = base.sway === false ? 0 : 1;
    return { ry: (base.ry == null ? -22 : base.ry) + sw * (Math.sin(t * 0.7) * 1.6 + Math.sin(t * 1.9) * 0.4), rx: (base.rx == null ? 6 : base.rx) + sw * Math.sin(t * 0.9 + 1) * 1.1,
             ox: (base.ox || 0) + sw * Math.sin(t * 0.5) * 10, oy: (base.oy || 0) + sw * Math.sin(t * 0.8 + 2) * 6, scale: base.scale || 0.76 };
  }
  function xf(rig, px, py) {
    var s = rig.scale, x = (px - PW / 2) * s, y = (py - PH / 2) * s, b = rig.rx * Math.PI / 180, y1 = y * Math.cos(b), z1 = y * Math.sin(b);
    var a2 = rig.ry * Math.PI / 180, x2 = x * Math.cos(a2) + z1 * Math.sin(a2), z2 = -x * Math.sin(a2) + z1 * Math.cos(a2);
    return [x2 + rig.ox, y1 + rig.oy, z2];
  }
  function proj(out, p) { var k = D / (D - p[2]); return [out.width / 2 + p[0] * k * out.width / 1920, out.height / 2 + p[1] * k * out.width / 1920, k]; }
  var GL = null;
  function glFor(w, h) {
    if (typeof document === 'undefined') return null;
    if (!GL) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true });
      if (!gl) return null;
      var vs = '#version 300 es\nin vec4 p; in vec2 uv; out vec2 v; void main(){ v = uv; gl_Position = p; }';
      var fs = '#version 300 es\nprecision highp float; in vec2 v; uniform sampler2D T; out vec4 o; void main(){ o = texture(T, v); }';
      var pr = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var sh = gl.createShader(q[0]); gl.shaderSource(sh, q[1]); gl.compileShader(sh); gl.attachShader(pr, sh); });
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
  function drawQuad(G, src, P) {          /* perspective-correct: each corner carries its own w */
    var gl = G.gl, w = G.cv.width, h = G.cv.height, d = [], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    [0, 1, 2, 0, 2, 3].forEach(function (i) { var q = 1 / P[i][2]; d.push((P[i][0] / w * 2 - 1) * q, (1 - P[i][1] / h * 2) * q, 0, q, uv[i][0], uv[i][1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  var PLANE = null;
  function compose(out, t, base, draw) {
    var o = out.getContext('2d'), rig = rigAt(t, base);
    if (!PLANE) { PLANE = document.createElement('canvas'); PLANE.width = PW; PLANE.height = PH; }
    (draw || drawAt)(PLANE.getContext('2d'), t);
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, out.width, out.height);
    var P = [[0, 0], [PW, 0], [PW, PH], [0, PH]].map(function (c) { return proj(out, xf(rig, c[0], c[1])); }), G = glFor(out.width, out.height);
    if (G) { G.gl.clearColor(0, 0, 0, 0); G.gl.clear(G.gl.COLOR_BUFFER_BIT); drawQuad(G, PLANE, P); o.drawImage(G.cv, 0, 0); }
    else {                                                                   /* no WebGL: an affine fit, still usable */
      o.setTransform((P[1][0] - P[0][0]) / PW, (P[1][1] - P[0][1]) / PW, (P[3][0] - P[0][0]) / PH, (P[3][1] - P[0][1]) / PH, P[0][0], P[0][1]);
      o.drawImage(PLANE, 0, 0); o.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  var FIELDS = [['feed', '标题'], ['place', '地点'], ['target', '目标'], ['sub', '副标'], ['card', '卡片']];
  /* shared with the other panels (scan.js) so every VIZOR hologram speaks the same visual language */
  var kit = { clamp: clamp, lin: lin, eo: eo, eio: eio, lerp: lerp, hash: hash, rng: rng, flick: flick, decode: decode, text: text, textW: textW, mark: mark, mix: mix,
              RED: RED, BRAND: BRAND, INK: INK, CHAR: CHAR, TEAL: TEAL, LINE: LINE, FONT: FONT, PW: PW, PH: PH, X0: X0, Y0: Y0, W: W, H: H };
  return { PW: PW, PH: PH, panel: { x: X0, y: Y0, w: W, h: H }, DUR: DUR, TXT: TXT, FIELDS: FIELDS, RY: 45, drawAt: drawAt, compose: compose, rigAt: rigAt, setImage: setImage, kit: kit };
})();
