// Alle Zeichnungen: Inseln, Bauteile, Geschosse. Einheit: 1 Feld = 100 breit, 50 hoch, Ursprung = Feldmitte.
(() => {
const INK = '#2a1a4a';
const TAU = Math.PI * 2;
const iso = (x, y, z = 0) => [(x - y) * 50, (x + y) * 25 - z];

function shape(c, pts, fill, lw = 3.5) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, lw = 3.5) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
// Quader mit drei sichtbaren Seiten. Licht kommt von links oben.
function box(c, x0, x1, y0, y1, z0, z1, top, left, right, lw) {
  shape(c, [iso(x0, y1, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x0, y1, z1)], left, lw);
  shape(c, [iso(x1, y1, z0), iso(x1, y0, z0), iso(x1, y0, z1), iso(x1, y1, z1)], right, lw);
  shape(c, [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)], top, lw);
}
function tube(c, x0, y0, x1, y1, w, fill, light) {
  c.lineCap = 'round';
  for (const [col, lw] of [[INK, w + 7], [fill, w]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  if (light) { c.strokeStyle = light; c.lineWidth = w * .25; c.beginPath(); c.moveTo(x0, y0 - w * .24); c.lineTo(x1, y1 - w * .24); c.stroke(); }
}
function eyes(c, x, y, r, o, gap = 1.15) {
  for (const s of [-1, 1]) {
    if (o.stun > 0) { // Kringelaugen
      c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; const q = r * .7, ex = x + s * r * gap;
      c.beginPath(); c.moveTo(ex - q, y - q); c.lineTo(ex + q, y + q); c.moveTo(ex + q, y - q); c.lineTo(ex - q, y + q); c.stroke(); continue;
    }
    const zu = o.blink ? .12 : 1;
    ell(c, x + s * r * gap, y, r, r * 1.15 * zu, '#fff', 2.5);
    if (!o.blink) ell(c, x + s * r * gap + r * .3 * o.dir, y - r * .15 * o.dir, r * .48, r * .55, INK, 0);
  }
}
function flame(c, x, y, s, t) {
  const w = Math.sin(t * 13 + x) * 4 * s;
  for (const [k, col] of [[1, '#ff5a1f'], [.62, '#ffb020'], [.32, '#fff3a0']]) {
    const q = s * k;
    c.beginPath(); c.moveTo(x - 13 * q, y); c.bezierCurveTo(x - 20 * q, y - 20 * q, x - 4 * q + w * k, y - 24 * q, x + w * k, y - 44 * q);
    c.bezierCurveTo(x + 6 * q, y - 26 * q, x + 20 * q, y - 18 * q, x + 13 * q, y); c.quadraticCurveTo(x, y + 8 * q, x - 13 * q, y); c.closePath();
    c.fillStyle = col; c.fill(); if (k === 1) { c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
  }
}
function chicken(c, x, y, s, o) { // o.flap: Flügelschlag, o.dir: Blickrichtung
  c.save(); c.translate(x, y); c.scale(s * (o.dir < 0 ? -1 : 1), s); if (o.rot) c.rotate(o.rot);
  c.beginPath(); c.moveTo(-16, -2); c.quadraticCurveTo(-34, -10, -31, -25); c.quadraticCurveTo(-20, -22, -10, -12); c.closePath(); c.fillStyle = '#e8ddf2'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke();
  for (const k of [[8, -36], [15, -39], [21, -34]]) ell(c, k[0], k[1], 5, 6, '#ff3b4e', 3);
  c.beginPath(); c.moveTo(-20, -4); c.bezierCurveTo(-22, 16, 18, 20, 23, -4); c.bezierCurveTo(28, -20, 27, -35, 14, -35); c.bezierCurveTo(1, -35, 4, -16, -8, -15); c.bezierCurveTo(-16, -14, -20, -12, -20, -4);
  c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3.5; c.stroke();
  shape(c, [[25, -26], [39, -20], [25, -16]], '#ffa51f', 3);
  ell(c, 27, -12, 4, 6, '#ff3b4e', 2.5); ell(c, 17, -25, 5.5, 6, '#fff', 2.5); ell(c, 19, -25, 2.8, 3.2, INK, 0);
  c.save(); c.translate(-2, -4); c.rotate(o.flap || 0); c.beginPath(); c.ellipse(-5, 2, 13, 8, -.3, 0, TAU); c.fillStyle = '#efe6f7'; c.fill(); c.lineWidth = 3; c.stroke(); c.restore();
  c.restore();
}
function bubble(c, x, y, r, a = 1) {
  c.globalAlpha = a * .28; ell(c, x, y, r, r, '#bdf3ff', 0); c.globalAlpha = a;
  c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = '#ff9ae0'; c.beginPath(); c.arc(x, y, r * .84, .3, 1.2); c.stroke();
  c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .78, 3.5, 4.3); c.stroke(); c.globalAlpha = 1;
}
const shade = (c, rx = 40, ry = 19) => { c.globalAlpha = .22; ell(c, 5, 3, rx, ry, INK, 0); c.globalAlpha = 1; };

const DRAW = {
  holz(c) {
    shade(c, 46, 18);
    for (let i = 0; i < 4; i++) {
      const [x, y] = iso(-.36 + i * .24, 0), h = 44 + (i % 2) * 7;
      shape(c, [[x - 11, y + 2], [x - 11, y - h], [x, y - h - 15], [x + 11, y - h], [x + 11, y + 2], [x, y + 7]], '#c98142');
      c.fillStyle = '#e8a862'; c.fillRect(x - 8.5, y - h + 2, 6, h - 2);
      c.strokeStyle = '#8d5428'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 4, y - h + 14); c.lineTo(x + 4, y - h + 26); c.stroke();
    }
    const a = iso(-.44, .1, 24), b = iso(.44, .1, 24); tube(c, a[0], a[1], b[0], b[1], 6, '#9c5c2c');
    for (const q of [-.3, .3]) { const [x, y] = iso(q, .1, 24); ell(c, x, y, 2.4, 2.4, '#ffe29a', 0); }
  },
  stein(c) {
    shade(c, 48, 20);
    box(c, -.46, .46, -.2, .2, 0, 44, '#d8dcec', '#b1b7d1', '#8087a8');
    for (const x of [-.46, -.12, .22]) box(c, x, x + .24, -.2, .2, 44, 58, '#e8ebf6', '#bcc2da', '#8d94b4', 3);
    c.strokeStyle = '#7f86a8'; c.lineWidth = 2.5; c.lineCap = 'round';
    for (const [x, z, l] of [[-.4, 30, .3], [.05, 30, .32], [-.2, 15, .4], [.3, 16, .1]]) { const a = iso(x, .2, z), b = iso(x + l, .2, z); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    ell(c, ...iso(-.4, .2, 2), 9, 6, '#6fc04a', 2.5);
  },
  kanone(c, o) {
    shade(c);
    const k = Math.max(0, 1 - o.kick * 4) * 10 * o.dir, f = o.dir;
    ell(c, 0, -2, 33, 17, '#6d4bc4'); ell(c, 0, -9, 33, 17, '#9673f0');
    const bx = -9 * f - k, by = f > 0 ? -20 + k * .5 : -32 + k * .5, mx = 27 * f - k, my = by + (f > 0 ? -26 : 22);
    if (f < 0) eyes(c, bx + 6, by - 17, 7.5, o);
    tube(c, bx, by, mx, my, 27, '#ffb52b', '#ffe08a');
    ell(c, mx, my, 15.5, 15.5, '#ff8a1c'); ell(c, mx + 2 * f, my - 1 * f, 9, 9, '#4a2a18', 3);
    if (o.kick > .5) ell(c, mx + 2 * f, my - 1, 6, 5, '#d9a55b', 2);
    if (f > 0) eyes(c, bx - 1, by - 17, 7.5, o);
    ell(c, -14, -7, 11, 11, '#ff5d73'); ell(c, -14, -7, 4, 4, '#fff', 2.5);
  },
  chili(c, o) {
    shade(c, 34, 17);
    shape(c, [[-24, -16], [24, -16], [17, 6], [0, 11], [-17, 6]], '#d9713a'); ell(c, 0, -16, 25, 10, '#f09a58'); ell(c, 0, -16, 18, 6, '#5a3420', 0);
    c.save(); c.translate(0, -16); const q = Math.max(0, 1 - o.kick * 4); c.scale(o.dir * (1 + q * .14), 1 - q * .1); c.rotate(Math.sin(o.t * 2.4 + o.seed) * .05 + q * .15);
    c.beginPath(); c.moveTo(-15, 0); c.bezierCurveTo(-28, -30, -22, -62, 2, -64); c.bezierCurveTo(27, -64, 27, -34, 19, -20); c.bezierCurveTo(15, -10, 13, -6, 13, 0); c.quadraticCurveTo(0, 7, -15, 0);
    c.fillStyle = '#f5313f'; c.fill(); c.save(); c.clip(); c.fillStyle = '#c0163a'; c.beginPath(); c.ellipse(24, -20, 14, 40, 0, 0, TAU); c.fill(); c.fillStyle = '#ff8d86'; c.beginPath(); c.ellipse(-13, -46, 4, 10, .4, 0, TAU); c.fill(); c.restore(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(-17, -58); c.quadraticCurveTo(-8, -72, -4, -84); c.lineTo(6, -82); c.quadraticCurveTo(8, -70, 21, -57); c.quadraticCurveTo(12, -60, 8, -53); c.quadraticCurveTo(2, -62, -4, -53); c.quadraticCurveTo(-8, -62, -17, -58); c.fillStyle = '#4db848'; c.fill(); c.stroke();
    ell(c, 9, -21, 8 + q * 3, 6 + q * 6, '#5b0c24', 3); if (o.stun <= 0) flame(c, 13, -17, .32 + q * .5, o.t + o.seed);
    c.restore(); eyes(c, 3 * o.dir, -55, 7.5, o);
  },
  wasser(c, o) {
    shade(c, 34, 17);
    const q = Math.max(0, 1 - o.kick * 3), pull = Math.min(1, o.kick / 1.2) * 8;
    ell(c, 0, 0, 28, 13, '#8a5a34'); ell(c, 0, -5, 28, 13, '#b98150');
    tube(c, 0, -8, 0, -28, 11, '#c98142', '#eab679'); tube(c, 0, -28, -21, -54, 9, '#c98142', '#eab679'); tube(c, 0, -28, 21, -54, 9, '#c98142', '#eab679');
    const bx = -pull * o.dir + q * 12 * o.dir, by = -46 + pull - q * 6;
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-21, -54); c.lineTo(bx, by + 6); c.lineTo(21, -54); c.stroke(); c.strokeStyle = '#ff6fae'; c.lineWidth = 2.5; c.stroke();
    if (o.kick > .5) { balloon(c, bx, by - 6, 1); eyes(c, bx, by - 8, 5.5, o); }
  },
  windrad(c, o) {
    shade(c, 30, 15);
    shape(c, [[-19, 0], [-11, -56], [11, -56], [19, 0], [0, 9]], '#fff4dc');
    c.save(); c.beginPath(); c.moveTo(-19, 0); c.lineTo(-11, -56); c.lineTo(11, -56); c.lineTo(19, 0); c.lineTo(0, 9); c.clip(); c.fillStyle = '#e6cfa8'; c.fillRect(5, -60, 20, 80); c.fillStyle = '#ff5d73'; c.fillRect(-20, -26, 40, 9); c.restore();
    shape(c, [[-15, -54], [0, -76], [15, -54], [0, -48]], '#ff5d73');
    eyes(c, 0, -37, 5.5, o); ell(c, 0, -3, 6, 7, '#8a5a34', 2.5);
    c.save(); c.translate(0, -58); c.scale(.92, 1); c.rotate(o.t * 5);
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); shape(c, [[-3, 0], [-2, -37], [13, -33], [6, 0]], i % 2 ? '#5fd0f5' : '#ffd23f', 3); }
    ell(c, 0, 0, 6, 6, '#fff', 3); c.restore();
  },
  blase(c, o) {
    shade(c, 40, 19);
    const q = Math.max(0, 1 - o.kick * 2);
    box(c, -.3, .3, -.3, .3, 0, 32 - q * 5, '#ff9fd6', '#ff74bd', '#d2499a');
    eyes(c, -14, -11, 6, o); c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(-14, -3, 5, .2, 2.6); c.stroke();
    ell(c, 15, -8, 6, 7, '#ffe36b', 3);
    tube(c, 0, -32, 0, -44, 6, '#ffe36b'); c.lineWidth = 10; c.strokeStyle = INK; c.beginPath(); c.arc(0, -57, 13, 0, TAU); c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#ffe36b'; c.stroke();
    for (let i = 0; i < 3; i++) { const p = (o.t * .35 + i / 3 + o.seed) % 1; bubble(c, Math.sin(p * 7 + i * 2) * 14, -58 - p * 36, 4 + p * 7, 1 - p); }
  },
  huhn(c, o) {
    shade(c, 42, 19);
    const f = o.dir, q = Math.max(0, 1 - o.kick * 2.4);
    box(c, -.3, .3, -.3, .3, 0, 13, '#e0a162', '#c98142', '#99582a');
    const a = q * 1.1; c.save(); c.translate(6 * f, -15); c.rotate(-f * (.5 - a));
    tube(c, 0, 0, 0, -28, 8, '#a8683a', '#d99a62'); c.restore();
    const sx = 6 * f - Math.sin(.5 - a) * 30 * f, sy = -15 - Math.cos(.5 - a) * 30;
    shape(c, [[sx - 21, sy - 6], [sx + 21, sy - 6], [sx + 13, sy + 9], [sx - 13, sy + 9]], '#ffd76a');
    if (o.kick > .7) chicken(c, sx, sy - 14 + Math.abs(Math.sin(o.t * 3 + o.seed)) * -3, .78, { dir: f, flap: Math.sin(o.t * 6) * .15 });
    c.beginPath(); c.moveTo(sx - 21, sy - 6); c.lineTo(sx + 21, sy - 6); c.lineTo(sx + 13, sy + 9); c.lineTo(sx - 13, sy + 9); c.closePath(); c.fillStyle = '#ffd76a'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
  },
  bienen(c, o) {
    shade(c, 34, 17);
    const q = Math.max(0, 1 - o.kick * 3), w = 1 + q * .1;
    box(c, -.24, .24, -.24, .24, 0, 9, '#e0a162', '#c98142', '#99582a', 3);
    for (const [y, rx, ry] of [[-14, 25, 11], [-26, 27, 12], [-38, 23, 11], [-49, 15, 9]]) { ell(c, 0, y, rx * w, ry, '#ffc93c'); ell(c, -rx * .35, y - 3, rx * .3, 3, '#ffe99a', 0); }
    ell(c, 0, -13, 7, 7, '#5a3420', 3); eyes(c, 0, -34, 6.5, o);
    for (let i = 0; i < 2; i++) { const a = o.t * 2.4 + i * 3.1 + o.seed; bee(c, Math.cos(a) * 34, -44 + Math.sin(a * 1.7) * 13, .6, o.t); }
  },
  schnee(c, o) {
    shade(c, 34, 17);
    const q = Math.max(0, 1 - o.kick * 3), f = o.dir;
    ell(c, 0, -10, 27, 21, '#fff'); c.save(); c.beginPath(); c.ellipse(0, -10, 25, 19, 0, 0, TAU); c.clip(); ell(c, 15, 2, 24, 16, '#cdeaf7', 0); c.restore();
    tube(c, 17 * f, -24, (30 - q * 12) * f, -46 - q * 10, 5, '#9c5c2c'); if (o.kick > .6) ell(c, 32 * f, -52, 9, 9, '#eafaff', 3);
    ell(c, 0, -42, 19, 18, '#fff'); eyes(c, 0, -45, 6, o); shape(c, [[2 * f, -39], [20 * f, -35], [2 * f, -32]], '#ff8a1c', 3);
    shape(c, [[-19, -27], [19, -27], [16, -20], [-16, -20]], '#ff4d6a', 3); ell(c, 0, -59, 17, 5, '#3b5bd6', 3); shape(c, [[-11, -61], [-9, -77], [9, -77], [11, -61]], '#5b7bf0', 3);
  },
  torte(c, o) {
    shade(c, 40, 19);
    const q = Math.max(0, 1 - o.kick * 3), f = o.dir;
    ell(c, 0, 0, 34, 16, '#7a4fd0'); ell(c, 0, -6, 34, 16, '#a27bf0');
    shape(c, [[-25, -8], [-20 - q * 3, -40 + q * 6], [20 + q * 3, -40 + q * 6], [25, -8], [0, 2]], '#ff9fd6'); ell(c, 0, -40 + q * 6, 21, 9, '#ffd3ec'); ell(c, 0, -40 + q * 6, 14, 5, '#7a2d5e', 0);
    eyes(c, 0, -22, 7, o); if (o.kick > .7) cake(c, 0, -47, .8);
  },
  robo(c, o) {
    shade(c, 34, 17);
    const q = Math.max(0, 1 - o.kick * 2), f = o.dir;
    ell(c, -13, 0, 10, 7, '#5a5f80'); ell(c, 13, 0, 10, 7, '#5a5f80');
    box(c, -.22, .22, -.22, .22, 5, 32, '#bff0e4', '#6fd6c0', '#3ba391');
    tube(c, 20 * f, -22, (33 + q * 4) * f, -34 - q * 16, 6, '#c6cbe0'); c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.arc((35 + q * 4) * f, -42 - q * 16, 7, 2.4, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke();
    shape(c, [[-20, -36], [-20, -60], [20, -60], [20, -36]], '#8ee6d3'); eyes(c, 0, -48, 7, o);
    tube(c, 0, -62, 0, -72, 3, '#c6cbe0'); ell(c, 0, -76, 5.5, 5.5, Math.sin(o.t * 5) > 0 || q ? '#ff4d6a' : '#ffb0bc', 3);
  },
  magnet(c, o) {
    shade(c, 34, 17); shape(c, [[-22, 0], [-13, -26], [13, -26], [22, 0], [0, 10]], '#8087a8'); c.fillStyle = '#5a5f80'; c.beginPath(); c.moveTo(4, -24); c.lineTo(12, -24); c.lineTo(19, 0); c.lineTo(4, 7); c.fill();
    const u = (w, col) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-17, -72); c.lineTo(-17, -46); c.arc(0, -46, 17, Math.PI, 0, true); c.lineTo(17, -72); c.stroke(); };
    u(20, INK); u(13, '#ff4d6a'); for (const x of [-17, 17]) shape(c, [[x - 7, -74], [x + 7, -74], [x + 7, -62], [x - 7, -62]], '#fff', 3);
    eyes(c, 0, -31, 6, o); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#ffd23f'; const p = Math.sin(o.t * 6) * 3; c.beginPath(); c.moveTo(-8, -80 - p); c.lineTo(-3, -74 - p); c.lineTo(3, -82 - p); c.lineTo(8, -76 - p); c.stroke();
  },
  stachel(c, o) {
    shade(c, 40, 18); const st = [];
    for (let i = 0; i < 22; i++) { const a = Math.PI + (i / 21) * Math.PI, q = i % 2 ? 1.28 : .98; st.push([Math.cos(a) * 33 * q, -4 + Math.sin(a) * 42 * q]); }
    shape(c, [...st, [30, 2], [0, 10], [-30, 2]], '#4db848'); ell(c, -12, -26, 7, 11, '#8fdc79', 0); eyes(c, 2, -20, 7, o);
    c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = INK; c.beginPath(); c.moveTo(-6, -6); c.lineTo(10, -6); c.stroke(); ell(c, 14, -44, 7, 6, '#ff7ac0', 3); ell(c, 14, -44, 2.4, 2, '#ffe14d', 0);
  },
  trampolin(c, o) {
    shade(c, 42, 20); const q = Math.max(0, 1 - o.kick * 3) * Math.sin(o.kick * 20) * 7;
    for (const x of [-28, 0, 28]) tube(c, x, -16 + (x ? 0 : 9), x * 1.08, 2 + (x ? 0 : 6), 5, '#8087a8');
    ell(c, 0, -20, 40, 19, '#ff8a1c', 4); ell(c, 0, -21, 30, 13, '#3b5bd6', 3); ell(c, 0, -21 + q * .5, 17, 7, '#7d9bff', 0); eyes(c, 0, -24 + q, 6, o);
  },
  esel(c, o) {
    shade(c, 40, 18); const f = o.dir, w = Math.sin(o.t * 2 + o.seed) * 3;
    for (const x of [-17, -7, 9, 18]) tube(c, x, -14, x, 1, 6, '#9a8fae'); ell(c, 0, -22, 27, 15, '#b7adca');
    tube(c, 18 * f, -28, 25 * f, -44, 13, '#b7adca'); ell(c, 29 * f, -50, 14, 11, '#b7adca'); ell(c, 38 * f, -46, 8, 7, '#efe6f7', 3);
    for (const x of [20, 28]) { c.save(); c.translate(x * f, -58); c.rotate((x === 20 ? -.25 : .12) * f + w * .03); ell(c, 0, -10, 4.5, 12, '#d6cde4', 3); c.restore(); }
    eyes(c, 27 * f, -53, 4.2, o); shape(c, [[-14, -36], [10, -36], [14, -20], [-18, -20]], '#ff4d6a', 3); for (const x of [-7, 3]) ell(c, x, -39, 7, 6, '#ffd23f', 3);
  },
  dreier(c, o) {
    shade(c); const f = o.dir, k = Math.max(0, 1 - o.kick * 4) * 8;
    ell(c, 0, -2, 36, 18, '#2c3f7a'); ell(c, 0, -9, 36, 18, '#4866c4');
    for (const [dx, dy] of f > 0 ? [[-13, -7], [0, 0], [13, 7]] : [[13, -7], [0, 0], [-13, 7]]) { const x = dx - k * f * .6, y = dy - 20, mx = x + 22 * f, my = y - 19 * (f > 0 ? 1 : -.8); tube(c, x - 5 * f, y, mx, my, 15, '#5a5f80', '#a9aecb'); ell(c, mx, my, 9, 9, '#ffc928', 3); ell(c, mx, my, 5, 5, INK, 0); }
    eyes(c, -12 * f, -34, 7, o); ell(c, -17 * f, -6, 9, 9, '#c98142', 3);
  },
  papagei(c, o) {
    shade(c, 32, 16); tube(c, 0, 0, 0, -26, 9, '#a8683a', '#d99a62');
    shape(c, [[-27, -36], [27, -36], [19, -20], [-19, -20]], '#e0a162'); c.lineWidth = 2.5; c.strokeStyle = '#9c5c2c'; c.beginPath(); c.moveTo(-21, -30); c.lineTo(20, -26); c.moveTo(-17, -24); c.lineTo(22, -32); c.stroke();
    if (o.kick > .6) parrot(c, 0, -48 + Math.sin(o.t * 4 + o.seed) * 2, .95, o.dir, .1); shape(c, [[-27, -36], [27, -36], [25, -31], [-25, -31]], '#f0bd84', 3);
  },
  zauber(c, o) {
    shade(c, 32, 16); const q = Math.max(0, 1 - o.kick * 3);
    shape(c, [[-21, 0], [-16, -44], [16, -44], [21, 0], [0, 10]], '#b9a8f0'); c.fillStyle = '#8f7ad8'; c.beginPath(); c.moveTo(4, -43); c.lineTo(15, -43); c.lineTo(19, 0); c.lineTo(4, 8); c.fill();
    shape(c, [[-24, -42], [0, -82], [24, -42], [0, -35]], '#5b35c8'); star(c, -4, -54, 6, '#ffe14d', 0); eyes(c, 0, -27, 6.5, o); ell(c, 0, -3, 6, 7, '#4b2f96', 3); star(c, 0, -88 - q * 5, 9 + q * 6 + Math.sin(o.t * 5) * 1.2, '#ffe14d', 3);
  },
  kugel(c, o) {
    shade(c, 30, 15); shape(c, [[-20, 0], [-13, -15], [13, -15], [20, 0], [0, 9]], '#ffc928'); ell(c, 0, -34, 23, 23, '#7b5cf0'); ell(c, 5, -28, 16, 15, '#a78bff', 0); ell(c, -8, -44, 6, 5, '#efe8ff', 0);
    eyes(c, 0, -34, 6, o); for (let i = 0; i < 3; i++) { const a = o.t * 1.6 + i * 2.1; star(c, Math.cos(a) * 31, -34 + Math.sin(a) * 13, 5, '#ffe14d', 2); }
  },
  laser(c, o) {
    shade(c, 34, 17); const f = o.dir, q = Math.max(0, 1 - o.kick * 3);
    ell(c, 0, -2, 29, 14, '#3ba391'); ell(c, 0, -9, 29, 14, '#6fd6c0'); tube(c, 0, -14, 0, -32, 10, '#c6cbe0');
    c.save(); c.translate(0, -44); shape(c, [[-22, -12], [16, -12], [16, 13], [-22, 13]].map(p => [p[0] * f, p[1]]), '#8ee6d3'); ell(c, 20 * f, 0, 9, 16, '#ffc928', 3); ell(c, 21 * f, 0, 6, 11, q ? '#fff' : '#ff5a7a', 0); c.restore();
    eyes(c, -5 * f, -46, 6, o); tube(c, -14 * f, -57, -14 * f, -68, 3, '#c6cbe0'); ell(c, -14 * f, -71, 4.5, 4.5, '#ff4d6a', 2.5);
  },
  drohne(c, o) {
    shade(c, 38, 18); box(c, -.32, .32, -.32, .32, 0, 15, '#8ee6d3', '#6fd6c0', '#3ba391'); ell(c, 0, -15, 20, 9, '#fff', 3); c.font = '400 12px "Lilita One",sans-serif'; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', 0, -15);
    if (o.kick > .5) drone(c, 0, -46 + Math.sin(o.t * 3 + o.seed) * 4, 1.15, o.t, o);
  },
  // Wahrzeichen auf 2 mal 2 Feldern, stehen auf einem Sockel
  kran(c, o) {
    sockel(c, '#ffe07a', '#e0a020', '#b87a10'); const q = Math.max(0, 1 - o.kick * 1.4), f = o.dir, w = Math.sin(o.t * .9) * 5, hak = 34 - q * 20 + w;
    for (const [x, h] of [[-38, 24], [34, 18]]) shape(c, [[x - 15, -8], [x + 15, -8], [x + 15, -8 - h], [x - 15, -8 - h]], '#d99a62', 3);
    shape(c, [[-17, -10], [-13, -128], [13, -128], [17, -10], [0, -2]], '#ffc928'); c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); for (let y = -24; y > -90; y -= 22) { c.moveTo(-15, y); c.lineTo(14, y - 20); c.moveTo(15, y); c.lineTo(-14, y - 20); } c.stroke();
    tube(c, -46 * f, -136, 78 * f, -136, 9, '#ffc928', '#fff0a8'); shape(c, [[-58, -146], [-34, -146], [-34, -118], [-58, -118]].map(p => [p[0] * f, p[1]]), '#8087a8'); tube(c, 0, -136, 0, -162, 6, '#ffc928'); for (const k of [-44, 74]) { c.lineWidth = 3; c.beginPath(); c.moveTo(0, -162); c.lineTo(k * f, -138); c.stroke(); }
    c.lineWidth = 3.5; c.beginPath(); c.moveTo(62 * f, -132); c.lineTo(62 * f, -128 + hak); c.stroke(); shape(c, [[-14, 0], [14, 0], [14, 20], [-14, 20]].map(p => [p[0] + 62 * f, p[1] - 128 + hak]), q ? '#8edb52' : '#ff8a1c', 3);
    shape(c, [[-24, -124], [24, -124], [27, -90], [-27, -90]], '#ff8a1c'); shape(c, [[-19, -120], [19, -120], [21, -97], [-21, -97]], '#dff6ff', 2.5); eyes(c, 0, -108, 8, o); ell(c, 0, -166, 5, 5, Math.sin(o.t * 5) > 0 ? '#ff4d6a' : '#ffb3c0', 3);
  },
  galeone(c, o) {
    sockel(c, '#9be0ff', '#38a8e8', '#1f7fc0'); const f = o.dir, q = Math.max(0, 1 - o.kick * 2.5), s = Math.sin(o.t * 1.6) * .025; c.save(); c.translate(-6 * q * f, 0); c.rotate(s);
    tube(c, 6 * f, -48, 6 * f, -156, 7, '#a8683a', '#d99a62'); c.beginPath(); c.moveTo(-34 * f, -138); c.quadraticCurveTo(6 * f, -128, 44 * f, -140); c.quadraticCurveTo((58 + Math.sin(o.t * 2) * 3) * f, -106, 46 * f, -76); c.quadraticCurveTo(6 * f, -66, -34 * f, -76); c.quadraticCurveTo(-22 * f, -106, -34 * f, -138); c.closePath(); c.fillStyle = '#4b3a7d'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    ell(c, 8 * f, -108, 14, 12, '#fff', 3); shape(c, [[8 * f - 6, -99], [8 * f + 6, -99], [8 * f + 6, -91], [8 * f - 6, -91]], '#fff', 3); for (const k of [-5, 5]) ell(c, 8 * f + k, -108, 3.6, 4.2, INK, 0); shape(c, [[6 * f, -168], [34 * f, -161], [6 * f, -153]], '#ff4d5e', 3);
    shape(c, [[-76, -66], [-46, -62], [-40, -48], [44, -48], [66, -58], [80, -56], [60, -8], [40, 8], [-44, 8], [-66, -10]].map(p => [p[0] * f, p[1]]), '#b5713c'); shape(c, [[-72, -46], [-42, -38], [52, -38], [73, -44], [68, -32], [-68, -32]].map(p => [p[0] * f, p[1]]), '#ffc928', 3);
    for (const x of [-46, -20, 6, 32]) { ell(c, x * f, -14, 8.5, 8.5, '#7a4526', 3); ell(c, x * f, -14, 4.5, 4.5, INK, 0); if (q > .3) ell(c, (x + 6) * f, -14, 12 * q, 10 * q, '#fff', 0); } eyes(c, 52 * f, -47, 8, o); c.restore();
  },
  sternwarte(c, o) {
    sockel(c, '#cbbcf7', '#8f7ad8', '#6b56b8'); const l = Math.min(1, o.kick / 4), q = Math.max(0, 1 - o.kick * 2);
    shape(c, [[-42, 2], [-30, -96], [30, -96], [42, 2], [0, 18]], '#b9a8f0'); c.fillStyle = '#8f7ad8'; c.beginPath(); c.moveTo(10, -94); c.lineTo(28, -94); c.lineTo(39, 2); c.lineTo(10, 13); c.fill();
    for (const k of [-1, 1]) { shape(c, [[k * 52 - 11, 4], [k * 52 - 9, -46], [k * 52 + 9, -46], [k * 52 + 11, 4]], '#a493e6'); shape(c, [[k * 52 - 16, -44], [k * 52, -78], [k * 52 + 16, -44]], '#5b35c8'); ell(c, k * 52, -28, 4, 6, '#ffe14d', 2.5); }
    shape(c, [[-46, -92], [0, -160], [46, -92], [0, -80]], '#5b35c8'); star(c, -14, -106, 7, '#ffe14d', 0); star(c, 14, -116, 5, '#ffe14d', 0); star(c, 2, -134, 4, '#ffe14d', 0); eyes(c, 0, -60, 11, o); c.lineWidth = 3.5; c.lineCap = 'round'; c.strokeStyle = INK; c.beginPath(); c.arc(0, -46, 9, .4, 2.7); c.stroke(); c.beginPath(); c.arc(0, -4, 13, Math.PI, 0); c.lineTo(13, 10); c.lineTo(-13, 10); c.closePath(); c.fillStyle = '#4b2f96'; c.fill(); c.stroke();
    c.globalAlpha = .3 * l; ell(c, 0, -176, 34, 34, '#fff6b8', 0); c.globalAlpha = 1; star(c, 0, -176 - q * 14, 12 + l * 12 + Math.sin(o.t * 5) * 1.5, '#ffe14d', 4); for (let i = 0; i < 3; i++) { const a = o.t * 1.4 + i * 2.1; star(c, Math.cos(a) * 40, -172 + Math.sin(a) * 13, 6, '#fff6b8', 2.5); }
  },
  mecha(c, o) {
    sockel(c, '#c6cbe0', '#8087a8', '#5a5f80'); const f = o.dir, q = Math.max(0, 1 - o.kick * 1.3), a = o.stand ? '#ffb020' : '#8ee6d3', b = o.stand ? '#e07a10' : '#3ba391', y = Math.sin(o.t * 2.4) * 1.5;
    for (const k of [-1, 1]) { shape(c, [[k * 20 - 12, -36], [k * 20 + 12, -36], [k * 22 + 13, -8], [k * 22 - 13, -8]], '#8087a8'); shape(c, [[k * 23 - 20, -10], [k * 23 + 20, -10], [k * 23 + 22, 6], [k * 23 - 22, 6]], b); }
    c.save(); c.translate(0, y); shape(c, [[-46, -98], [46, -98], [36, -34], [-36, -34]], a); shape(c, [[-24, -86], [24, -86], [20, -50], [-20, -50]], '#fff', 3); ell(c, 0, -68, 12, 12, q ? '#fff' : '#ff5a7a', 3); ell(c, -4, -72, 3.5, 3.5, '#fff', 0);
    for (const k of [-1, 1]) { const weg = q > .25 ? 1 : 0; ell(c, k * 50, -90, 15, 15, b); tube(c, k * 56, -80, k * 62, -58, 11, '#c6cbe0'); if (!weg) { shape(c, [[-17, -13], [15, -15], [19, 0], [15, 15], [-17, 13]].map(p => [k * 64 + p[0] * f, -44 + p[1]]), '#ff8a1c'); c.lineWidth = 2.5; c.beginPath(); for (const d of [-5, 4]) { c.moveTo(k * 64 + 4 * f, -44 + d); c.lineTo(k * 64 + 16 * f, -44 + d); } c.stroke(); } else ell(c, k * 64, -50, 9, 9, '#fff', 2.5); }
    shape(c, [[-32, -148], [32, -148], [36, -104], [-36, -104]], '#c6cbe0'); shape(c, [[-27, -140], [27, -140], [29, -116], [-29, -116]], '#352a5c', 3); eyes(c, 0, -128, 9, o); for (const k of [-1, 1]) { tube(c, k * 20, -150, k * 28, -168, 4, '#8087a8'); ell(c, k * 29, -171, 6, 6, '#ffc928', 3); } c.restore();
  },
  kern(c, o) {
    shade(c, 42, 20);
    ell(c, 0, 0, 37, 18, '#8087a8'); ell(c, 0, -8, 33, 16, '#c6cbe0'); ell(c, 0, -9, 21, 9, o.enemy ? '#a02070' : '#1577a8', 3);
    const y = -22 + Math.sin(o.t * 2) * 4, P = o.enemy ? ['#ff5fb0', '#ffa3d6', '#c42a86', '#e8439c'] : ['#38c8f5', '#a8efff', '#1687c4', '#20a8e0'];
    c.save(); c.translate(0, y);
    shape(c, [[0, 8], [-27, -34], [-14, -60], [14, -60], [27, -34]], P[0], 0);
    shape(c, [[0, 8], [-27, -34], [-10, -34]], P[0], 0); shape(c, [[0, 8], [27, -34], [10, -34]], P[2], 0); shape(c, [[-27, -34], [-14, -60], [-4, -60], [-10, -34]], P[1], 0); shape(c, [[27, -34], [14, -60], [4, -60], [10, -34]], P[3], 0);
    shape(c, [[0, 8], [-27, -34], [-14, -60], [14, -60], [27, -34]], null, 4);
    eyes(c, 0, -34, 7.5, o); c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
    if (o.frac < .4) c.arc(0, -15, 6, 3.5, 5.9); else c.arc(0, -23, 7, .3, 2.8); c.stroke();
    if (o.frac < .6) { c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-17, -52); c.lineTo(-10, -43); c.lineTo(-16, -37); c.moveTo(14, -20); c.lineTo(8, -14); c.lineTo(10, -8); c.stroke(); }
    if (o.hut && HUT[o.hut]) HUT[o.hut](c);
    if (o.boss && o.boss !== 'schiff') shape(c, [[-22, -56], [-28, -82], [-13, -70], [0, -88], [13, -70], [28, -82], [22, -56]], '#ffc928');
    if (o.boss === 'schiff' || o.hut === 'schiff') { // Piratenhut
      c.beginPath(); c.moveTo(-33, -53); c.quadraticCurveTo(-20, -84, 0, -87); c.quadraticCurveTo(20, -84, 33, -53); c.quadraticCurveTo(0, -68, -33, -53); c.closePath(); c.fillStyle = '#3b2a66'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
      ell(c, 0, -73, 6, 5.5, '#fff', 0); ell(c, -2, -73, 1.5, 1.8, INK, 0); ell(c, 2.4, -73, 1.5, 1.8, INK, 0);
    }
    c.restore();
  },
};
function sockel(c, oben, links, rechts) { box(c, -.94, .94, -.94, .94, 0, 17, oben, links, rechts, 4); c.translate(0, -17); }
function star(c, x, y, r, col, lw = 3) { shape(c, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), col, lw); }
function parrot(c, x, y, s, dir, flap) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); shape(c, [[-8, 6], [-27, 21], [-13, 19], [-4, 12]], '#46b4ff', 3); ell(c, 0, 0, 13, 17, '#ff4d5e'); ell(c, 5, 5, 6, 8, '#ffd23f', 0);
  c.save(); c.rotate(flap); ell(c, -8, 1, 7, 12, '#4db848', 3); c.restore(); shape(c, [[10, -9], [22, -4], [11, 1]], '#ffc928', 3); ell(c, 5, -8, 4.5, 5, '#fff', 2); ell(c, 6.5, -8, 2.2, 2.6, INK, 0); c.restore();
}
function drone(c, x, y, s, t, o = { dir: 1 }) {
  c.save(); c.translate(x, y); c.scale(s, s); for (const k of [-1, 1]) { tube(c, k * 9, -3, k * 21, -10, 4, '#8087a8'); ell(c, k * 21, -14, 5 + Math.abs(Math.sin(t * 30 + k)) * 9, 3, '#dff4ff', 2.5); }
  ell(c, 0, 0, 14, 11, '#8ee6d3'); eyes(c, 0, -1, 4.5, o); c.restore();
}
function rocket(c, s) { c.save(); c.scale(s, s); flame(c, 0, 18, .5, 1); shape(c, [[-7, 12], [-7, -8], [0, -21], [7, -8], [7, 12]], '#ff4d6a', 3); shape(c, [[-7, -8], [0, -21], [7, -8]], '#fff', 3); c.restore(); }
// Hüte der Klassen auf dem Kristallkern
const HUT = {
  helm(c) { c.beginPath(); c.moveTo(-23, -56); c.bezierCurveTo(-25, -92, 25, -92, 23, -56); c.closePath(); c.fillStyle = '#ffc928'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); shape(c, [[-30, -58], [30, -58], [28, -51], [-28, -51]], '#ffe07a'); shape(c, [[-4, -83], [4, -83], [4, -58], [-4, -58]], '#ff8a1c', 2.5); },
  zauber(c) { shape(c, [[-20, -57], [-5, -86], [9, -101], [8, -82], [20, -57]], '#5b35c8'); ell(c, 0, -56, 31, 7, '#7b5cf0'); star(c, 0, -70, 6.5, '#ffe14d', 2); },
  brille(c) { tube(c, -26, -47, 26, -47, 5, '#8a5a34'); for (const x of [-10, 10]) ell(c, x, -57, 11, 10, '#ffc928', 3.5); for (const x of [-10, 10]) { ell(c, x, -57, 6.5, 6, '#8ee6d3', 2); ell(c, x - 2, -59, 2, 2, '#fff', 0); } },
  // Kostüme zum Schmücken
  sonne(c) { tube(c, -26, -40, 26, -40, 3, '#ff4d6a'); for (const k of [-1, 1]) { shape(c, [[k * 1, -45], [k * 25, -45], [k * 22, -26], [k * 5, -23]], '#352a5c', 3.5); shape(c, [[k * 12 - 6, -40], [k * 12, -40], [k * 12 - 4, -32], [k * 12 - 8, -32]], '#7a6bd0', 0); } },
  party(c) { shape(c, [[-19, -57], [2, -103], [19, -57], [0, -52]], '#ff5fb0'); shape(c, [[-13, -69], [13, -73], [17, -63], [-17, -59]], '#ffe14d', 0); shape(c, [[-6, -84], [6, -87], [9, -80], [-9, -77]], '#38c8f5', 0); shape(c, [[-19, -57], [2, -103], [19, -57], [0, -52]], null); for (const [x, y] of [[-4, 4], [5, 4], [0, -4]]) ell(c, 2 + x, -105 + y, 5, 5, '#fff', 2.5); },
  krone(c) { shape(c, [[-22, -55], [-28, -82], [-13, -69], [0, -90], [13, -69], [28, -82], [22, -55], [0, -50]], '#ffc928'); for (const [x, y, f] of [[-13, -60, '#ff4d6a'], [0, -59, '#38c8f5'], [13, -60, '#5cc452']]) ell(c, x, y, 4, 4.5, f, 2.5); },
  chili(c) { for (const [x, w] of [[-16, -.35], [16, .35], [0, 0]]) { c.save(); c.translate(x, -58); c.rotate(w); c.beginPath(); c.moveTo(-8, 0); c.bezierCurveTo(-13, -22, -3, -30, 5, -40); c.bezierCurveTo(8, -24, 14, -14, 8, 0); c.closePath(); c.fillStyle = '#ff3b30'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); c.restore(); } shape(c, [[-26, -63], [26, -63], [22, -52], [0, -48], [-22, -52]], '#4db848'); },
  huhn(c) { ell(c, 0, -57, 27, 8, '#d99a40'); chicken(c, -2, -72, .95, { dir: 1 }); shape(c, [[-27, -58], [27, -58], [20, -48], [0, -45], [-20, -48]], '#f0c060', 3); },
  eis(c) { shape(c, [[-24, -54], [-30, -80], [-18, -68], [-12, -94], [-3, -70], [4, -103], [10, -70], [20, -90], [21, -67], [30, -78], [24, -54], [0, -49]], '#bfeeff'); for (const [x, y] of [[-12, -84], [4, -92], [20, -82]]) shape(c, [[x, y], [x + 3, y + 16], [x - 3, y + 16]], '#fff', 0); ell(c, 0, -60, 5, 6, '#4b7cf0', 2.5); },
  torte(c) { ell(c, 0, -56, 30, 8, '#fff'); cake(c, 0, -68, 1.35); },
  hoerner(c) { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 8, -58); c.bezierCurveTo(k * 12, -80, k * 34, -72, k * 32, -98); c.bezierCurveTo(k * 48, -76, k * 38, -56, k * 24, -48); c.closePath(); c.fillStyle = '#ffe07a'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.5; for (const [x, y] of [[21, -64], [29, -72]]) { c.beginPath(); c.moveTo(k * (x - 4), y - 7); c.lineTo(k * (x + 7), y + 4); c.stroke(); } } shape(c, [[-12, -57], [-6, -72], [0, -60], [6, -72], [12, -57], [0, -53]], '#7b4be0', 3); },
};
function bee(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const w = Math.sin(t * 40) * 4; ell(c, -4, -11, 6, 8 + w, '#e6f8ff', 2.5); ell(c, 5, -11, 6, 8 - w, '#e6f8ff', 2.5);
  ell(c, 0, 0, 14, 10, '#ffd23f', 3); c.fillStyle = INK; c.fillRect(-6, -9, 4, 18); c.fillRect(2, -10, 4, 19); ell(c, 9, -2, 2.5, 3, INK, 0); c.restore();
}
function cake(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, [[-17, -3], [-13, 11], [13, 11], [17, -3]], '#e0a162', 3); ell(c, 0, -5, 18, 8, '#fff', 3); ell(c, 0, -11, 11, 6, '#ffe3f2', 3); ell(c, 0, -18, 5.5, 5.5, '#ff3b4e', 3); c.restore();
}
function balloon(c, x, y, s) {
  shape(c, [[x - 5 * s, y + 20 * s], [x, y + 11 * s], [x + 5 * s, y + 20 * s]], '#2f8fe8', 3);
  ell(c, x, y, 14 * s, 15 * s, '#46b4ff'); ell(c, x - 5 * s, y - 6 * s, 3.5 * s, 4.5 * s, '#d4f1ff', 0);
}
const SHOT = {
  kanone(c, o) { c.rotate(o.t * 9); ell(c, 0, 0, 12, 9, '#d9a55b'); ell(c, -4, -2, 2, 1.6, '#9b6a2c', 0); ell(c, 4, 2, 2, 1.6, '#9b6a2c', 0); },
  breitseite(c) { ell(c, 0, 0, 13, 13, '#4a4468'); ell(c, -4, -4, 4, 4, '#a9a2cc', 0); },
  chili(c, o) { flame(c, 0, 14, .8, o.t * 2); },
  wasser(c) { balloon(c, 0, 0, 1); },
  hagel(c, o) { SHOT.kanone(c, o); }, dreier(c, o) { c.scale(.8, .8); SHOT.breitseite(c, o); }, salve(c, o) { SHOT.breitseite(c, o); },
  schwarm(c, o) { bee(c, 0, 0, 1, o.t); }, papagei(c, o) { parrot(c, 0, 0, .9, o.dir, Math.sin(o.t * 24) * .8); }, drohne(c, o) { drone(c, 0, 0, .8, o.t, o); },
  zauber(c, o) { c.rotate(o.t * 9); star(c, 0, 0, 14, '#ffe14d'); }, sterne(c, o) { c.rotate(o.t * 5); star(c, 0, 0, 34, '#ffe14d', 4); star(c, 0, 0, 17, '#fff6b8', 0); },
  feuerwerk(c, o) { c.rotate(Math.sin(o.t * 5) * .4 + .5); rocket(c, 1); }, satellit(c) { c.fillStyle = 'rgba(255,90,122,.45)'; c.fillRect(-17, -900, 34, 912); c.fillStyle = '#fff'; c.fillRect(-7, -900, 14, 906); },
  laser() {}, galeone(c, o) { c.scale(.85, .85); SHOT.breitseite(c, o); }, sternwarte(c, o) { c.scale(.8, .8); SHOT.sterne(c, o); },
  mecha(c, o) { c.scale(o.dir, 1); c.rotate(-.25); flame(c, -24, 12, .55, o.t * 2); shape(c, [[-17, -13], [15, -15], [19, 0], [15, 15], [-17, 13]], '#ff8a1c'); c.lineWidth = 2.5; c.beginPath(); for (const d of [-5, 4]) { c.moveTo(4, d); c.lineTo(16, d); } c.stroke(); },
  feuerregen(c, o) { flame(c, 0, 14, 1.1, o.t * 2); },
  atem(c, o) { flame(c, 0, 14, 1.35, o.t * 2); },
  eier(c, o) { c.rotate(o.t * 7); ell(c, 0, 0, 10, 13, '#fff6e0'); ell(c, -3, -4, 2.5, 3.5, '#fff', 0); },
  bienen(c, o) { bee(c, 0, 0, 1.05 * 1, o.t); },
  schnee(c) { ell(c, 0, 0, 12, 12, '#eafaff'); ell(c, 4, 4, 6, 5, '#bfe4f5', 0); },
  torte(c, o) { c.rotate(Math.sin(o.t * 8) * .5); cake(c, 0, 0, 1.1); },
  huhn(c, o) { chicken(c, 0, 4, .85, { dir: o.dir, flap: Math.sin(o.t * 28) * .8, rot: -.2 }); },
  riese(c, o) { chicken(c, 0, 20, 3.4, { dir: 1, flap: Math.sin(o.t * 16) * .6, rot: .1 }); },
};
function part(c, type, o = {}) {
  o = { t: 0, dir: 1, kick: 9, stun: 0, frac: 1, seed: 0, ...o };
  o.blink = o.blink ?? ((o.t + o.seed * 3.7) % 4.2 > 4.05);
  c.lineJoin = 'round'; DRAW[type](c, o);
}
function shot(c, type, o) { c.lineJoin = 'round'; SHOT[type](c, o); }

