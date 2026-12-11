/* VIZOR SCAN — the right-hand hologram for the desk film: a hardware scan of the PC beside it.
   Same visual language as VIZOR FEED (same opening: wireframe, smoked glass, white flash; same ending), mirrored for the
   right side of the desk (rail on the right, red end of the top bar on the left, panel turned the other way).
   Content: a CAD-style wireframe of a dual-chamber tower (radiator, pump, RAM, GPU, three intake fans, PSU shroud) turning on
   a projector ring; a red scan plane sweeps it top to bottom, each part flashes red and gets its tag as the plane passes;
   a telemetry column fills in as parts are read; INTEGRITY runs to 100 % and SYSTEM NOMINAL is stamped. */
var VizorScan = (function () {
  'use strict';
  var K = VizorFeed.kit, lin = K.lin, eo = K.eo, eio = K.eio, lerp = K.lerp, hash = K.hash, flick = K.flick, decode = K.decode, text = K.text, textW = K.textW;
  var PW = K.PW, PH = K.PH, X0 = K.X0, Y0 = K.Y0, W = K.W, H = K.H, DUR = 17.2;
  var RED = K.RED, INK = K.INK, CHAR = K.CHAR, LINE = K.LINE, BRAND = K.BRAND;
  /* the operator's own machine (from Windows: System > About and Device Manager); only what the system reports, nothing invented */
  var TXT = { feed: 'SYSTEM SCAN', place: 'HOST // VIZOR-HOST', host: 'HOST NODE', hostSub: 'VIZOR-HOST', end: 'SCAN COMPLETE', ok: 'SYSTEM NOMINAL',
              board: 'B850M EAGLE WIFI6E ICE', os: 'WINDOWS 11 PRO · 25H2', devId: '00000000-VIZOR-0000-0000-000000000001',
              cpu: 'RYZEN 5 9600X', cpuV: '6 CORES · 3.90 GHZ', gpu: 'RTX 4070 SUPER', gpuV: '12 GB', ram: 'MEMORY', ramV: '32 GB · 6400 MT/S',
              cool: 'COOLING', coolV: 'AIO · TOP RADIATOR', brace: 'GPU BRACE', braceV: 'IONIC COLUMN', fans: 'AIRFLOW', fansV: '3 SIDE · 1 BOTTOM' };
  var FIELDS = [['feed', '标题'], ['place', '左下标签'], ['hostSub', '主机名'], ['board', '主板'], ['devId', '设备 ID'], ['cpu', 'CPU'], ['gpu', '显卡'], ['ok', '结论']];

  /* ---------------- the model: line segments grouped by part ---------------- */
  var SEG = [], PARTS = {};
  function part(key, yTop, anchor) { PARTS[key] = { yTop: yTop, anchor: anchor, n0: SEG.length }; return key; }
  function seg(key, a, b) { SEG.push({ k: key, a: a, b: b }); }
  function box(key, x0, x1, y0, y1, z0, z1) {
    var c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { seg(key, c[e[0]], c[e[1]]); });
  }
  function circle(key, ctr, r, plane, n) {        /* plane: 'yz' | 'xz' | 'xy' */
    n = n || 22;
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      seg(key, pt(ctr, r, a0, plane), pt(ctr, r, a1, plane));
    }
  }
  function pt(c, r, a, plane) {
    var u = Math.cos(a) * r, v = Math.sin(a) * r;
    return plane === 'yz' ? [c[0], c[1] + u, c[2] + v] : plane === 'xz' ? [c[0] + u, c[1], c[2] + v] : [c[0] + u, c[1] + v, c[2]];
  }
  /* ---- the operator's case, from the walk-around video: panoramic white case, curved glass front corner, rounded top ---- */
  function arc(key, c, r, a0, a1, plane, n) { n = n || 10; for (var i = 0; i < n; i++) seg(key, pt(c, r, lerp(a0, a1, i / n), plane), pt(c, r, lerp(a0, a1, (i + 1) / n), plane)); }
  function outline(key, y, x0, x1, z0, z1, rFL) {         /* a horizontal outline with a rounded front-left corner */
    seg(key, [x0 + rFL, y, z1], [x1, y, z1]); seg(key, [x1, y, z1], [x1, y, z0]); seg(key, [x1, y, z0], [x0, y, z0]); seg(key, [x0, y, z0], [x0, y, z1 - rFL]);
    if (rFL > 0) arc(key, [x0 + rFL, y, z1 - rFL], rFL, Math.PI / 2, Math.PI, 'xz', 8);
  }
  part('case', 48, [15, 46, 15]);
  outline('case', 3.2, -15, 15, -21, 15, 5); outline('case', 44, -15, 15, -21, 15, 5); outline('case', 48, -11, 15, -21, 11, 1);
  [[15, -21], [15, 15], [-15, -21]].forEach(function (c) { seg('case', [c[0], 3.2, c[1]], [c[0], 44, c[1]]); });
  arc('case', [15, 44, 11], 4, 0, Math.PI / 2, 'yz', 6); arc('case', [-11, 44, -21], 4, Math.PI / 2, Math.PI, 'xy', 6);
  seg('case', [-15, 3.2, 10], [-15, 44, 10]); seg('case', [-10, 3.2, 15], [-10, 44, 15]);                    /* where the curved glass starts */
  seg('case', [-15, 30, 2], [-15, 40, -8]); seg('case', [-4, 38, 15], [6, 26, 15]); seg('case', [-1, 42, 15], [8, 33, 15]);   /* glass sheen */
  /* plinth with rounded front and the front ports */
  outline('case', 0, -16, 16, -22, 16, 6); seg('case', [16, 0, 16], [16, 3.2, 16]); seg('case', [-16, 0, -22], [-16, 3.2, -22]);
  [[-12, 'p'], [-10, 'p'], [-7.5, 'c'], [-5.5, 'c']].forEach(function (q) {
    if (q[1] === 'p') { seg('case', [q[0], 1.1, 16], [q[0] + 1.2, 1.1, 16]); seg('case', [q[0], 2.1, 16], [q[0] + 1.2, 2.1, 16]); }
    else circle('case', [q[0], 1.6, 16], 0.5, 'xy', 8);
  });
  /* radiator under the top glass, fans facing down */
  part('cool', 45, [-10, 43.5, -6]); box('cool', -10, 12, 42, 45, -13, 1);
  [-5, 2.5, 9].forEach(function (x) { circle('cool', [x, 42, -6], 3.4, 'xz', 16); });
  /* motherboard on the back wall, pump (ribbed cylinder), RAM */
  part('mb', 44, [-10, 44, -13]); box('mb', -10, 5, 14, 44, -13.5, -13);
  part('cpu', 35, [-1, 31, -6]);
  for (var rg = 0; rg < 7; rg++) circle('cpu', [-1, 31, -12.5 + rg * 1.05], 4, 'xy', 18);
  seg('cpu', [-5, 31, -12.5], [-5, 31, -6.2]); seg('cpu', [3, 31, -12.5], [3, 31, -6.2]); seg('cpu', [-1, 35, -12.5], [-1, 35, -6.2]); seg('cpu', [-1, 27, -12.5], [-1, 27, -6.2]);
  part('ram', 39, [-6, 39, -11]);
  for (var r = 0; r < 4; r++) { var x = -7.6 + r * 0.9; seg('ram', [x, 27, -13], [x, 27, -10.5]); seg('ram', [x, 27, -10.5], [x, 39, -10.5]); seg('ram', [x, 39, -10.5], [x, 39, -13]); }
  /* the two thick sleeved tubes: up from the pump, across under the radiator, looping down the left front */
  [0, 1.7].forEach(function (o) {
    var P = [[-1 + o, 35, -8], [-1 + o, 41, -8 + o], [-8, 41.5 - o * 0.4, -3 + o], [-13, 40 - o, 4 + o], [-12, 34 - o, 8], [-9, 30, 6 - o]], prev = P[0];
    for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i]; for (var k = 1; k <= 5; k++) { var u = k / 5, q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 0.6, lerp(a[2], b[2], u)]; seg('cool', prev, q); prev = q; } }
  });
  /* GPU: long, horizontal, out from the board; a row of diamond cut-outs on its front edge, the flower on its top */
  part('gpu', 22, [-14, 22, -1]); box('gpu', -14, 9, 17, 22, -13, -1);
  for (var d = 0; d < 9; d++) { var dx = -12 + d * 2.4, dy = 19.5; seg('gpu', [dx, dy - 0.7, -1], [dx + 0.7, dy, -1]); seg('gpu', [dx + 0.7, dy, -1], [dx, dy + 0.7, -1]); seg('gpu', [dx, dy + 0.7, -1], [dx - 0.7, dy, -1]); seg('gpu', [dx - 0.7, dy, -1], [dx, dy - 0.7, -1]); }
  for (var pe = 0; pe < 5; pe++) { var an = pe / 5 * Math.PI * 2; circle('gpu', [-2.5 + Math.cos(an) * 1.6, 22, -7 + Math.sin(an) * 1.6], 1.5, 'xz', 10); }
  [-9, -2.5, 4].forEach(function (x) { circle('gpu', [x, 17, -7], 4.2, 'xz', 18); });
  /* the little Ionic column holding the GPU up */
  part('brace', 17, [-8, 16.5, -5]);
  box('brace', -10, -6, 3.2, 4.4, -7, -3);
  for (var fl = 0; fl < 8; fl++) { var fa2 = fl / 8 * Math.PI * 2; seg('brace', [-8 + Math.cos(fa2) * 1.3, 4.4, -5 + Math.sin(fa2) * 1.3], [-8 + Math.cos(fa2) * 1.1, 15.4, -5 + Math.sin(fa2) * 1.1]); }
  circle('brace', [-8, 4.4, -5], 1.4, 'xz', 12); circle('brace', [-8, 15.4, -5], 1.2, 'xz', 12);
  box('brace', -10.2, -5.8, 15.4, 16.2, -6.3, -3.7); circle('brace', [-10.4, 15.7, -3.7], 0.7, 'xy', 8); circle('brace', [-5.6, 15.7, -3.7], 0.7, 'xy', 8);
  /* airflow: three big fans on the side bracket, one lying flat on the floor */
  part('fans', 42, [14, 23, -1]);
  box('fans', 13.6, 14.4, 4.5, 42, -7.5, 5.5);
  [11, 23, 35].forEach(function (y) { circle('fans', [14, y, -1], 5.4, 'yz', 22); circle('fans', [14, y, -1], 1.6, 'yz', 12); });
  box('fans', -7, 5, 3.2, 4.2, 0, 12); circle('fans', [-1, 4.2, 6], 5, 'xz', 20); circle('fans', [-1, 4.2, 6], 1.5, 'xz', 10);
  var SN = SEG.length;
  SEG.forEach(function (s, i) { s.i = i; s.yTop = Math.max(s.a[1], s.b[1]); s.yBot = Math.min(s.a[1], s.b[1]); });
  var FANS = [[14, 11, -1, 'yz', 5.4], [14, 23, -1, 'yz', 5.4], [14, 35, -1, 'yz', 5.4], [-1, 4.2, 6, 'xz', 5], [-5, 42, -6, 'xz', 3.4], [2.5, 42, -6, 'xz', 3.4], [9, 42, -6, 'xz', 3.4]];

  /* ---------------- camera ---------------- */
  function cam(t) {
    var yaw = (-44 + Math.max(0, t - 2.3) * 1.9 + 4 * Math.sin(t * 0.35)) * Math.PI / 180, pitch = 14 * Math.PI / 180, dist = 140;
    var Tg = [0, 23, -3], C = [Tg[0] + dist * Math.cos(pitch) * Math.sin(yaw), Tg[1] + dist * Math.sin(pitch), Tg[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    var F = nrm(sub(Tg, C)), R = nrm(cross(F, [0, 1, 0])), U = cross(R, F);
    return { C: C, F: F, R: R, U: U, f: 1500, cx: X0 + W * 0.33, cy: Y0 + H * 0.52 };
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function pj(c, p) { var v = sub(p, c.C), z = Math.max(1, dot(v, c.F)); return [c.cx + c.f * dot(v, c.R) / z, c.cy - c.f * dot(v, c.U) / z]; }

  /* scan plane: from just above the case to the floor */
  var S0 = 5.3, S1 = 9.3;
  function scanY(t) { return lerp(50, -1, eio(lin(t, S0, S1))); }
  function scannedAt(yTop) { var u = (50 - yTop) / 51; /* invert eio approximately by search */ var lo = S0, hi = S1; for (var k = 0; k < 18; k++) { var m = (lo + hi) / 2; if (scanY(m) > yTop) lo = m; else hi = m; } return hi; }
  /* left column: CPU, GPU, PSU; right column: memory, cooling */
  var TAGS = [['cpu', 'cpu', 'cpuV', -1], ['gpu', 'gpu', 'gpuV', -1], ['brace', 'brace', 'braceV', -1], ['ram', 'ram', 'ramV', 1], ['cool', 'cool', 'coolV', 1], ['fans', 'fans', 'fansV', 1]];
  Object.keys(PARTS).forEach(function (k) { PARTS[k].ts = scannedAt(PARTS[k].yTop); });

  function drawModel(g, t, a) {
    if (a <= 0) return;
    var c = cam(t), ys = scanY(t), scanning = t >= S0 && t <= S1 + 0.1;
    g.save(); g.beginPath(); g.rect(X0 + 1, Y0 + 60, W * 0.68, H - 62); g.clip(); g.globalAlpha = a;
    /* projector ring under the case */
    var ra = lin(t, 2.3, 2.9);
    if (ra > 0) {
      g.globalAlpha = a * ra;
      [30, 34, 37].forEach(function (rr, k) {
        g.strokeStyle = k === 1 ? 'rgba(59,64,70,0.55)' : 'rgba(59,64,70,0.25)'; g.lineWidth = k === 1 ? 1.6 : 1; g.beginPath();
        for (var i = 0; i <= 64; i++) { var an = i / 64 * Math.PI * 2, p = pj(c, [Math.cos(an) * rr, -0.2, Math.sin(an) * rr]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
        g.stroke();
      });
      for (var i = 0; i < 48; i++) {                                    /* ticks that turn the other way */
        var an = i / 48 * Math.PI * 2 - t * 0.25, p0 = pj(c, [Math.cos(an) * 34, -0.2, Math.sin(an) * 34]), p1 = pj(c, [Math.cos(an) * (i % 4 ? 35.2 : 36.6), -0.2, Math.sin(an) * (i % 4 ? 35.2 : 36.6)]);
        g.strokeStyle = i % 12 === 0 ? RED : 'rgba(59,64,70,0.5)'; g.lineWidth = i % 12 === 0 ? 2.4 : 1.2; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
      }
      g.globalAlpha = a;
    }
    /* the wireframe, drawn on segment by segment, then read by the scan */
    g.lineCap = 'round';
    SEG.forEach(function (s) {
      var st = 2.45 + s.i / SN * 1.9, u = eo(lin(t, st, st + 0.45)); if (u <= 0) return;
      var P = PARTS[s.k], hot = t >= P.ts && t < P.ts + 0.7, done = t >= P.ts + 0.7;
      var A = pj(c, s.a), B = pj(c, [lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u), lerp(s.a[2], s.b[2], u)]);
      if (hot) { g.strokeStyle = RED; g.lineWidth = 2.2; g.shadowColor = 'rgba(224,74,58,0.6)'; g.shadowBlur = 8; }
      else { g.strokeStyle = done ? 'rgba(20,22,25,0.85)' : 'rgba(59,64,70,0.55)'; g.lineWidth = s.k === 'case' ? 1.4 : 1.6; g.shadowBlur = 0; }
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    });
    g.shadowBlur = 0;
    /* fan blades turning */
    var fa = lin(t, 4.2, 4.6);
    if (fa > 0) {
      g.globalAlpha = a * fa; g.strokeStyle = 'rgba(59,64,70,0.6)'; g.lineWidth = 1.2;
      FANS.forEach(function (fn, k) {
        for (var b = 0; b < 7; b++) {
          var an = b / 7 * Math.PI * 2 + t * (k < 3 ? 7 : -9), c0 = [fn[0], fn[1], fn[2]];
          var p0 = pj(c, pt(c0, fn[4] * 0.3, an, fn[3])), p1 = pj(c, pt(c0, fn[4] * 0.9, an + 0.5, fn[3]));
          g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
        }
      });
      g.globalAlpha = a;
    }
    /* the scan plane */
    if (scanning) {
      var Q = [[-15, ys, -25], [15, ys, -25], [15, ys, 25], [-15, ys, 25]].map(function (p) { return pj(c, p); });
      g.fillStyle = 'rgba(224,74,58,0.10)'; g.beginPath(); Q.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill();
      g.strokeStyle = RED; g.lineWidth = 2; g.shadowColor = 'rgba(224,74,58,0.8)'; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0;
      var lab = Q[1]; text(g, 'Y ' + (ys < 0 ? '00.0' : (ys * 10).toFixed(0).padStart(3, '0')), lab[0] + 10, lab[1], 15, RED, { ls: 0.12 });
    }
    g.restore();
    return c;
  }

  /* ---------------- tags on the model: charcoal chip + red value chip, with a leader ---------------- */
  function drawTags(g, t, c, a) {
    if (!c || a <= 0) return;
    var col = { '-1': X0 + 34, '1': X0 + W * 0.53 }, slot = { '-1': 0, '1': 0 };
    TAGS.forEach(function (tg) {
      var P = PARTS[tg[0]], side = tg[3], k = slot[side]++;
      var u = lin(t, P.ts + 0.1, P.ts + 0.3); if (u <= 0) return;
      var anc = pj(c, P.anchor), y = Y0 + 150 + k * 210 + (side > 0 ? 60 : 0), x = col[side];
      var name = TXT[tg[1]], val = TXT[tg[2]], w1 = textW(g, name, 20, { ls: 0.12 }) + 24, w2 = textW(g, val, 15, { ls: 0.08 }) + 20, ww = Math.max(w1, w2);
      if (side > 0) x = Math.min(x, X0 + W * 0.70 - 40 - ww);                /* right column never runs into the telemetry */
      g.save(); g.globalAlpha = a * flick(t, P.ts + 0.1, P.ts + 0.35, k * 7 + side);
      var ex = side < 0 ? x + ww : x;
      g.strokeStyle = 'rgba(59,64,70,0.7)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex, y + 18); g.lineTo(lerp(ex, anc[0], 0.6), y + 18); g.lineTo(anc[0], anc[1]); g.stroke();
      g.fillStyle = RED; g.fillRect(anc[0] - 4, anc[1] - 4, 8, 8);
      g.fillStyle = CHAR; g.fillRect(x, y, w1, 36); text(g, decode(name, lin(t, P.ts + 0.1, P.ts + 0.6), k), x + 12, y + 18.5, 20, '#fff', { ls: 0.12 });
      var vu = lin(t, P.ts + 0.35, P.ts + 0.5);
      if (vu > 0) { g.globalAlpha *= vu; g.fillStyle = RED; g.fillRect(x, y + 40, w2, 28); text(g, decode(val, lin(t, P.ts + 0.35, P.ts + 0.9), k + 9), x + 10, y + 54.5, 15, '#fff', { ls: 0.08 }); }
      g.restore();
    });
  }

  /* ---------------- telemetry column ---------------- */
  /* [label, part whose scan reveals it, value, decimals, unit, kind]; kind 'bar' draws a usage bar instead of the activity line */
  var READ = [['CPU · 6 CORES', 'cpu', 3.90, 2, ' GHZ'], ['GPU · RTX 4070 SUPER', 'gpu', 12, 0, ' GB'], ['MEMORY · 6400 MT/S', 'ram', 32, 0, ' GB'], ['STORAGE · 1.30 / 2.75 TB', 'brace', 47, 0, '%', 'bar']];
  function drawTelemetry(g, t, a) {
    var ta = lin(t, 2.4, 2.7) * a; if (ta <= 0) return;
    var x0 = X0 + W * 0.70, x1 = X0 + W - 36, cw = x1 - x0;
    g.save(); g.globalAlpha = ta;
    g.fillStyle = 'rgba(59,64,70,0.35)'; g.fillRect(x0 - 26, Y0 + 60, 1.5, H - 100);
    var w1 = textW(g, TXT.host, 22, { ls: 0.14 }) + 26;
    g.fillStyle = CHAR; g.fillRect(x0, Y0 + 72, w1, 36); text(g, decode(TXT.host, lin(t, 2.4, 2.9), 3), x0 + 13, Y0 + 90.5, 22, '#fff', { ls: 0.14 });
    var w2 = textW(g, TXT.hostSub, 16, { ls: 0.12 }) + 22;
    g.fillStyle = RED; g.fillRect(x0, Y0 + 112, w2, 28); text(g, decode(TXT.hostSub, lin(t, 2.6, 3.2), 5), x0 + 11, Y0 + 126.5, 16, '#fff', { ls: 0.12 });
    var ia = lin(t, 2.9, 3.6);                                                       /* board, OS, device ID */
    text(g, decode(TXT.board, ia, 31), x0, Y0 + 160, 13, '#5c626a', { w: 600, ls: 0.12 });
    text(g, decode(TXT.os, lin(t, 3.0, 3.7), 32), x0, Y0 + 180, 13, '#5c626a', { w: 600, ls: 0.12 });
    text(g, decode(TXT.devId, lin(t, 3.1, 3.9), 33), x0, Y0 + 200, 11, '#868d95', { w: 500, ls: 0.06 });
    READ.forEach(function (rd, k) {
      var y = Y0 + 244 + k * 100, ts = PARTS[rd[1]].ts, on = lin(t, ts, ts + 0.6);
      text(g, rd[0], x0, y, 13, '#868d95', { w: 600, ls: 0.14 });
      var v = on > 0 ? (rd[2] * eo(on)).toFixed(rd[3]) : null;
      text(g, v == null ? '--' : v + rd[4], x1, y + 28, 32, v == null ? '#b9bfc5' : INK, { align: 'right', ls: 0.04 });
      if (rd[5] === 'bar') {                                                       /* storage: how full the drives are */
        var by = y + 56; g.fillStyle = 'rgba(59,64,70,0.15)'; g.fillRect(x0, by, cw, 8); g.fillStyle = INK; g.fillRect(x0, by, cw * 0.47 * eo(on), 8);
        return;
      }
      /* sparkline: scrolls; flat until the part has been read */
      var sy = y + 66, n = 48;
      g.strokeStyle = 'rgba(59,64,70,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, sy); g.lineTo(x1, sy); g.stroke();
      g.strokeStyle = on > 0 ? (k === 0 ? RED : INK) : 'rgba(59,64,70,0.3)'; g.lineWidth = 1.6; g.beginPath();
      for (var i = 0; i < n; i++) {
        var tt = Math.floor(t * 12) - (n - i), amp = on > 0 ? (0.35 + 0.65 * hash(tt * 0.37 + k * 11)) * Math.min(1, on * 2) : 0.04;
        var px = x0 + i / (n - 1) * cw, py = sy - amp * 22; i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.stroke();
    });
    /* integrity bar + stamp */
    var iy = Y0 + H - 168, iu = lin(t, S0, S1 + 0.3);
    text(g, 'INTEGRITY', x0, iy, 15, '#868d95', { w: 600, ls: 0.18 }); text(g, String(Math.round(iu * 100)).padStart(3, '0') + '%', x1, iy, 15, INK, { align: 'right', ls: 0.12 });
    g.fillStyle = 'rgba(59,64,70,0.15)'; g.fillRect(x0, iy + 16, cw, 6); g.fillStyle = iu >= 1 ? RED : INK; g.fillRect(x0, iy + 16, cw * iu, 6);
    for (var s2 = 1; s2 < 10; s2++) { g.fillStyle = 'rgba(243,245,247,0.9)'; g.fillRect(x0 + cw * s2 / 10 - 1, iy + 16, 2, 6); }
    var ok = lin(t, S1 + 0.4, S1 + 0.55);
    if (ok > 0) {
      g.globalAlpha = ta * flick(t, S1 + 0.4, S1 + 0.8, 13);
      var w3 = textW(g, TXT.ok, 24, { ls: 0.16 }) + 34;
      g.fillStyle = RED; g.fillRect(x0, iy + 46, w3, 46); text(g, decode(TXT.ok, lin(t, S1 + 0.4, S1 + 1.0), 4), x0 + 17, iy + 70, 24, '#fff', { ls: 0.16 });
    }
    g.restore();
  }

  /* ---------------- one frame (mirrored chrome; same opening and ending beats as the feed) ---------------- */
  function drawAt(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH);
    var glassA = lin(t, 1.15, 1.6) * (1 - lin(t, 16.2, 16.6)), whiteA = flick(t, 1.85, 2.15, 19) * (1 - eio(lin(t, 15.2, 15.7)));
    var ca = lin(t, 2.1, 2.2) * (1 - lin(t, 15.1, 15.35)), frameA = (t < 1.3 ? 0 : 1) * (1 - lin(t, 15.6, 15.75));
    if (glassA > 0) {
      g.save(); g.globalAlpha = glassA * flick(t, 1.15, 1.6, 12);
      g.fillStyle = 'rgba(18,22,26,0.56)'; g.fillRect(X0, Y0, W, H);
      for (var k = 0; k < 7; k++) {
        var yy = Y0 + ((hash(k * 3.7) + t * (0.02 + hash(k + 4) * 0.03)) % 1) * H, hh = 8 + hash(k * 6.1) * 40, sg = g.createLinearGradient(0, yy, 0, yy + hh);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,' + (0.05 + hash(k * 2.4) * 0.09) + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sg; g.fillRect(X0, yy, W, hh);
      }
      g.restore();
    }
    if (whiteA > 0) {
      g.save(); g.globalAlpha = whiteA; g.shadowColor = 'rgba(255,255,255,0.85)'; g.shadowBlur = 50;
      var gr = g.createRadialGradient(X0 + W * 0.45, Y0 + H * 0.42, 40, X0 + W / 2, Y0 + H / 2, W * 0.72);
      gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(1, 'rgba(222,228,233,0.94)');
      g.fillStyle = gr; g.fillRect(X0, Y0, W, H); g.shadowBlur = 0;
      if (t < 2.35) { g.fillStyle = 'rgba(255,255,255,' + (1 - lin(t, 1.95, 2.35)) * 0.8 + ')'; g.fillRect(X0, Y0, W, H); }
      g.restore();
    }
    if (ca > 0) {
      var c = drawModel(g, t, ca);
      drawTags(g, t, c, ca);
      drawTelemetry(g, t, ca);
      /* mark at the top, mirrored top bar (red end on the left) */
      var ta = lin(t, 2.2, 2.6) * ca;
      g.globalAlpha = ta; K.mark(g, X0 + W / 2, Y0 + 26, 34, INK, BRAND);
      g.fillStyle = 'rgba(59,64,70,0.75)'; g.fillRect(X0 + W - 26 - W * 0.2, Y0 + 24, W * 0.2, 3); g.fillRect(X0 + W * 0.58, Y0 + 25, W * 0.22, 1);
      g.fillRect(X0 + 70, Y0 + 25, W * 0.42 - 70, 1); g.fillStyle = RED; g.fillRect(X0 + 26, Y0 + 24, 44, 3);
      var pa = lin(t, 3.0, 3.2) * ca;
      g.globalAlpha = pa; g.fillStyle = RED; g.fillRect(X0 + 30, Y0 + H - 54, 4, 30);
      text(g, decode(TXT.place, lin(t, 3.0, 3.8), 2), X0 + 44, Y0 + H - 38, 26, RED, { ls: 0.1, halo: 'rgba(248,249,250,0.9)', haloW: 6 });
      g.globalAlpha = 1;
    }
    var fa = flick(t, 0.0, 0.35, 6) * (1 - lin(t, 1.9, 1.95));
    if (fa > 0) { g.globalAlpha = fa; text(g, decode(TXT.feed, lin(t, 0, 0.5), 3), X0 + W * 0.5, Y0 + H * 0.47, 30, RED, { align: 'center', ls: 0.12 }); g.globalAlpha = 1; }
    if (!wire(g, t) && frameA > 0) {
      g.save(); g.globalAlpha = frameA; g.strokeStyle = LINE; g.lineWidth = 1.6; g.strokeRect(X0, Y0, W, H);
      g.fillStyle = '#fff'; [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H]].forEach(function (p) { g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); }); g.restore();
    }
    /* rail on the right */
    for (var r = 0; r < 5; r++) {
      var ra = flick(t, 1.3 + r * 0.08, 1.6 + r * 0.08, 30 + r) * (1 - lin(t, 15.2 + r * 0.04, 15.5 + r * 0.04)); if (ra <= 0) continue;
      var rx = X0 + W + 12, ry = Y0 + 22 + r * 92, rw = 92, rh = 78;
      g.save(); g.globalAlpha = ra; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.3; g.strokeRect(rx, ry, rw, rh);
      g.fillStyle = '#fff'; [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]].forEach(function (p) { g.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
      var ix = rx + rw - 30, iy = ry + rh / 2;
      if (r === 1) { g.fillStyle = '#fff'; g.fillRect(ix - 4, iy - 6, 12, 12); g.fillRect(ix - 42, iy - 1, 34, 2); }
      else if (r === 3) { g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(ix, iy, 10, 0, Math.PI * 2); g.stroke(); }
      else { g.strokeStyle = r === 0 ? RED : '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(ix - 10, iy - 10); g.lineTo(ix + 10, iy + 10); g.moveTo(ix + 10, iy - 10); g.lineTo(ix - 10, iy + 10); g.stroke(); }
      g.restore();
    }
    var pa2 = lin(t, 1.3, 1.5) * (1 - lin(t, 15.2, 15.5));
    if (pa2 > 0) { g.globalAlpha = pa2; g.fillStyle = RED; g.fillRect(X0 + W + 12, Y0 - 14, 28, 6); g.globalAlpha = 1; }
    var ea = flick(t, 15.95, 16.3, 27) * (1 - lin(t, 16.75, 17.05));
    if (ea > 0) { g.globalAlpha = ea; text(g, decode(TXT.end, lin(t, 15.95, 16.5), 22), X0 + W / 2, Y0 + H * 0.5, 30, RED, { align: 'center', ls: 0.12 }); g.globalAlpha = 1; }
  }
  /* the wireframe opening/closing, mirrored: it unfolds from the right */
  function wire(g, t) {
    var C = [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 + H], [X0, Y0 + H]], S, u, apex, ua;
    if (t < 1.4) {
      S = [[X0 + W * 0.70, Y0 + H * 0.47], [X0 + W * 0.80, Y0 + H * 0.34], [X0 + W * 0.87, Y0 + H * 0.57], [X0 + W * 0.78, Y0 + H * 0.66]];
      apex = [X0 + W * 0.91, Y0 + H * 0.42]; ua = flick(t, 0.08, 0.4, 15);
      u = [1, 0, 3, 2].map(function (i) { return eio(lin(t, 0.5 + i * 0.07, 1.2 + i * 0.05)); });
    } else if (t > 15.6) {
      S = [[X0 + W * 0.44, Y0 + H * 0.50], [X0 + W * 0.54, Y0 + H * 0.40], [X0 + W * 0.60, Y0 + H * 0.52], [X0 + W * 0.53, Y0 + H * 0.62]];
      apex = [X0 + W * 0.64, Y0 + H * 0.42]; ua = 1 - lin(t, 16.55, 16.75); if (t > 16.4 && hash(Math.floor(t * 30) + 3) > 0.55) ua *= 0.15;
      u = [1, 0, 3, 2].map(function (i) { return 1 - eio(lin(t, 15.7 + i * 0.06, 16.25 + i * 0.05)); });
    } else return false;
    if (ua <= 0) return true;
    var V = C.map(function (p, i) { return [lerp(S[i][0], p[0], u[i]), lerp(S[i][1], p[1], u[i])]; }), open = Math.min.apply(null, u), k;
    g.save(); g.globalAlpha = ua; g.strokeStyle = LINE; g.lineWidth = 1.6;
    g.beginPath(); for (k = 0; k < 4; k++) { g.moveTo(V[k][0], V[k][1]); g.lineTo(V[(k + 1) % 4][0], V[(k + 1) % 4][1]); } g.stroke();
    g.globalAlpha = ua * (1 - open) * 0.8; g.beginPath(); for (k = 0; k < 4; k++) { g.moveTo(apex[0], apex[1]); g.lineTo(V[k][0], V[k][1]); }
    g.moveTo(V[1][0], V[1][1]); g.lineTo(V[3][0], V[3][1]); g.stroke();
    g.globalAlpha = ua; g.fillStyle = '#fff'; V.forEach(function (p) { g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); }); g.restore();
    return true;
  }
  return { PW: PW, PH: PH, DUR: DUR, TXT: TXT, FIELDS: FIELDS, RY: -45, drawAt: drawAt, setImage: function () {},
           compose: function (out, t, base) { return VizorFeed.compose(out, t, base, drawAt); }, rigAt: VizorFeed.rigAt };
})();