const LOOK = {
  meine:  { a: '#8edb52', b: '#7ccc43', l: '#b9794a', r: '#86502f', rim: '#5aa52e', spots: ['#ffe14d', '#fff'] },
  wiese:  { a: '#a5dd5c', b: '#93cf4b', l: '#c08a54', r: '#8c5c34', rim: '#66a834', spots: ['#ff8ab8', '#fff'] },
  wueste: { a: '#ffd98a', b: '#fbcb70', l: '#e08a4a', r: '#a95530', rim: '#e0a648', spots: ['#e0a648', '#fff2c8'] },
  herbst: { a: '#ffbe5c', b: '#f5ab46', l: '#a8644a', r: '#743c34', rim: '#d47c2c', spots: ['#ff5d43', '#ffe28a'] },
  eis:    { a: '#e4f8ff', b: '#cdeefc', l: '#8ccbec', r: '#5a97c8', rim: '#a5dcf2', spots: ['#fff', '#9fdcf5'] },
  zucker: { a: '#ffd3ec', b: '#ffbfe2', l: '#c98a5a', r: '#94583c', rim: '#fff4fa', spots: ['#7fe0ff', '#fff27a'] },
  sturm:  { a: '#8d7fc4', b: '#7d6fb6', l: '#5d5088', r: '#403566', rim: '#6354a0', spots: ['#ffe14d', '#b9a8f0'] },
  schiff: { a: '#d99a5c', b: '#cd8c4e', l: '#a55a34', r: '#733722', rim: '#8a4a28', spots: [] },
};
// Riesenfiguren der Bosse, stehen hinter ihrer Insel. Ursprung = hintere Inselecke.
const FIGUR = {
  chili(c, t) { c.save(); c.translate(0, 40); c.scale(3, 3); DRAW.chili(c, { t, dir: -1, kick: 1 + Math.sin(t) * .1, stun: 0, seed: 0, blink: t % 4 > 3.85 }); shape(c, [[-22, -72], [-27, -96], [-12, -85], [0, -102], [12, -85], [27, -96], [22, -72]], '#ffc928'); c.restore(); },
  huhn(c, t) { chicken(c, 0, 0, 4.6, { dir: -1, flap: Math.sin(t * 3) * .3, rot: Math.sin(t * 1.3) * .04 }); c.save(); c.translate(-70, -178); c.scale(2.4, 2.4); shape(c, [[-16, 4], [-20, -16], [-8, -7], [0, -21], [8, -7], [20, -16], [16, 4]], '#ffc928'); c.restore(); },
  schnee(c, t) { c.save(); c.translate(0, 30); c.scale(3.3, 3.3); c.rotate(Math.sin(t * 1.2) * .03); DRAW.schnee(c, { t, dir: -1, kick: 9, stun: 0, seed: 0, blink: t % 4 > 3.85 }); c.restore(); },
  torte(c, t) {
    for (const [y, rx, h, a, b] of [[10, 128, 66, '#ffb3dc', '#fff'], [-60, 96, 62, '#ffe9a8', '#fff'], [-124, 62, 52, '#b8ecff', '#fff']]) {
      c.beginPath(); c.moveTo(-rx, y - h); c.lineTo(-rx, y); c.ellipse(0, y, rx, rx * .34, 0, Math.PI, 0, true); c.lineTo(rx, y - h); c.closePath(); c.fillStyle = a; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(-rx, y - h); for (let i = 0; i < 6; i++) { const x0 = -rx + rx * i / 3, x1 = x0 + rx / 3; c.bezierCurveTo(x0, y - h + 44, x1, y - h + 44, x1, y - h + (i < 5 ? 14 : 0)); } c.ellipse(0, y - h, rx, rx * .3, 0, 0, Math.PI, true); c.fillStyle = b; c.fill(); c.lineWidth = 6; c.stroke();
    }
    c.save(); c.translate(0, -28); c.scale(3, 3); eyes(c, 0, 0, 9, { dir: -1, blink: t % 4 > 3.85 }); c.lineWidth = 3.5; c.strokeStyle = INK; c.lineCap = 'round'; c.beginPath(); c.arc(0, 10, 10, .3, 2.8); c.stroke(); c.restore();
    ell(c, 0, -196, 22, 22, '#ff3b4e', 7); ell(c, -7, -203, 5, 6, '#ff9aa4', 0);
  },
  drache(c, t) {
    const f = Math.sin(t * 2) * 14;
    for (const s of [-1, 1]) { // Flügel
      c.beginPath(); c.moveTo(s * 40, -60); c.quadraticCurveTo(s * 120, -230 - f, s * 262, -196 - f * 1.6); c.quadraticCurveTo(s * 226, -146, s * 246, -96 - f); c.quadraticCurveTo(s * 186, -104, s * 172, -46); c.quadraticCurveTo(s * 124, -70, s * 60, 6); c.closePath(); c.fillStyle = '#ff7a4d'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(s * 60, -70); c.quadraticCurveTo(s * 150, -170 - f, s * 246, -96 - f); c.moveTo(s * 60, -60); c.quadraticCurveTo(s * 130, -110, s * 172, -46); c.stroke();
    }
    c.beginPath(); c.moveTo(-84, 40); c.bezierCurveTo(-104, -70, -50, -100, 0, -100); c.bezierCurveTo(50, -100, 104, -70, 84, 40); c.closePath(); c.fillStyle = '#7a3fd6'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(0, 0, 50, 72, 0, 0, TAU); c.fillStyle = '#ffd98a'; c.fill(); c.lineWidth = 5; c.stroke(); for (const y of [-34, -10, 14]) { c.beginPath(); c.moveTo(-44, y); c.quadraticCurveTo(0, y + 14, 44, y); c.stroke(); }
    c.save(); c.translate(0, -150 + Math.sin(t * 1.6) * 5);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 34, -48); c.quadraticCurveTo(s * 50, -112, s * 94, -116); c.quadraticCurveTo(s * 76, -84, s * 68, -32); c.closePath(); c.fillStyle = '#ffe9a8'; c.fill(); c.lineWidth = 7; c.stroke(); shape(c, [[s * 70, -20], [s * 116, -34], [s * 80, 12]], '#5c2ba8', 6); }
    c.beginPath(); c.moveTo(-80, -10); c.bezierCurveTo(-86, -74, 86, -74, 80, -10); c.bezierCurveTo(84, 26, 74, 66, 0, 68); c.bezierCurveTo(-74, 66, -84, 26, -80, -10); c.fillStyle = '#9355f2'; c.fill(); c.lineWidth = 7; c.stroke();
    ell(c, 0, 28, 56, 34, '#b98af8', 6); ell(c, -20, 16, 6, 8, INK, 0); ell(c, 20, 16, 6, 8, INK, 0);
    c.lineWidth = 6; c.beginPath(); c.moveTo(-38, 34); c.quadraticCurveTo(0, 56, 38, 34); c.stroke(); shape(c, [[-26, 42], [-20, 58], [-12, 46]], '#fff', 4); shape(c, [[26, 42], [20, 58], [12, 46]], '#fff', 4);
    c.scale(2.5, 2.5); eyes(c, 0, -13, 9, { dir: -1, blink: t % 4 > 3.85 }); c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.moveTo(-23, -28); c.lineTo(-4, -20); c.moveTo(23, -28); c.lineTo(4, -20); c.stroke();
    c.restore(); flame(c, 0, -86, .9, t);
  },
};
// Kleine Deko in den hinteren Ecken, je Welt anders
function deko(c, look, t) {
  if (look === 'wueste') for (const [x, y] of [[-222, -14], [214, -20]]) { tube(c, x, y, x, y - 44, 15, '#4db848', '#9be07c'); tube(c, x + 14, y - 18, x + 17, y - 34, 9, '#4db848'); }
  if (look === 'herbst') for (const [x, y, k] of [[-216, -12, '#ff7a3d'], [218, -14, '#ffb02e']]) { tube(c, x, y, x, y - 30, 9, '#8a5a34'); ell(c, x, y - 52, 30, 27, k, 5); ell(c, x - 9, y - 61, 9, 7, '#ffd28a', 0); }
  if (look === 'eis') for (const [x, y] of [[-218, -10], [216, -14]]) shape(c, [[x - 24, y + 4], [x - 9, y - 50], [x, y - 30], [x + 9, y - 66], [x + 24, y + 4]], '#bff0ff', 5);
  if (look === 'zucker') for (const [x, y, k] of [[-216, -10, '#ff5fb0'], [216, -14, '#46b4ff']]) { tube(c, x, y, x, y - 44, 6, '#fff'); ell(c, x, y - 62, 24, 24, k, 5); c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); for (let a = 0; a < 11; a += .4) c.lineTo(x + Math.cos(a) * a * 1.7, y - 62 + Math.sin(a) * a * 1.7); c.stroke(); }
  if (look === 'sturm') for (const [x, y] of [[-216, -10], [216, -14]]) { shape(c, [[x - 17, y + 6], [x - 14, y - 62], [x + 14, y - 62], [x + 17, y + 6]], '#574a86', 5); shape(c, [[x - 20, y - 60], [x, y - 92], [x + 20, y - 60]], '#ff5d73', 5); ell(c, x, y - 38, 6, 9, Math.sin(t * 3 + x) > -.4 ? '#ffe14d' : '#c98a2c', 4); }
}
// Insel in der Grundgröße 5 Felder; auf N Felder hochskaliert
function island(c, look, t, figur) {
  const N = Regeln.N, k = N / 5; c.save(); c.scale(k, k); basis(c, look, t, figur, N); c.restore();
}
// Angewachsene Felder: L = [x, y, hell, da] auf der Bildebene, da(x, y) sagt, ob ein Nachbar die Kante verdeckt. Erst die Erde, dann die Oberseiten
function wuchsErde(c, L, look) {
  const F = LOOK[look], e = 25; c.lineJoin = 'round';
  for (const [x, y] of L) {
    const [mx, my] = iso(x, y), h = 46 + ((x * 7 + y * 13) % 3 + 3) % 3 * 9;
    c.beginPath(); c.moveTo(mx - 50, my); c.lineTo(mx, my + e); c.lineTo(mx, my + e + h); c.quadraticCurveTo(mx - 34, my + e + h * .5, mx - 50, my); c.closePath(); c.fillStyle = F.l; c.fill();
    c.beginPath(); c.moveTo(mx + 50, my); c.lineTo(mx, my + e); c.lineTo(mx, my + e + h); c.quadraticCurveTo(mx + 34, my + e + h * .5, mx + 50, my); c.closePath(); c.fillStyle = F.r; c.fill();
    c.beginPath(); c.moveTo(mx - 50, my); c.quadraticCurveTo(mx - 34, my + e + h * .5, mx, my + e + h); c.quadraticCurveTo(mx + 34, my + e + h * .5, mx + 50, my); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  }
}
function wuchsOben(c, L, look, da) {
  const F = LOOK[look], E = [[[-.5, -.5], [.5, -.5], 0, -1], [[.5, -.5], [.5, .5], 1, 0], [[.5, .5], [-.5, .5], 0, 1], [[-.5, .5], [-.5, -.5], -1, 0]];
  for (const [x, y, hell, neu] of L) { c.beginPath(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) c.lineTo(...iso(x + a, y + b)); c.closePath(); c.fillStyle = neu ? '#ffe36b' : hell ? F.a : F.b; c.fill(); c.lineWidth = 1; c.strokeStyle = c.fillStyle; c.stroke(); }
  c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = INK; c.beginPath();
  for (const [x, y] of L) for (const [p, q, a, b] of E) if (!da(x + a, y + b)) { c.moveTo(...iso(x + p[0], y + p[1])); c.lineTo(...iso(x + q[0], y + q[1])); }
  c.stroke();
}
function basis(c, look, t, figur, N) {
  const L = LOOK[look], R = 2.72;
  const l = iso(-R, R), b = iso(R, R), r = iso(R, -R), top = iso(-R, -R);
  c.lineJoin = 'round';
  if (look === 'schiff') {
    // Mast und Segel hinter dem Deck
    tube(c, 0, -110, 0, -330, 12, '#a8683a', '#d99a62');
    c.beginPath(); c.moveTo(-92, -312); c.quadraticCurveTo(0, -286, 92, -312); c.quadraticCurveTo(112, -240, 88, -184); c.quadraticCurveTo(0, -156, -88, -184); c.quadraticCurveTo(-112, -240, -92, -312); c.fillStyle = '#4b3a7d'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    ell(c, 0, -246, 30, 27, '#fff', 5); shape(c, [[-14, -226], [14, -226], [11, -208], [-11, -208]], '#fff', 5); ell(c, -11, -246, 8, 9, INK, 0); ell(c, 11, -246, 8, 9, INK, 0);
    shape(c, [[0, -332], [46, -346 + Math.sin(t * 4) * 5], [0, -360]], '#ff4d5e', 5);
    const H = 78, K = 190;
    c.beginPath(); c.moveTo(...l); c.lineTo(...b); c.lineTo(0, b[1] + H + 40); c.bezierCurveTo(-90, K + 40, -210, 130, l[0], l[1]); c.closePath(); c.fillStyle = L.l; c.fill();
    c.beginPath(); c.moveTo(...r); c.lineTo(...b); c.lineTo(0, b[1] + H + 40); c.bezierCurveTo(90, K + 40, 210, 130, r[0], r[1]); c.closePath(); c.fillStyle = L.r; c.fill();
    c.strokeStyle = '#5c2a1c'; c.lineWidth = 3; for (const k of [26, 54, 84]) { c.beginPath(); c.moveTo(l[0] + k * 1.5, l[1] + k * .95); c.lineTo(0, b[1] + k); c.lineTo(r[0] - k * 1.5, r[1] + k * .95); c.stroke(); }
    c.beginPath(); c.moveTo(...l); c.bezierCurveTo(-210, 130, -90, K + 40, 0, b[1] + H + 40); c.bezierCurveTo(90, K + 40, 210, 130, r[0], r[1]); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    for (const s of [-1, 1]) for (const k of [.3, .55, .8]) ell(c, s * 272 * k, 136 * (1 - k) + 36, 10, 11, '#ffd23f', 4);
  } else {
    if (figur) { c.save(); c.translate(0, -114); c.scale(.72, .72); FIGUR[figur](c, t); c.restore(); }
    const W = Math.sin(t * .8) * 3;
    c.beginPath(); c.moveTo(...l); c.bezierCurveTo(-262, 62, -196, 74, -178, 126); c.bezierCurveTo(-150, 176, -104, 160, -84, 214); c.bezierCurveTo(-66, 262, -26, 268, 0, 330); c.lineTo(0, b[1]); c.closePath(); c.fillStyle = L.l; c.fill();
    c.beginPath(); c.moveTo(...r); c.bezierCurveTo(258, 58, 208, 82, 184, 118); c.bezierCurveTo(166, 172, 116, 158, 92, 206); c.bezierCurveTo(64, 254, 34, 262, 0, 330); c.lineTo(0, b[1]); c.closePath(); c.fillStyle = L.r; c.fill();
    c.beginPath(); c.moveTo(...l); c.bezierCurveTo(-262, 62, -196, 74, -178, 126); c.bezierCurveTo(-150, 176, -104, 160, -84, 214); c.bezierCurveTo(-66, 262, -26, 268, 0, 330); c.bezierCurveTo(34, 262, 64, 254, 92, 206); c.bezierCurveTo(116, 158, 166, 172, 184, 118); c.bezierCurveTo(208, 82, 258, 58, r[0], r[1]); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = L.r; for (const [x, y, w] of [[-150, 98, 34], [-92, 150, 40], [-44, 200, 24], [-200, 62, 20]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + w * .4); c.stroke(); }
    // Überhang
    c.beginPath(); c.moveTo(...l); const n = 7;
    for (let i = 0; i < n * 2; i++) { const p = i < n ? [l[0] + (b[0] - l[0]) * (i + 1) / n, l[1] + (b[1] - l[1]) * (i + 1) / n] : [b[0] + (r[0] - b[0]) * (i - n + 1) / n, b[1] + (r[1] - b[1]) * (i - n + 1) / n], q = i < n ? [p[0] - 20, p[1] - 10] : [p[0] - 20, p[1] + 10]; c.quadraticCurveTo(q[0], q[1] + 26 + (i % 3) * 7 + (i % 2 ? W : -W), p[0], p[1]); }
    c.fillStyle = L.rim; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  }
  shape(c, [l, b, r, top], L.b, 6);
  const q = 5 / N; c.fillStyle = L.a; c.beginPath(); for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2 === 0) { const a = x * q - 2.5, b = y * q - 2.5; c.moveTo(...iso(a, b)); c.lineTo(...iso(a + q, b)); c.lineTo(...iso(a + q, b + q)); c.lineTo(...iso(a, b + q)); c.closePath(); } c.fill();
  deko(c, look, t);
  if (look === 'schiff') { c.strokeStyle = '#a8683a'; c.lineWidth = 2; for (let i = -2.5; i <= 2.5; i += .5) { c.beginPath(); c.moveTo(...iso(i, -2.5)); c.lineTo(...iso(i, 2.5)); c.stroke(); } }
  L.spots.length && [[-2.2, 1.6], [2.3, -1.4], [-1.4, -2.3], [1.2, 2.32], [2.3, 1.7], [-2.3, -.4]].forEach((p, i) => ell(c, ...iso(...p), 5, 4, L.spots[i % L.spots.length], 0));
}
// ---------- Schatztruhe, Schätze, Flüche ----------
function truhe(c, o = {}) {
  c.lineJoin = 'round'; shade(c, 48, 22);
  const a = o.offen ? 1 : 0;
  if (a) { c.fillStyle = 'rgba(255,241,150,.55)'; c.beginPath(); c.moveTo(-34, -30); c.lineTo(-78, -124); c.lineTo(78, -124); c.lineTo(34, -30); c.fill(); }
  shape(c, [[-42, -34], [-38, 4], [38, 4], [42, -34]], '#c98142', 4); c.fillStyle = '#a8653a'; c.fillRect(-37, -8, 74, 9);
  if (a) { ell(c, 0, -35, 41, 11, '#5a3420', 4); for (const [x, y] of [[-20, -37], [0, -41], [20, -37], [-9, -34], [11, -34]]) ell(c, x, y, 9, 7, '#ffd23f', 3); shape(c, [[-42, -44], [-37, -76], [37, -76], [42, -44]], '#9c5c2c', 4); }
  else { c.beginPath(); c.moveTo(-43, -32); c.quadraticCurveTo(-43, -64, 0, -64); c.quadraticCurveTo(43, -64, 43, -32); c.closePath(); c.fillStyle = '#e0a162'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
  for (const x of [-29, 21]) shape(c, [[x, -33], [x, 3], [x + 9, 3], [x + 9, -33]], '#ffc928', 3);
  shape(c, [[-9, -40], [9, -40], [9, -22], [0, -16], [-9, -22]], '#ffc928', 3.5); ell(c, 0, -31, 3, 4, INK, 0);
}
const DING = { // 0,0 = Mitte, etwa 60 breit
  kartoffel(c) { ell(c, 0, 0, 28, 21, '#ffc928', 4); for (const [x, y] of [[-10, -6], [9, 5], [12, -8]]) ell(c, x, y, 3, 2.4, '#c98a1c', 0); ell(c, -13, -11, 6, 3, '#fff2a8', 0); },
  sosse(c) { shape(c, [[-13, 28], [-13, -6], [-6, -16], [-6, -26], [6, -26], [6, -16], [13, -6], [13, 28]], '#f5313f', 4); shape(c, [[-7, -26], [-5, -34], [5, -34], [7, -26]], '#4db848', 3); flame(c, 0, 20, .5, 0); },
  kleber(c) { shape(c, [[-18, 28], [-20, -8], [0, -18], [20, -8], [18, 28]], '#fff', 4); shape(c, [[-7, -14], [0, -34], [7, -14]], '#ff8a1c', 4); ell(c, 0, 9, 10, 10, '#46b4ff', 3); },
  ei(c) { ell(c, 0, 0, 20, 26, '#fff6e0', 4); shape(c, [[4, -18], [-9, 4], [0, 4], [-4, 20], [11, -3], [2, -3]], '#ffc928', 3); },
  herz(c) { c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-46, -6, -24, -36, 0, -14); c.bezierCurveTo(24, -36, 46, -6, 0, 26); c.fillStyle = '#38c8f5'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); ell(c, -13, -9, 5, 6, '#d6f6ff', 0); },
  schwein(c) { shape(c, [[-14, 10], [-14, 25], [-6, 25], [-6, 12]], '#ff8ab8', 3); shape(c, [[8, 10], [8, 25], [16, 25], [16, 10]], '#ff8ab8', 3); ell(c, 0, 0, 28, 20, '#ff9fc8', 4); ell(c, 21, 1, 8, 7, '#ff7aae', 3); ell(c, 9, -7, 2.6, 3, INK, 0); shape(c, [[-7, -20], [7, -20], [7, -16], [-7, -16]], INK, 0); ell(c, 0, -28, 7, 7, '#ffc928', 3); },
  schaum(c) { bubble(c, -8, 5, 19); bubble(c, 15, -12, 12); bubble(c, 12, 18, 8); },
  trommel(c) { shape(c, [[-26, -12], [-22, 20], [22, 20], [26, -12]], '#ff4d6a', 4); ell(c, 0, 20, 22, 7, '#ff4d6a', 4); ell(c, 0, -12, 26, 10, '#fff6e0', 4); tube(c, -8, -14, -24, -32, 4, '#c98142'); tube(c, 8, -14, 24, -32, 4, '#c98142'); },
  fluegel(c) { c.beginPath(); c.moveTo(-24, 24); c.quadraticCurveTo(-26, -26, 28, -28); c.quadraticCurveTo(16, -14, 24, -2); c.quadraticCurveTo(8, 0, 8, 14); c.quadraticCurveTo(-8, 8, -24, 24); c.fillStyle = '#ff7a4d'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); },
  klee(c) { tube(c, 0, 4, 7, 28, 4, '#3f9a3c'); for (const [x, y] of [[-11, -11], [11, -11], [-11, 9], [11, 9]]) ell(c, x, y - 2, 11, 11, '#5cc452', 3.5); ell(c, 0, -3, 5, 5, '#9be07c', 0); },
  pflaster(c) { c.rotate(-.6); shape(c, [[-30, -11], [30, -11], [30, 11], [-30, 11]], '#ffcf9a', 4); shape(c, [[-10, -11], [10, -11], [10, 11], [-10, 11]], '#fff2dc', 3); },
  kessel(c) { ell(c, 0, 5, 24, 22, '#5a5f80', 4); shape(c, [[-20, -12], [20, -12], [17, -20], [-17, -20]], '#8087a8', 4); for (const [x, y, r] of [[-7, -30, 6], [7, -33, 8]]) ell(c, x, y, r, r, '#fff', 3); ell(c, 0, 7, 9, 9, '#ff8a1c', 3); },
};
// Zeichen der Fähigkeiten, Mitte 0,0, etwa 60 breit
const wolke = (c, x, y, s, col) => { for (const lw of [6, 0]) for (const [a, b, q] of [[-14, 3, 11], [0, -5, 15], [14, 3, 11]]) ell(c, x + a * s, y + b * s, q * s, q * s, col, lw); };
Object.assign(DING, {
  riese(c) { chicken(c, 0, 12, 1.05, { dir: 1, flap: -.3 }); },
  hagel(c) { for (const [x, y] of [[-15, -15], [13, -9], [-8, 10], [17, 16]]) { ell(c, x, y, 11, 8, '#d9a55b'); ell(c, x - 3, y - 2, 1.8, 1.5, '#9b6a2c', 0); } },
  wirbel(c) { [[-22, 28], [-9, 22], [4, 15], [16, 8]].forEach(([y, w], i) => ell(c, (i % 2 ? 4 : -3), y, w, 7.5, i % 2 ? '#a3dcff' : '#dff4ff')); },
  schwarm(c) { bee(c, -13, -11, 1, 0); bee(c, 14, -2, .9, 0); bee(c, -5, 18, .9, 0); },
  feuerwerk(c) { star(c, 14, -14, 14, '#ffe14d'); c.rotate(.5); rocket(c, 1.25); },
  turbo(c) { shape(c, [[-7, -26], [7, -26], [7, -11], [20, 20], [15, 27], [-15, 27], [-20, 20], [-7, -11]], '#dff4ff', 4); shape(c, [[-12, 3], [12, 3], [18, 20], [14, 25], [-14, 25], [-18, 20]], '#ff5fb0', 0); shape(c, [[4, -4], [-8, 13], [0, 13], [-4, 25], [10, 9], [2, 9]], '#ffe14d', 2.5); },
  schild(c) { shape(c, [[0, -28], [24, -19], [21, 8], [0, 28], [-21, 8], [-24, -19]], '#38c8f5', 4); shape(c, [[0, -20], [0, 19], [-15, 5], [-17, -14]], '#a8efff', 0); },
  heilen(c) { ell(c, 0, 0, 27, 27, '#fff', 4); shape(c, [[-7, -18], [7, -18], [7, -7], [18, -7], [18, 7], [7, 7], [7, 18], [-7, 18], [-7, 7], [-18, 7], [-18, -7], [-7, -7]], '#4db848', 3); },
  zeitlupe(c) { for (const y of [-25, 25]) shape(c, [[-20, y - 4], [20, y - 4], [20, y + 4], [-20, y + 4]], '#c98142', 3); shape(c, [[-15, -21], [15, -21], [3, 0], [15, 21], [-15, 21], [-3, 0]], '#dff4ff', 3.5); shape(c, [[-10, 20], [10, 20], [0, 8]], '#ffc928', 0); shape(c, [[-8, -10], [8, -10], [0, 0]], '#ffc928', 0); },
  aufbau(c) { for (const [x, y] of [[-14, 14], [14, 14], [0, -2], [-14, -18]]) shape(c, [[x - 13, y - 7], [x + 13, y - 7], [x + 13, y + 7], [x - 13, y + 7]], '#ff8a5c', 3.5); shape(c, [[17, -30], [29, -16], [22, -16], [22, -6], [12, -6], [12, -16], [5, -16]], '#4db848', 3); },
  salve(c) { for (const [x, y] of [[-15, 13], [15, 13], [0, -11]]) { ell(c, x, y, 14, 14, '#4a4468', 4); ell(c, x - 4, y - 4, 4, 4, '#a9a2cc', 0); } },
  nebel(c) { wolke(c, -4, -9, 1, '#fff'); wolke(c, 6, 11, 1, '#cfe3f0'); },
  sterne(c) { star(c, -8, 5, 22, '#ffe14d', 4); star(c, 17, -16, 12, '#fff2a8'); },
  spiegel(c) { tube(c, 0, 14, 0, 28, 8, '#ffc928'); ell(c, 0, -6, 20, 24, '#ffc928', 4); ell(c, 0, -6, 13, 17, '#c9b8ff', 3); tube(c, -4, -14, 4, -2, 1, '#fff'); },
  satellit(c) { c.save(); c.translate(-6, -12); c.rotate(.5); for (const k of [-1, 1]) shape(c, [[k * 11, -8], [k * 29, -8], [k * 29, 8], [k * 11, 8]], '#46b4ff', 3); shape(c, [[-10, -9], [10, -9], [10, 9], [-10, 9]], '#c6cbe0', 3.5); c.restore(); shape(c, [[-6, 4], [4, 0], [20, 28], [4, 30]], '#ff5a7a', 3); },
  notstrom(c) { shape(c, [[-16, -20], [16, -20], [16, 26], [-16, 26]], '#8ee6d3', 4); shape(c, [[-7, -27], [7, -27], [7, -20], [-7, -20]], '#5a5f80', 3); shape(c, [[4, -13], [-9, 6], [0, 6], [-4, 21], [10, 1], [1, 1]], '#ffe14d', 3); },
});
Object.assign(DING, {
  frage(c) { ell(c, 0, 0, 27, 27, '#9673f0', 4); c.font = '400 40px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('?', 0, 2); c.fillStyle = '#ffe14d'; c.fillText('?', 0, 2); },
  herzchen(c) { c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-46, -6, -24, -36, 0, -14); c.bezierCurveTo(24, -36, 46, -6, 0, 26); c.fillStyle = '#ff4d6a'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); ell(c, -13, -9, 5, 6, '#ffc2cc', 0); },
  brunnen(c) { for (const x of [-20, 20]) tube(c, x, 6, x, -22, 5, '#a8683a'); shape(c, [[-31, -20], [0, -38], [31, -20]], '#ff5d73', 4); shape(c, [[-27, 4], [27, 4], [23, 27], [-23, 27]], '#b1b7d1', 4); ell(c, 0, 4, 27, 9, '#d8dcec', 4); ell(c, 0, 5, 19, 5, '#46b4ff', 3); tube(c, 0, -24, 0, -9, 1.5, '#fff'); },
});
// ---------- Inselform, Flaggen, Bewohner ----------
function loch(c, x, y, himmel) {
  shape(c, [[x - 48, y], [x, y + 24], [x + 48, y], [x, y - 24]], '#6b3f2a', 4);
  shape(c, [[x - 38, y + 5], [x, y + 24], [x + 38, y + 5], [x, y - 13]], himmel, 0);
}
function huegel(c, x, y, h, look) {
  const L = LOOK[look];
  shape(c, [[x - 48, y - h], [x, y + 24 - h], [x, y + 24], [x - 48, y]], L.l, 3.5); shape(c, [[x + 48, y - h], [x, y + 24 - h], [x, y + 24], [x + 48, y]], L.r, 3.5);
  shape(c, [[x - 48, y - h], [x, y + 24 - h], [x + 48, y - h], [x, y - 24 - h]], L.a, 3.5);
}
const FARBE = { rot: '#ff4d5e', orange: '#ff8a1c', gelb: '#ffd93b', gruen: '#5cc452', blau: '#28a9ec', lila: '#9355f2', rosa: '#ff8fce', weiss: '#fff', nacht: '#3a3170' };
function flagge(c, s, t) { // Mast mit wehendem Tuch aus Farbe, Muster und Symbol, Ursprung = Fuß
  c.lineJoin = 'round'; tube(c, 0, 0, 0, -104, 6, '#d99a62', '#f0c090'); ell(c, 0, -109, 6, 6, '#ffc928', 3.5);
  const w = k => Math.sin(t * 4 + k * 3) * 4 * k, p = (k, v) => [4 + k * 66, -100 + v * 44 + w(k)]; // k entlang, v abwärts, je 0 bis 1
  const stueck = (k0, k1, v0, v1) => [...Array.from({ length: 5 }, (_, i) => p(k0 + (k1 - k0) * i / 4, v0)), ...Array.from({ length: 5 }, (_, i) => p(k1 + (k0 - k1) * i / 4, v1))];
  const F = FARBE[s.farbe], G = FARBE[s.zweit], tuch = stueck(0, 1, 0, 1);
  shape(c, tuch, F, 0);
  if (s.muster === 'streifen') for (const v of [.2, .6]) shape(c, stueck(0, 1, v, v + .2), G, 0);
  if (s.muster === 'halb') shape(c, stueck(.5, 1, 0, 1), G, 0);
  if (s.muster === 'kreuz') { shape(c, stueck(0, 1, .36, .64), G, 0); shape(c, stueck(.41, .59, 0, 1), G, 0); }
  if (s.muster === 'karo') for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) shape(c, stueck(i / 6, (i + 1) / 6, j / 4, (j + 1) / 4), G, 0);
  if (s.muster === 'punkte') for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) ell(c, ...p(.1 + i * .2, .18 + j * .32), 3.6, 3.6, G, 0);
  if (s.muster === 'bunt') ['#ff4d5e', '#ffb02e', '#ffe14d', '#5cc452', '#28a9ec', '#9355f2'].forEach((col, i) => shape(c, stueck(0, 1, i / 6, (i + 1) / 6), col, 0));
  shape(c, tuch, null, 4);
  c.save(); c.translate(37, -78 + w(.5)); symbol(c, s.symbol); c.restore();
}
function symbol(c, id) { // Ursprung = Mitte, etwa 36 breit
  c.lineJoin = 'round';
  if (id === 'huhn') { c.scale(.62, .62); c.translate(0, 9); chicken(c, 0, 0, 1, { dir: 1 }); }
  if (id === 'stern') star(c, 0, 0, 16, '#ffe14d', 3);
  if (id === 'krone') shape(c, [[-17, 12], [-20, -10], [-8, -1], [0, -14], [8, -1], [20, -10], [17, 12]], '#ffc928', 3.5);
  if (id === 'schwert') for (const s of [-1, 1]) { tube(c, -13 * s, 13, 13 * s, -13, 3.500, '#fff'); tube(c, -13 * s - 4, 6, -13 * s + 7 * s + 4, 14, 2, '#ffc928'); }
  if (id === 'herz') { c.beginPath(); c.moveTo(0, 14); c.bezierCurveTo(-26, -4, -14, -20, 0, -8); c.bezierCurveTo(14, -20, 26, -4, 0, 14); c.closePath(); c.fillStyle = '#ff5fb0'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); }
  if (id === 'blitz') shape(c, [[4, -17], [-12, 3], [-2, 3], [-5, 17], [12, -4], [2, -4]], '#ffe14d', 3.2);
  if (id === 'lachen') { ell(c, 0, 0, 15, 15, '#ffe14d', 3.2); for (const k of [-5, 5]) ell(c, k, -4, 2, 3, INK, 0); c.beginPath(); c.arc(0, 1, 8, .2, 2.94); c.lineCap = 'round'; c.stroke(); }
  if (id === 'schaedel') { shape(c, [[-6, 6], [6, 6], [6, 14], [-6, 14]], '#fff', 3); ell(c, 0, -3, 14, 12, '#fff', 3); for (const k of [-5, 5]) ell(c, k, -3, 3.6, 4, INK, 0); shape(c, [[0, 1], [2, 5], [-2, 5]], INK, 0); }
}
function tier(c, o) { // Maskottchen, Ursprung = Füße, schaut nach rechts, o.links dreht um
  const hopp = o.jubel ? Math.abs(Math.sin(o.t * 8)) * 20 : o.laeuft ? Math.abs(Math.sin(o.t * (o.eilig ? 15 : 9))) * 5 : 0, s = o.laeuft ? Math.sin(o.t * 12) * 4 : 0, zu = Math.sin(o.t * 1.3) > .985;
  const auge = (x, y, r = 3) => zu ? ell(c, x, y, r, .8, INK, 0) : (ell(c, x, y, r, r * 1.2, INK, 0), ell(c, x + r * .3, y - r * .4, r * .4, r * .4, '#fff', 0));
  c.save(); c.lineJoin = 'round'; c.globalAlpha = .22; ell(c, 0, 1, 20, 8, INK, 0); c.globalAlpha = 1; c.translate(0, -hopp); if (o.links) c.scale(-1, 1);
  if (o.art === 'schaf') {
    for (const k of [-10, 8]) tube(c, k, -8, k + s * Math.sign(k), -1, 4, '#5a4a6a');
    for (const lw of [3.2, 0]) for (const [x, y, r] of [[-15, -18, 9], [-7, -27, 10], [6, -27, 10], [12, -17, 9], [0, -13, 11], [0, -20, 12]]) ell(c, x, y, r, r, '#fff', lw);
    ell(c, 9, -27, 4, 7, '#5a4a6a', 2.8); ell(c, 17, -26, 9, 10, '#75638a', 3); ell(c, 14, -36, 7, 5, '#fff', 2.8); auge(20, -28, 2.6); ell(c, 24, -22, 1.8, 1.4, INK, 0);
  }
  if (o.art === 'pinguin') {
    for (const k of [-6, 7]) ell(c, k + s * .5 * Math.sign(k), -2, 7, 3.6, '#ffa51f', 2.8);
    const f = o.jubel ? -1.9 : -.25 - Math.abs(s) * .05; for (const k of [-1, 1]) { c.save(); c.translate(k * 13, -25); c.rotate(k * f); ell(c, 0, 8, 4.5, 11, '#34406e', 2.8); c.restore(); }
    ell(c, 0, -23, 16, 21, '#34406e', 3.2); ell(c, 3, -17, 11, 14, '#fff', 0); ell(c, 3, -33, 10, 7, '#fff', 0); auge(0, -34); auge(9, -34); shape(c, [[1, -31], [16, -28], [2, -25]], '#ffa51f', 2.6);
    tube(c, -12, -22, 13, -21, 4, '#ff4d5e'); tube(c, -10, -21, -12, -11, 4, '#ff4d5e');
  }
  if (o.art === 'hund') {
    tube(c, -17, -21, -25, -31 + Math.sin(o.t * 14) * 4, 3, '#c6cbe0'); ell(c, -25, -32 + Math.sin(o.t * 14) * 4, 3.5, 3.5, '#ff4d6a', 2.5);
    for (const k of [-12, 8]) tube(c, k, -9, k + s * Math.sign(k), -1, 5, '#8087a8');
    shape(c, [[-18, -25], [13, -25], [13, -8], [-18, -8]], '#8ee6d3', 3.2); ell(c, -5, -16, 4.5, 4.5, '#ffc928', 2.6);
    shape(c, [[4, -43], [23, -43], [30, -30], [30, -24], [4, -24]], '#c6cbe0', 3.2); shape(c, [[3, -45], [10, -45], [8, -31], [1, -31]], '#3ba391', 2.8); shape(c, [[13, -40], [24, -40], [24, -31], [13, -31]], INK, 0); if (!zu) ell(c, 19, -35.500, 3, 3.6, '#7dffd9', 0); ell(c, 29, -28, 3, 2.6, INK, 0); tube(c, 16, -44, 16, -51, 2.5, '#c6cbe0'); ell(c, 16, -53, 3, 3, '#ffc928', 2.4);
  }
  if (o.art === 'drache') {
    const f = Math.sin(o.t * (o.laeuft || o.jubel ? 14 : 4)) * 5;
    shape(c, [[-10, -6], [-31, -7], [-34, -16], [-24, -12], [-12, -17]], '#5cc452', 3); for (const k of [-7, 7]) ell(c, k + s * Math.sign(k), -3, 6, 4.5, '#46a23e', 2.8);
    shape(c, [[-6, -24], [-27, -41 - f], [-25, -29 - f * .5], [-18, -27], [-15, -18]], '#ffb02e', 3); ell(c, 0, -15, 14, 13, '#5cc452', 3.2); ell(c, 4, -12, 8, 9, '#fff0a8', 0);
    for (const k of [1, 11]) shape(c, [[k, -41], [k - 1, -51], [k + 6, -42]], '#ffe07a', 2.6); ell(c, 7, -33, 14, 12, '#5cc452', 3.2); ell(c, 15, -29, 8, 6, '#8edb52', 0); auge(4, -35); auge(13, -36); for (const k of [15, 19]) ell(c, k, -30, 1.3, 1.6, INK, 0);
    if (o.jubel) flame(c, 27, -22, .45, o.t);
  }
  c.restore();
}
function vorschau(c, s, hut, t) { // ganze Insel mit Schmuck, Ursprung = Inselmitte
  island(c, s.insel, t); const [x, y] = iso(-3.5, -3.5); c.save(); c.translate(x, y + 10); c.scale(1.5, 1.5); flagge(c, s, t); c.restore();
  c.save(); c.translate(-30, 25); c.scale(2.3, 2.3); part(c, 'kern', { hut, blink: false, t }); c.restore();
  if (s.tier !== 'kein') { c.save(); c.translate(135, 70); c.scale(2.5, 2.5); tier(c, { art: s.tier, t }); c.restore(); }
}
const HEMD = ['#ff8a1c', '#28a9ec', '#ff5fb0', '#8edb52'];
function mensch(c, o) { // kleine Bewohner, Ursprung = Füße
  const hopp = o.jubel ? Math.abs(Math.sin(o.t * 9 + o.nr)) * 16 : o.laeuft ? Math.abs(Math.sin(o.t * (o.eilig ? 16 : 9) + o.nr)) * 4 : 0;
  c.lineJoin = 'round'; c.globalAlpha = .22; ell(c, 0, 1, 11, 5, INK, 0); c.globalAlpha = 1; c.translate(0, -hopp);
  const s = Math.sin(o.t * 12 + o.nr) * (o.laeuft ? 4 : 0); for (const k of [-1, 1]) tube(c, k * 4, -5, k * 4 + s * k, 0, 3, '#5a5f80');
  if (o.jubel) for (const k of [-1, 1]) tube(c, k * 7, -13, k * 14, -25, 3, '#ffd9b0');
  else if (o.hammer) { const w = Math.sin(o.t * 14 + o.nr); tube(c, 7, -12, 15, -16 - w * 6, 3, '#ffd9b0'); tube(c, 15, -16 - w * 6, 17, -26 - w * 6, 2.500, '#a8683a'); shape(c, [[11, -31 - w * 6], [23, -31 - w * 6], [23, -24 - w * 6], [11, -24 - w * 6]], '#c6cbe0', 2.500); }
  shape(c, [[-8, -4], [-7, -17], [7, -17], [8, -4]], o.feind ? '#9355f2' : HEMD[o.nr % 4], 2.800);
  ell(c, 0, -23, 9, 8.500, '#ffd9b0', 2.800); ell(c, -3, -23, 1.500, 2, INK, 0); ell(c, 3, -23, 1.500, 2, INK, 0);
  c.beginPath(); c.arc(0, -25, 9, Math.PI, 0); c.closePath(); c.fillStyle = o.feind ? '#ff5fb0' : '#ffc928'; c.fill(); c.lineWidth = 2.800; c.strokeStyle = INK; c.stroke();
}
const frage = (c, t) => { c.save(); c.translate(0, Math.sin(t * 2.500) * 4); DING.frage(c); c.restore(); };
const FLUCHFARBE = '#8a5cd6';
function ding(c, id) {
  c.lineJoin = c.lineCap = 'round'; if (DING[id]) return DING[id](c);
  // Flüche: violette Wolke mit grimmigem Gesicht
  for (const [x, y, r] of [[-15, 5, 14], [15, 5, 14], [0, -8, 19]]) ell(c, x, y, r, r, FLUCHFARBE, 5); for (const [x, y, r] of [[-15, 5, 13], [15, 5, 13], [0, -8, 18]]) ell(c, x, y, r, r, FLUCHFARBE, 0);
  eyes(c, 0, -4, 5.5, { dir: 1 }); c.lineWidth = 3.5; c.strokeStyle = INK; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, -15); c.lineTo(-3, -10); c.moveTo(14, -15); c.lineTo(3, -10); c.moveTo(-5, 9); c.quadraticCurveTo(0, 4, 5, 9); c.stroke();
}
// Himmel je Welt: [oben, Mitte, unten, ferne Inseln, Gestirn]
const HIMMEL = {
  wiese: ['#2e9fe6', '#7fd6f7', '#fff0c4', '#74c6ec', '#fff2a8'], wueste: ['#f58a3c', '#ffc46b', '#fff0b8', '#f0ad5c', '#fff6c8'], herbst: ['#e8663c', '#ffb36b', '#ffe9b0', '#ee9a5c', '#ffe58a'],
  eis: ['#3f7fd6', '#a3dcff', '#f4fcff', '#8cc6ee', '#ffffff'], zucker: ['#ff86c2', '#ffc3e2', '#fff3d6', '#f7a5d0', '#fff7b8'], sturm: ['#1c1440', '#44347e', '#8a5fae', '#382b68', '#ffe9a8'],
};
HIMMEL.schiff = HIMMEL.wiese;
function icon(c, id) { // für Karten, Schätze und Listen; Zeichenfläche ist auf Feldmaß skaliert
  if (HUT[id.slice(2)] || id === 'k:schiff') { c.save(); c.translate(0, 8); c.scale(.92, .92); part(c, 'kern', { blink: false, hut: id.slice(2) }); c.restore(); return; }
  if (['kran', 'galeone', 'sternwarte', 'mecha'].includes(id)) { c.save(); c.translate(0, 0); c.scale(.46, .46); part(c, id, { blink: false }); c.restore(); return; }
  if (DRAW[id]) return part(c, id, { blink: false });
  if (id === 'figur:schiff') { c.save(); c.translate(0, 8); c.scale(.92, .92); part(c, 'kern', { blink: false, enemy: 1, boss: 'schiff' }); c.restore(); return; }
  if (id.startsWith('figur:')) { c.save(); c.translate(0, -22); c.scale(.25, .25); figur(c, id.slice(6), 0); c.restore(); return; }
  if (id.startsWith('pokal:')) {
    const f = { 1: ['#ffc928', '#fff0a8'], 2: ['#c3cbdc', '#f6f9ff'], 3: ['#d98a4a', '#ffd0a0'] }[id.slice(6)]; c.save(); c.translate(0, -18); c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const q of [-1, 1]) for (const [w, col] of [[13, INK], [6, f[0]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(q * 20, -28); c.bezierCurveTo(q * 44, -30, q * 40, 2, q * 14, 2); c.stroke(); }
    c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = f[0]; c.beginPath(); c.moveTo(-6, 4); c.lineTo(6, 4); c.lineTo(8, 20); c.lineTo(-8, 20); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-26, -40); c.lineTo(26, -40); c.bezierCurveTo(26, -8, 16, 8, 0, 8); c.bezierCurveTo(-16, 8, -26, -8, -26, -40); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = f[1]; c.beginPath(); c.moveTo(-18, -34); c.lineTo(-10, -34); c.bezierCurveTo(-10, -18, -8, -10, -4, -4); c.bezierCurveTo(-14, -8, -18, -22, -18, -34); c.closePath(); c.fill();
    c.fillStyle = '#7a4fd0'; c.fillRect(-19, 20, 38, 12); c.strokeRect(-19, 20, 38, 12); eyes(c, 0, -20, 5.5, { dir: 1 }); c.restore(); return;
  }
  if (id.startsWith('schmuck:')) {
    const [a, w, farbe = 'rot', zweit = 'weiss'] = id.slice(8).split('/'); c.save();
    if (a === 'hut') { c.translate(0, 10); c.scale(.8, .8); part(c, 'kern', { blink: false, hut: w === 'klasse' ? 'helm' : w }); }
    else if (a === 'tier') { c.scale(1.35, 1.35); if (w === 'kein') { c.strokeStyle = '#b9a9c9'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, -32); c.lineTo(12, -8); c.moveTo(12, -32); c.lineTo(-12, -8); c.stroke(); } else tier(c, { art: w, t: 0 }); }
    else if (a === 'insel') { c.translate(0, -42); c.scale(.165, .165); island(c, w, 0); }
    else { c.translate(-32, 14); c.scale(.9, .9); flagge(c, { farbe, zweit, muster: 'uni', symbol: 'kein', [a]: w }, .3); }
    c.restore(); return;
  }
  if (id === 'truhe' || id === 'truheOffen') { c.save(); c.translate(0, 6); c.scale(.8, .8); truhe(c, { offen: id !== 'truhe' }); c.restore(); return; }
  c.save(); c.translate(0, -36); c.scale(1.4, 1.4); ding(c, id); c.restore();
}
const figur = (c, id, t) => { c.lineJoin = 'round'; FIGUR[id](c, t); };
globalThis.Kunst = { wuchsErde, wuchsOben, loch, huegel, flagge, tier, vorschau, FARBE, mensch, frage, figur, INK, iso, shape, ell, tube, part, shot, island, flame, bubble, eyes, truhe, icon, HIMMEL, LOOK };
})();
