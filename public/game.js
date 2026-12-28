// Ablauf, Bedienung und Darstellung. Regeln: sim.js, Zeichnungen: art.js
{
const { WUCHS, feldNr, grenzen, KOMBI, kombisIn, WETTER, wetterFuer, inselform, HAERTE, HAERTE_MAX, SCHMUCK, hutVon, GROSS_LEVEL, wahrzeichen, breite, mitte, felder, bahnAbstand, rng, N, LEVELS, weltBild, festungBauen, START, TYPES, PARTS, STUFEN, upCost, worth, SCHATZ, FLUCH, mods, turnierKampf, WELTEN, weltOf, FAEHIG, FSTUFE, KLASSEN, REIHENFOLGE, AB_STUFE, START_DECK, DECK_MAX, DECK_MIN, stufeAus, xpFuer, punkteFuer, enemyFor, reward, weltkarte, zufallAus, mix, tagHeute, tagesPlan, DUELL, duellTeile, burgKosten, pruefeBurg, burgAlsGegner, near, laneTarget, imFeld, feldMitte, Battle } = Regeln;
const { INK, iso, shape, ell } = Kunst;
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'festungs-schlacht';
const load = k => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } };
// Reisen laden: pop ist nur für die Aufpopp-Bewegung und gilt nach einem Neustart nicht mehr
const lade = k => { const o = load(k); for (const p of [o?.parts, ...(o?.zwei?.teile || [])].flat()) if (p) delete p.pop; return o; };
const store = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* ohne Speicher spielbar */ } };

// ---------- Zustand ----------
let run = load('-reise'), ton = load('-ton') !== false;
let phase = 'start', foe = enemyFor(5, 'boss'), battle = null, speed = 1;
let pick = null;   // Bauteil aus dem Laden
let sel = null;    // angetipptes Bauteil auf einer Insel
let zuletzt = null; // zuletzt gesetztes Bauteil, für die Ziellinie
let ziel = null;   // auf der Weltkarte ausgewählte Spalte
let drag = null, hint = null;
let zielt = null;  // Fähigkeit, die gerade gezielt wird: { q, bahn, side, x, d, fest }
let plan = false;  // Stufen-Ansicht beim Bauen
const DEMO = [['kern', 3, 5], ['holz', 0, 0], ['stein', 1, 0], ['stein', 2, 0], ['stein', 4, 0], ['holz', 5, 0], ['holz', 6, 0], ['kanone', 1, 1], ['schnee', 5, 1], ['huhn', 4, 3], ['chili', 3, 1], ['windrad', 2, 2], ['bienen', 1, 4], ['robo', 4, 5], ['torte', 6, 3]].map(([type, x, d]) => ({ type, x, d }));

// pos = zuletzt besuchte Station der Karte, ort = Station, an der gerade gekämpft wird
const HAUS = 3 + 4 * N; // hier steht der Kern am Anfang
function neueReise(k = Profil.klasse, haerte = 0) {
  const K = KLASSEN[k];
  return { v: 3, klasse: k, level: 1, leben: haerte > 7 ? 2 : 3, haerte, form: inselform(Math.random, [HAUS]), gold: START + (k === 'pirat' ? 40 : 0) - (haerte > 1 ? 40 : 0), xp: 0, punkte: 0, faeh: { off: { id: K.off, st: 1 }, def: { id: K.def, st: 1 } }, deck: [...K.start, ...K.fest, ...Profil.deck(k)],
    types: [...K.start], star: {}, gratis: {}, parts: [{ type: 'kern', x: 3, d: 4 }], wahl: null, schatz: [], fluch: [], karte: weltkarte(), pos: null, ort: null, weg: [] };
}
const ort = r => r.duell ? '-duell' : r.frei ? '-frei' : r.zwei ? '-zwei' : r.endlos ? '-endlos' : r.tag ? '-tag' : '-reise';
const save = () => { if (!run.schau) store(ort(run), run); }; // beim Zuschauen gibt es nichts zu merken
// Bei der Reise des Tages würfeln alle Geräte dasselbe
const zufall = name => run.tag ? zufallAus(`${run.tag}/${run.level}/${name}`) : Math.random;
function tagesReise(tag) {
  const { klasse, deck } = tagesPlan(tag), K = KLASSEN[klasse], r = neueReise(klasse);
  return { ...r, tag, form: inselform(zufallAus(`${tag}/insel`), [HAUS]), deck: [...K.start, ...K.fest, ...deck], karte: weltkarte(zufallAus(`${tag}/karte/1`)) };
}
let gegner = null; // Freund, dessen Festung im Duell angegriffen wird
const duellReise = k => ({ ...neueReise(k), duell: 1, form: null, level: DUELL.level, gold: DUELL.gold, types: duellTypen(k), faeh: { off: { id: KLASSEN[k].off, st: DUELL.faeh }, def: { id: KLASSEN[k].def, st: DUELL.faeh } }, karte: null });
const duellTypen = k => duellTeile(k).filter(t => TYPES[t].klasse && !TYPES[t].gross || Profil.hat(t));
function altesSpiel(o) { // Reisen aus der ersten Version (5 mal 5 Felder, ohne Karte) weiterführen
  if (!o?.parts) return null;
  o.parts.forEach(p => delete p.pop);
  if (o.v === 3) return o;
  let xp = 0, punkte = 0; for (let l = 1; l < o.level; l++) { const a = l % 5 ? 'normal' : 'boss'; xp += xpFuer(l, a); punkte += punkteFuer(l, a); }
  const n = { ...neueReise('bau'), ...o, v: 3, klasse: 'bau', form: null, xp, punkte }; n.deck = ['holz', 'kanone', 'chili', ...START_DECK, 'bienen', 'schnee', 'torte', 'robo'];
  if (o.v === 2) return n; // Fassung 2 kannte Karte und große Inseln schon
  n.level = Math.min(LEVELS, n.level); n.parts.forEach(p => { p.x += 1; });
  const row = (n.level - 1) % 5; if (row) { n.pos = { r: row - 1, c: n.karte[row - 1].findIndex(k => k) }; }
  return n;
}
const reihe = () => (run.level - 1) % 5;
const offen = () => { if (run.pos?.r === reihe()) return []; const R = run.karte[reihe()]; return (run.pos ? run.karte[run.pos.r][run.pos.c].next : [0, 1, 2]).filter(c => R[c]); };
const kraft = () => mods(run.schatz, run.fluch, run.klasse);
const teurer = () => kraft().rabatt * (run.haerte > 5 ? 1.15 : 1), ausbau = p => Math.round(upCost(p.type, p.st || 1) * teurer()), wert = p => worth(p, teurer());
// Optionen für Kinder: gelten nur auf der normalen Reise. run.hilfe merkt sich, was wirklich geholfen hat (1 unsterblich, 2 wachsende Insel)
let optionen = load('-optionen') || {};
const normal = () => !!run && !run.tag && !run.endlos && !ohneReise(), option = q => normal() && !!optionen[q];
const maxLeben = () => run.haerte > 7 ? 2 : 3;
const ruhig = art => art === 'schatz' || art === 'ereignis'; // Stationen ohne Kampf
const ohneReise = () => !!(run.duell || run.frei || run.zwei || run.schau); // Modi ohne Weltkarte, Leben und Punkte
const wetter = () => { if (ohneReise() || !run.ort) return null; const k = run.karte[run.ort.r][run.ort.c]; return wetterFuer(run.level, k.art, k.seed); };

// ---------- Ton ----------
let ac = null;
function beep(f0, f1, dur, type = 'square', vol = .06, delay = 0) {
  if (!ton || !ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const S = {
  bienen: () => beep(240, 300, .18, 'sawtooth', .025), schnee: () => beep(420, 180, .12, 'sine', .08), torte: () => beep(160, 380, .16, 'triangle', .08),
  setzen: () => beep(320, 520, .09, 'triangle', .14), nein: () => beep(180, 120, .15, 'square', .05), weg: () => beep(500, 250, .1, 'triangle', .1),
  kanone: () => beep(200, 60, .14, 'square', .06), chili: () => beep(500, 90, .22, 'sawtooth', .035), wasser: () => beep(280, 760, .12, 'sine', .09),
  huhn: () => { beep(700, 1000, .07, 'square', .035); beep(1000, 600, .12, 'square', .035, .08); }, riese: () => { beep(260, 520, .2, 'square', .08); beep(520, 200, .5, 'square', .08, .2); },
  breitseite: () => beep(120, 40, .3, 'square', .06), galeone: () => beep(130, 45, .25, 'square', .03), mecha: () => beep(90, 300, .22, 'sawtooth', .05), sternwarte: () => beep(1200, 500, .3, 'sine', .06), hit: () => beep(150, 70, .08, 'triangle', .09), kaputt: () => { beep(220, 35, .35, 'sawtooth', .07); beep(90, 30, .4, 'square', .05); },
  schatz: () => [659, 880, 1175].forEach((f, i) => beep(f, f, .2, 'triangle', .12, i * .1)),
  blase: () => beep(600, 1300, .16, 'sine', .06), blitz: () => beep(1400, 50, .4, 'sawtooth', .06),
  sieg: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, f, .22, 'square', .06, i * .13)), verloren: () => [392, 330, 262].forEach((f, i) => beep(f, f * .94, .3, 'triangle', .13, i * .22)),
};
addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { /* stumm */ } }, true);

// ---------- Bühne ----------
const cv = $('welt'), c = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, T = 0, sky = null, himmel = 'wiese';
const isl = [{ x: 0, y: 0, s: 0 }, { x: 0, y: 0, s: 0 }]; // Mitte und Maßstab beider Inseln
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  sky = document.createElement('canvas'); sky.width = cv.width; sky.height = cv.height;
  const k = sky.getContext('2d'); k.scale(dpr, dpr);
  const F = Kunst.HIMMEL[himmel], g = k.createLinearGradient(0, 0, 0, H); g.addColorStop(0, F[0]); g.addColorStop(.55, F[1]); g.addColorStop(1, F[2]); k.fillStyle = g; k.fillRect(0, 0, W, H);
  k.save(); k.translate(W * .84, H * .16); k.fillStyle = himmel === 'sturm' ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.13)';
  for (let i = 0; i < 12; i++) { k.rotate(Math.PI / 6); k.beginPath(); k.moveTo(0, 0); k.lineTo(-H * .13, -H * 1.3); k.lineTo(H * .13, -H * 1.3); k.fill(); }
  k.fillStyle = F[4]; k.beginPath(); k.arc(0, 0, Math.min(W, H) * .11, 0, 7); k.fill(); k.restore();
  for (const [x, y, r] of [[.12, .3, .05], [.9, .47, .04], [.07, .62, .035]]) { // ferne Inseln
    const R = Math.max(W, 500) * r * 1.4; k.fillStyle = F[3]; k.beginPath(); k.ellipse(W * x, H * y, R, R * .3, 0, 0, 7); k.fill(); k.beginPath(); k.moveTo(W * x - R, H * y); k.quadraticCurveTo(W * x - R * .4, H * y + R * .5, W * x, H * y + R * 1.1); k.quadraticCurveTo(W * x + R * .4, H * y + R * .5, W * x + R, H * y); k.fill();
  }
  if (himmel === 'sturm') { k.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { k.globalAlpha = .3 + (i % 5) * .13; k.beginPath(); k.arc((i * 137.5) % W, (i * 71.3) % (H * .75), 1 + (i % 3) * .5, 0, 7); k.fill(); } k.globalAlpha = 1; }
  document.body.style.background = F[1];
  place(1);
}
const setHimmelStill = h => { himmel = h; };
function setHimmel(h) { if (h === 'schiff' || !Kunst.HIMMEL[h]) h = 'wiese'; if (h !== himmel) { himmel = h; resize(); } }
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: (i * .37) % 1, y: .08 + (i * .173) % .85, s: .5 + (i % 3) * .3, v: .004 + (i % 3) * .003 }));
function cloud(x, y, s) {
  c.fillStyle = '#fff'; c.beginPath();
  for (const [a, b, r] of [[-46, 4, 22], [-18, -10, 31], [18, -5, 27], [46, 6, 19]]) { c.moveTo(x + a * s + r * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, 7); }
  c.rect(x - 46 * s, y + 2 * s, 92 * s, 24 * s); c.fill();
  c.fillStyle = '#d8f1fc'; c.beginPath(); c.ellipse(x, y + 23 * s, 62 * s, 6 * s, 0, 0, 7); c.fill();
}
// Kamera: beim Bauen ist die eigene Insel groß, im Kampf sind beide gleich groß
function target() { // eine gewachsene Insel wird kleiner gezeichnet und sitzt mit ihrer Mitte dort, wo sonst die alte Mitte liegt
  const L = zielOrt(), n = wuchs(0); if (!n) return L;
  const G = grenzen(n), f = (G.x1 - G.x0 + G.d1 + 2) / (2 * N), s = L[0].s / f, [a, b] = iso((G.x0 + G.x1) / 2 - 3, G.d1 / 2 - 3);
  L[0] = { x: L[0].x - a * s, y: L[0].y - b * s, s }; return L;
}
function zielOrt() {
  if (phase === 'start') {
    const q = W > H * 1.15 ? Math.min(W / 1560, H / 870) : Math.min(W / 950, H / 1700);
    return W > H * 1.15 ? [{ x: W * .24, y: H * .56, s: q }, { x: W * .77, y: H * .47, s: q }] : [{ x: W * .4, y: H * .625, s: q }, { x: W * .63, y: H * .405, s: q * .82 }];
  }
  const r = $('buehne').getBoundingClientRect(), w = r.width, h = r.height, bau = phase !== 'kampf' && phase !== 'ende', top = r.top + (bau ? 0 : 30), hh = r.bottom - top, boss = foe.boss ? 1 : 0;
  if (w > hh * 1.2) {
    const s = Math.min(w / 1560, hh / (560 + 90 * boss)), e = bau ? s * .86 : s, m = r.left + w / 2, wide = Math.min(w / 2, s * 860);
    return [{ x: m - wide * .5, y: top + hh * .58, s }, { x: m + wide * .54, y: top + hh * (.46 + .08 * boss), s: e }];
  }
  if (bau) {
    const s = Math.min(w / 772, hh / 780), e = s * (boss ? .56 : .62);
    return [{ x: r.left + w * .5, y: r.bottom - 218 * s, s }, { x: r.left + w - Math.max(395 * e, w * .3), y: top + Math.max((255 + 120 * boss) * e, hh * .27), s: e }];
  }
  const s = Math.min(w / 790, hh / (880 + 110 * boss)), gap = Math.min(hh * .47, 440 * s);
  return [{ x: r.left + w * .48, y: top + hh * .5 + gap * .5 + (25 + 60 * boss) * s, s }, { x: r.left + w * .52, y: top + hh * .5 - gap * .5 + (25 + 60 * boss) * s, s }];
}
function place(k) { target().forEach((t, i) => { for (const q in t) isl[i][q] += (t[q] - isl[i][q]) * k; }); }
const bob = i => calm ? 0 : Math.sin(T * 1.1 + i * 2) * 4 * isl[i].s;
// Feld -> lokale Inselkoordinaten. Vordere Reihen zeigen zueinander.
const cellFlach = (side, x, d) => iso(x - (N - 1) / 2, (side ? N - 1 - d : d) - (N - 1) / 2), HOCH = 15;
const form = side => side ? foe.form : phase === 'start' ? null : run?.form, istLoch = (side, x, d) => !!form(side)?.loch.includes(feldNr(x, d));
const wuchs = side => side || phase === 'start' ? 0 : run?.wuchs || 0; // Zahl der angewachsenen Felder
const feldDa = (side, x, d) => x >= 0 && x < N && d >= 0 && d < N ? !istLoch(side, x, d) : WUCHS.slice(0, wuchs(side)).some(f => f[0] === x && f[1] === d);
const alleFelder = side => { const f = []; for (let x = 0; x < N; x++) for (let d = 0; d < N; d++) f.push([x, d]); return [...f, ...WUCHS.slice(0, wuchs(side))]; };
const cell = (side, x, d) => { const p = cellFlach(side, x, d); if (form(side)?.huegel.includes(feldNr(x, d))) p[1] -= HOCH; return p; };
const stand = (side, p) => { if (breite(p) === 1) return cell(side, p.x, p.d); const m = mitte(p); return cellFlach(side, m.x, m.d); }; // Bodenmitte eines Bauteils
function at(side, x, d, up = 0) { const [a, b] = cell(side, x, d), I = isl[side]; return [I.x + a * I.s, I.y + bob(side) + (b - up) * I.s]; }
function atTeil(side, p, up = 0) { const [a, b] = stand(side, p), I = isl[side]; return [I.x + a * I.s, I.y + bob(side) + (b - up * (breite(p) > 1 ? 1.7 : 1)) * I.s]; }
function tileRoh(side, px, py) { // auch außerhalb der Insel
  const I = isl[side], a = (px - I.x) / I.s / 50, b = (py - I.y - bob(side)) / I.s / 25;
  const x = Math.round((a + b) / 2) + (N - 1) / 2, y = Math.round((b - a) / 2) + (N - 1) / 2, d = side ? N - 1 - y : y;
  return [x, d];
}
function tileAt(side, px, py) { const [x, d] = tileRoh(side, px, py); return feldDa(side, x, d) ? { x, d } : null; }
const order = (side, list) => { const tief = p => { const m = mitte(p); return m.x + (side ? -m.d : m.d); }; return [...list].sort((a, b) => tief(a) - tief(b)); };
const deckt = (p, t) => felder(p).some(([x, d]) => x === t.x && d === t.d);
function hitPart(side, list, px, py) {
  for (const p of order(side, list).reverse()) {
    const [x, y] = atTeil(side, p), s = isl[side].s * (breite(p) > 1 ? 1.7 : 1);
    if (Math.abs(px - x) < 27 * s && py > y - 58 * s && py < y + 12 * s) return p;
  }
  const t = tileAt(side, px, py); return t && list.find(p => deckt(p, t));
}

// ---------- Effekte ----------
let fx = [], shake = 0, dark = 0, flash = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const upos = (u, up = 26) => atTeil(u.side, u, up);
function puff(x, y, s, cols, n = 8, v = 90) { if (fx.length > 260) return; for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), q = rnd(.3, 1) * v * s; fx.push({ k: 'p', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40 * s, r: rnd(4, 9) * s, col: cols[i % cols.length], t: 0, life: rnd(.35, .7) }); } }
const wort = (x, y, s, text, col) => (s > isl[0].s * 1.5 || fx.filter(f => f.k === 'w').length < 2) && fx.push({ k: 'w', x, y, text, col, r: s, rot: rnd(-.2, .2), t: 0, life: .75 });
const zahl = (x, y, text, col, s) => fx.filter(f => f.k === 'n').length < 12 && fx.push({ k: 'n', x: x + rnd(-8, 8), y, text, col, r: s, t: 0, life: .8 });
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const COLS = { kanone: ['#d9a55b', '#ffe08a'], chili: ['#ff5a1f', '#ffb020'], wasser: ['#46b4ff', '#d4f1ff'], huhn: ['#fff', '#ffe08a'], riese: ['#fff', '#ffe08a'], breitseite: ['#4a4468', '#ffb020'], bienen: ['#ffd23f', '#fff'], schnee: ['#fff', '#bfe4f5'], torte: ['#fff', '#ffb3dc'], eier: ['#fff6e0', '#ffd23f'], feuerregen: ['#ff5a1f', '#ffb020'], atem: ['#ff5a1f', '#ffb020'], hagel: ['#d9a55b', '#ffe08a'], schwarm: ['#ffd23f', '#fff'], feuerwerk: ['#ff5a1f', '#ffe14d', '#ff5fb0'], sterne: ['#ffe14d', '#fff'], salve: ['#4a4468', '#ffb020'], satellit: ['#ff5a7a', '#fff'], dreier: ['#4a4468', '#ffc928'], papagei: ['#ff4d5e', '#4db848'], zauber: ['#ffe14d', '#b9a8f0'], laser: ['#ff5a7a', '#fff'], drohne: ['#8ee6d3', '#fff'], galeone: ['#4a4468', '#ffb020'], sternwarte: ['#ffe14d', '#fff'], mecha: ['#c6cbe0', '#ff8a1c'] };
const RUF = { breitseite: 'BREITSEITE!', feuerregen: 'FEUERREGEN!', eier: 'EIERALARM!', frost: 'EISZEIT!', zucker: 'ZUCKERGUSS!', atem: 'FEUERATEM!' };
function consume() {
  for (const e of battle.events) {
    const s = isl[0].s;
    if (e.k === 'schuss') { S[e.s.type]?.(); const [x, y] = upos(e.s.from, 45); if (e.s.type !== 'riese') puff(x, y, s, ['#fff', '#f0e8ff'], 3, 50); }
    else if (e.k === 'einschlag') { const [x, y] = upos(e.s.to); S.hit(); puff(x, y, s, COLS[e.s.type] || ['#fff'], e.s.type === 'riese' ? 26 : 6, e.s.type === 'riese' ? 260 : 90); if (e.s.type === 'riese') { shake = 14; wort(x, y - 30 * s, s * 2, 'PLUMPS!', '#ffc928'); } }
    else if (e.k === 'treffer') { e.u.hitT = T; const [x, y] = upos(e.u, 62); if (e.n >= 7) zahl(x, y, Math.round(e.n), e.fire || e.src === 'chili' ? '#ffb020' : '#fff', s); if (e.u.type === 'kern' && e.n > 7) shake = Math.max(shake, 5); }
    else if (e.k === 'kaputt') { const [x, y] = upos(e.u); S.kaputt(); shake = Math.max(shake, 7); puff(x, y, s, ['#c98142', '#fff', '#ffc928', '#b1b7d1'], 14, 170); wort(x, y - 20 * s, s, pickOne(['BUMM!', 'KRACH!', 'RUMMS!', 'ZACK!']), pickOne(['#ffc928', '#ff7a5c', '#7fe3ff'])); }
    else if (e.k === 'blasePlatzt' || e.k === 'blaseHaelt') { const [x, y] = upos(e.u, 30); if (e.k === 'blasePlatzt') { S.blase(); zahl(x, y - 30 * s, 'Plopp!', '#bdf3ff', s); } }
    else if (e.k === 'blasen') S.blase();
    else if (e.k === 'geloescht') { const [x, y] = upos(e.u); puff(x, y, s, COLS.wasser, 6, 60); }
    else if (e.k === 'steht') { const [x, y] = upos(e.u); S.schatz(); puff(x, y, s, ['#ffc928', '#fff', '#8ee6d3'], 14, 150); wort(x, y - 40 * s, s * 1.2, 'WIEDER DA!', '#5cc452'); }
    else if (e.k === 'heilt') { const [x, y] = upos(e.u, 50); if (Math.random() < .5) zahl(x, y, '+', '#9be07c', s * 1.2); }
    else if (e.k === 'faehig') { const f = FAEHIG[e.id], [x, y] = at(e.slot === 'off' ? 1 : 0, 3, 3, 150); wort(x, y, s * 1.8, f.name.toUpperCase() + '!', e.slot === 'off' ? '#ff8a1c' : '#28bdf0'); (e.slot === 'off' ? S.riese : S.schatz)(); }
    else if (e.k === 'verweht') { const [x, y] = upos(e.u, 50); zahl(x, y, 'Verweht!', '#dff4ff', s); }
    else if (e.k === 'daneben') { const [x, y] = upos(e.u, 50); zahl(x, y, 'Daneben!', '#dff4ff', s); }
    else if (e.k === 'zurueck' || e.k === 'sprung') { const [x, y] = upos(e.u, 50); zahl(x, y, e.k === 'sprung' ? 'Boing!' : 'Zurück!', '#c9b8ff', s); S.blase(); }
    else if (e.k === 'funke') fx.push({ k: 'f', a: upos(e.u, 30), b: upos(e.v, 30), r: s, t: 0, life: .22 });
    else if (e.k === 'wirbel') { const [x, y] = upos(e.u); puff(x, y, s, ['#dff4ff', '#a3dcff'], 7, 110); }
    else if (e.k === 'eis') { const [x, y] = upos(e.u); puff(x, y, s, COLS.schnee, 8, 80); }
    else if (e.k === 'wut') { const [x, y] = upos(battle.core(1), 150); wort(x, y, s * 1.9, 'WÜTEND!', '#ff4d6a'); shake = 12; }
    else if (e.k === 'kraft') { (e.kind === 'eier' ? S.huhn : e.kind === 'frost' || e.kind === 'zucker' ? S.blase : S.breitseite)(); const [x, y] = at(1, 3, 2, 110); wort(x, y, s * 1.9, RUF[e.kind], '#ff4d6a'); shake = 8; }
    else if (e.k === 'blitz') { S.blitz(); flash = 1; for (const q of [0, 1]) { const [x, y] = upos(battle.core(q), 60); fx.push({ k: 'z', x, y, t: 0, life: .3, seed: Math.random() * 9 }); } }
  }
  battle.events.length = 0;
}
function drawFx(dt) {
  c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  fx.sort((a, b) => (a.k === 'w') - (b.k === 'w') || (a.r - b.r) * (a.k === 'w')); // Comic-Wörter liegen oben
  for (const f of fx) {
    f.t += dt; const p = f.t / f.life; if (p >= 1) continue;
    if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 220 * dt; ell(c, f.x, f.y, f.r * (1 - p * .7), f.r * (1 - p * .7), f.col, 2); }
    else if (f.k === 'n') { c.globalAlpha = p > .6 ? (1 - p) / .4 : 1; c.font = `400 ${Math.max(14, 25 * f.r)}px "Lilita One","Arial Black",sans-serif`; c.lineWidth = 5; c.strokeStyle = INK; const y = f.y - p * 34 * f.r; c.strokeText(f.text, f.x, y); c.fillStyle = f.col; c.fillText(f.text, f.x, y); c.globalAlpha = 1; }
    else if (f.k === 'w') {
      const q = f.r * Math.min(1, p * 7) * (p > .8 ? (1 - p) * 5 : 1); if (q <= 0) continue;
      c.save(); c.font = '400 32px "Lilita One","Arial Black",sans-serif'; const w = c.measureText(f.text).width / 2 + 22;
      c.translate(Math.max(w * q, Math.min(W - w * q, f.x)), f.y); c.rotate(f.rot); c.scale(q, q);
      shape(c, Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, r = i % 2 ? .78 : 1.12; return [Math.cos(a) * w * r, Math.sin(a) * 38 * r]; }), f.col, 4);
      c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(f.text, 0, 1); c.fillStyle = '#fff'; c.fillText(f.text, 0, 1); c.restore();
    } else if (f.k === 'f') { c.lineCap = 'round'; c.beginPath(); c.moveTo(...f.a); c.lineTo((f.a[0] + f.b[0]) / 2 + 8 * f.r, (f.a[1] + f.b[1]) / 2 - 14 * f.r); c.lineTo(...f.b); c.lineWidth = 8 * f.r; c.strokeStyle = '#5b35c8'; c.stroke(); c.lineWidth = 4 * f.r; c.strokeStyle = '#ffe14d'; c.stroke(); }
    else { c.beginPath(); c.moveTo(f.x + 30, 0); for (let i = 1; i < 6; i++) c.lineTo(f.x + Math.sin(f.seed + i * 2.6) * 24, f.y * i / 6); c.lineTo(f.x, f.y); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#fff6a0'; c.stroke(); }
  }
  fx = fx.filter(f => f.t < f.life);
}

// ---------- Zeichnen ----------
// Mauern bewegen sich nicht: einmal zeichnen, dann als Bild wiederverwenden
const bilder = {};
function mauer(t) {
  let b = bilder[t]; const Q = 1.7;
  if (!b) { b = bilder[t] = document.createElement('canvas'); b.width = 120 * Q; b.height = 120 * Q; const k = b.getContext('2d'); k.scale(Q, Q); k.translate(60, 88); Kunst.part(k, t); }
  c.drawImage(b, -60, -88, 120, 120);
}
function drawIsland(side, dt) {
  const I = isl[side], kampf = battle && (phase === 'kampf' || phase === 'ende');
  const list = !kampf && phase === 'ende' ? [] : kampf ? battle.units[side] : side ? foe.parts : phase === 'start' ? DEMO : run.parts;
  c.save(); c.translate(I.x, I.y + bob(side)); c.scale(I.s, I.s);
  const stil = side ? foe.stil : meinStil();
  const W = WUCHS.slice(0, wuchs(side)).map(([x, d], i) => [x - 3, d - 3, (x + d) % 2 === 0, phase === 'bau' && i >= run.wuchs - (run.wuchsNeu || 0)]).sort((a, b) => a[0] + a[1] - b[0] - b[1]), hinten = f => f[0] < -3 && f[1] <= 3;
  if (W.length) Kunst.wuchsErde(c, W.filter(hinten), stil.insel);
  Kunst.island(c, side ? foe.look : stil.insel, calm ? 0 : T, side ? foe.figur : null);
  if (W.length) { Kunst.wuchsErde(c, W.filter(f => !hinten(f)), stil.insel); Kunst.wuchsOben(c, W, stil.insel, (x, y) => { x += 3; y += 3; return x >= 0 && x < N && y >= 0 && y < N || feldDa(0, x, y); }); }
  if (stil) { const [x, y] = iso(-N / 2, -N / 2); c.save(); c.translate(x, y + 10); Kunst.flagge(c, stil, calm ? 0 : T); c.restore(); }
  const F = form(side); if (F) {
    for (const k of F.loch) { const [x, y] = cellFlach(side, k % N, Math.floor(k / N)); Kunst.loch(c, x, y, Kunst.HIMMEL[himmel][1]); }
    for (const k of [...F.huegel].sort((a, b) => cellFlach(side, a % N, Math.floor(a / N))[1] - cellFlach(side, b % N, Math.floor(b / N))[1])) { const [x, y] = cellFlach(side, k % N, Math.floor(k / N)); Kunst.huegel(c, x, y, HOCH, side ? foe.look : stil.insel); }
  }
  const raute = (p, q) => { const [x, y] = stand(side, p), g = q * (breite(p) > 1 ? 2.06 : 1); return [[x - g, y], [x, y + g / 2], [x + g, y], [x, y - g / 2]]; }, mark = (p, fill, w) => shape(c, raute(p, 47), fill, w);
  if (phase === 'bau') {
    const a = sel && sel.side === side ? sel.p : null, type = side ? null : pick;
    if (!side && !plan && (type || a)) for (const [x, d] of alleFelder(0)) if (!istLoch(0, x, d) && !run.parts.some(p => deckt(p, { x, d }))) mark({ x, d }, 'rgba(255,255,255,.38)', 0);
    if (a) mark(a, '#ffc928', 4);
    if (!side && drag?.moved && drag.over) mark({ ...drag.over, type: drag.p.type }, '#ffc928', 4);
    const boni = p => TYPES[p.type].near && list.forEach(q => { if (near(p, q) && (p.type === 'blase' || TYPES[q.type].dmg)) mark(q, p.type === 'blase' ? '#bdf3ff' : '#ffe36b', 3); });
    if (plan) { /* Platten zeigen hier nur die Stufe */ } else if (a) boni(a); else if (!type) list.forEach(boni);
  }
  if (kampf && phase === 'kampf') { // Zielfelder am Boden: beim Zielen, unter dem fallenden Huhn und unter Schild oder Wirbelsturm
    const felder = battle.felder.filter(z => z.side === side).map(z => [z, z.id === 'schild' ? '#7fdcff' : '#e3d9ff', z.t < 2 && !calm && Math.sin(T * 14) > 0]);
    for (const s of battle.shots) if (s.type === 'riese' && s.to.side === side) felder.push([s.to, '#ff8a94']);
    if (zielt?.side === side) felder.push([zielt, side ? '#ff8a94' : '#7fdcff']);
    for (const [z, col, aus] of felder) if (!aus) for (const [x, d] of alleFelder(side)) if (z.bahn ? x === z.x : imFeld({ x, d }, z)) mark({ x, d }, col, 2.5);
  }
  if (!side || foe.art === 'duell') for (const [, a, b] of kombisIn(kampf ? list.filter(u => u.hp > 0) : phase === 'start' ? [] : list)) { // Kombinationen: goldenes Band
    const p = stand(side, a), q = stand(side, b); c.lineCap = 'round'; for (const [col, w] of [[INK, 17], ['#ffc928', 11], ['#fff6c0', 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); }
  }
  const PLATTE = [null, '#f3ecff', '#4fb4ff', '#ffc21a'], stufen = plan && phase === 'bau';
  // Bodenplatten zuerst, damit keine ein Gebäude verdeckt: Stufe 2 blau, Stufe 3 gold
  for (const u of list) if (u.type !== 'kern' && ((u.st || 1) > 1 || stufen) && !(kampf && u.hp <= 0) && u !== (drag?.moved && drag.p)) { mark(u, PLATTE[u.st || 1], 3); }
  if (phase === 'bau' && sel?.side === side) { shape(c, raute(sel.p, 47), null, 9); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); }
  const leute = side && foe.art === 'geheim' ? [] : bewohner(side, list, dt, kampf, stil?.tier);
  for (const u of order(side, [...list, ...leute])) {
    if (u.mensch) { const [x, y] = menschOrt(side, u); c.save(); c.translate(x, y); if (u.art) Kunst.tier(c, { ...u, t: calm ? 0 : T }); else Kunst.mensch(c, { ...u, t: calm ? 0 : T, feind: side }); c.restore(); continue; }
    if (drag?.moved && u === drag.p) continue;
    const [x, y] = stand(side, u), g = breite(u) > 1 ? 1.9 : 1;
    c.save(); c.translate(x, y);
    if (kampf && u.hp <= 0) { c.scale(g, g); ell(c, 0, 0, 30, 14, 'rgba(42,26,74,.35)', 0); for (const [a, b, r] of [[-14, 0, 8], [8, 4, 9], [2, -7, 7]]) ell(c, a, b, r, r * .7, '#8a7a9a', 3); c.restore(); continue; }
    const w = kampf && T - (u.hitT ?? -9) < .16 ? Math.sin(T * 70) * 4 : 0;
    c.translate(w, 0);
    const pop = u.pop ? Math.min(1, (T - u.pop) * 6) : 1; if (pop < 1) c.scale(1.25 - pop * .25, .5 + pop * .5);
    if (stufen && u.type !== 'kern') { c.translate(0, 5); c.scale(.66, .66); }
    if (u.type === 'holz' || u.type === 'stein') mauer(u.type);
    else Kunst.part(c, u.type, { t: calm ? 0 : T, dir: side ? -1 : 1, enemy: side, hut: side ? foe.hut : hutVon(stil, run?.klasse || 'bau'), boss: side && (foe.boss || foe.art === 'elite') && (foe.look === 'schiff' ? 'schiff' : 'krone'), kick: u.kick ?? 9, stand: u.stand, stun: u.stun || 0, frac: kampf ? u.hp / u.max : 1, seed: u.x * 1.3 + u.d * 2.1 });
    if (kampf) {
      c.scale(g, g);
      if (u.eis > 0) { c.globalAlpha = .6; shape(c, [[-34, 8], [-36, -52], [-14, -68], [30, -58], [36, 4], [4, 18]], '#a8e4ff', 3); c.globalAlpha = 1; }
      else if (u.frost > 0) for (const [a, b] of [[-20, -8], [18, -14], [2, 4]]) ell(c, a, b, 6, 5, '#eafaff', 2);
      if (u.burn > 0) { Kunst.flame(c, -14, 2, .6, T); Kunst.flame(c, 15, 0, .5, T + 1); }
      if (u.bub > 0) { Kunst.bubble(c, 0, -30, 46, .9); if (u.dick > 0) { ell(c, 0, -30, 48, 48, null, 6); c.strokeStyle = '#28bdf0'; c.lineWidth = 5; c.stroke(); } }
      if (u.hp < u.max && u.type !== 'kern') { const f = u.hp / u.max; c.fillStyle = INK; c.fillRect(-24, 10, 48, 10); c.fillStyle = f > .5 ? '#8edb52' : f > .25 ? '#ffc928' : '#ff4d6a'; c.fillRect(-21, 13, 42 * f, 4); }
    }
    c.restore();
  }
  // Stufenschilder ganz oben, damit sie auf einer vollen Insel immer lesbar sind
  if (phase === 'bau') for (const u of order(side, list)) {
    const st = u.st || 1; if (u.type === 'kern' || (drag?.moved && u === drag.p) || (st < 2 && !stufen)) continue;
    const [x, y] = stand(side, u), R = stufen ? 15 : 12.5, preis = stufen && !side && st < STUFEN ? ausbau(u) : 0; c.save(); c.translate(x - (preis ? 17 : 0), y + (stufen ? 6 : 9) + (breite(u) > 1 ? 32 : 0));
    ell(c, 0, 0, R, R, PLATTE[st], 3.5); c.font = `400 ${stufen ? 22 : 18}px "Lilita One","Arial Black",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(st, 0, 1);
    if (stufen && !side && run.star[u.type]) shape(c, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 11; return [-14 + Math.cos(a) * r, -12 + Math.sin(a) * r]; }), '#ff4d6a', 2.5); // durch Karten verstärkt
    if (preis) { // Preis zum Verbessern: grün, wenn das Gold reicht
      c.font = '400 21px "Lilita One","Arial Black",sans-serif'; const w = c.measureText(preis).width + 10, da = preis <= run.gold;
      shape(c, [[13, -13], [17 + w, -13], [17 + w, 13], [13, 13]], da ? '#5cd84a' : '#cfc6d8', 3); c.fillStyle = da ? INK : '#6b5f7d'; c.fillText(preis, 15 + w / 2, 1);
    }
    c.restore();
  }
  if (stufen && sel && !side) { shape(c, raute(sel.p, 50), null, 14); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke(); }
  if (zielt?.side === side) { // Umriss über den Gebäuden, damit er auf voller Insel sichtbar bleibt
    const h = zielt.bahn ? [.5, N / 2] : [1.5, 1.5], [x, y] = cellFlach(side, zielt.x, zielt.bahn ? (N - 1) / 2 : zielt.d), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [u, v] = iso(a * h[0], b * h[1]); return [x + u, y + v]; });
    c.lineJoin = 'round'; shape(c, P, null, 20); c.strokeStyle = '#fff'; c.lineWidth = 14; c.stroke(); c.strokeStyle = side ? '#ff2d50' : '#1496e0'; c.lineWidth = 8 + (calm ? 0 : Math.sin(T * 7) * 2); c.stroke();
  }
  if (kampf && battle) dauerEffekte(side);
  if (side && foe.art === 'geheim') { // was dort gebaut wird, bleibt im Nebel
    for (let i = 0; i < 9; i++) for (const [a, b, q] of [[-46, 0, 46], [0, -16, 60], [48, 2, 44]]) ell(c, (i % 3 - 1) * 150 + a + (calm ? 0 : Math.sin(T * .7 + i) * 14), Math.floor(i / 3) * 62 - 75 + b, q, q * .62, i % 2 ? '#fff' : '#eef6fb', 0);
    c.save(); c.scale(2.2, 2.2); c.translate(0, 18); Kunst.frage(c, calm ? 0 : T); c.restore();
  }
  c.restore();
}
// ---------- Bewohner ----------
// Laufen über freie Felder, hämmern im Kampf an beschädigten Gebäuden und jubeln beim Sieg. Nur fürs Auge.
const volk = [[], []];
const menschOrt = (side, m) => { const a = cell(side, m.von[0], m.von[1]), b = cell(side, m.nach[0], m.nach[1]); return [a[0] + (b[0] - a[0]) * m.p, a[1] + (b[1] - a[1]) * m.p]; };
function bewohner(side, list, dt, kampf, tier) { // der fünfte ist das Maskottchen
  if (phase === 'bau' && plan) return [];
  const V = volk[side], da = new Set(list.filter(u => !(kampf && u.hp <= 0)).flatMap(u => felder(u).map(([x, d]) => feldNr(x, d)))), frei = (x, d) => !da.has(feldNr(x, d)) && feldDa(side, x, d);
  while (V.length < 5) V.push({ mensch: 1, nr: V.length, von: null, nach: null, p: 0, warte: Math.random() * 2 });
  const jubel = phase === 'ende' && battle && (battle.over === 'sieg') === !side;
  V[4].art = tier && tier !== 'kein' ? tier : null;
  for (const m of V) {
    if (!m.nach || !frei(...m.nach)) { // neuer Platz, wenn dort gebaut wurde
      const f = alleFelder(side).filter(q => frei(...q));
      m.weg = !f.length; if (m.weg) continue; m.von = m.nach = pickOne(f); m.p = 1;
    }
    m.weg = false; m.jubel = jubel; m.eilig = kampf && phase === 'kampf'; m.hammer = false;
    if (m.p < 1) m.p = Math.min(1, m.p + dt * (m.eilig ? 1.6 : .7));
    else if (!jubel) {
      const [x, d] = m.nach, kaputt = m.eilig && !m.art && list.find(u => u.hp > 0 && u.hp < u.max && Math.abs(u.x - x) + Math.abs(u.d - d) === 1);
      if (kaputt) m.hammer = true;
      if ((m.warte -= dt) <= 0) { m.warte = kaputt ? 2 : m.eilig ? .1 : .5 + Math.random() * 3; const z = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, d + b]).filter(q => frei(...q)); if (z.length) { m.von = m.nach; m.nach = pickOne(z); m.p = 0; } }
    }
    m.x = m.von[0] + (m.nach[0] - m.von[0]) * m.p; m.d = m.von[1] + (m.nach[1] - m.von[1]) * m.p; m.laeuft = m.p < 1;
    if (m.art && m.laeuft) m.links = cell(side, ...m.nach)[0] < cell(side, ...m.von)[0];
  }
  return V.filter(m => !m.weg && (m.nr < 4 || m.art));
}
function zeichneWetter(w) { // Regen, Schnee, Wind oder flimmernde Hitze über dem ganzen Bild
  const t = calm ? 1 : T; c.lineCap = 'round';
  if (w === 'regen') { c.fillStyle = 'rgba(40,60,120,.16)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(225,244,255,.65)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97.3 + t * 90) % (W + 40) - 20, y = (i * 61.7 + t * 620) % (H + 40) - 20; c.moveTo(x, y); c.lineTo(x - 4, y - 17); } c.stroke(); }
  if (w === 'schnee') { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); for (let i = 0; i < 60; i++) { const x = (i * 83.1 + Math.sin(t + i) * 24 + t * 30) % (W + 20), y = (i * 47.9 + t * (50 + i % 4 * 14)) % (H + 20) - 10, r = 2 + i % 3; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); }
  if (w === 'wind') { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { const x = (i * 211 + t * 420) % (W + 300) - 200, y = H * (.1 + (i * .137) % .8); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 50, y - 14, x + 90, y + 14, x + 140, y); c.stroke(); } }
  if (w === 'hitze') { c.fillStyle = `rgba(255,140,40,${.13 + (calm ? 0 : Math.sin(t * 2) * .03)})`; c.fillRect(0, 0, W, H); }
}
function dauerEffekte(side) { // laufende Fähigkeiten sichtbar machen
  const D = battle.dauer, tafel = (t, col, y) => { c.font = '400 34px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = INK; c.strokeText(t, 0, y); c.fillStyle = col; c.fillText(t, 0, y); };
  if (side && D.zeitlupe > 0) { c.globalAlpha = .28; ell(c, 0, -20, 330, 185, '#38a8f5', 0); c.globalAlpha = 1; tafel('Zeitlupe', '#a8efff', 205); }
  if (!side && D.spiegel > 0) { c.globalAlpha = .3; ell(c, 0, -30, 330, 200, '#a78bff', 0); c.globalAlpha = 1; ell(c, 0, -30, 330, 200, null, 7); tafel('Spiegel', '#e0d4ff', 205); }
  if (!side && D.nebel > 0) { c.globalAlpha = .6; for (let i = 0; i < 6; i++) { const x = ((i * 137 + (calm ? 0 : T * 40)) % 620) - 310; for (const [a, b, q] of [[-40, 0, 40], [0, -14, 52], [44, 2, 38]]) ell(c, x + a, -90 + (i % 3) * 75 + b, q, q * .6, '#eef6fb', 0); } c.globalAlpha = 1; tafel('Nebel', '#fff', 205); }
  if (!side && D.turbo > 0) tafel('Turbo', '#ffe14d', 205);
}
function arc(a, b, h, p) { return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p - Math.sin(p * Math.PI) * h]; }
function aimLines() { // zeigt beim Bauen, was eine gerade schießende Waffe zuerst trifft
  const a = drag?.moved && drag.over ? { ...drag.p, ...drag.over } : sel?.p || (run?.parts.includes(zuletzt) ? zuletzt : null), side = sel?.side || 0;
  if (phase !== 'bau' || plan || !a || TYPES[a.type].aim !== 'bahn') return;
  const foes = (side ? run.parts : foe.parts).map(p => ({ ...p, hp: 1 })), t = laneTarget(a.x, foes); if (!t) return;
  const p = atTeil(side, a, 40), q = atTeil(1 - side, t, 20);
  c.beginPath(); c.moveTo(...p); for (let i = 1; i <= 16; i++) c.lineTo(...arc(p, q, 26 * isl[0].s, i / 16));
  c.setLineDash([9, 9]); c.lineDashOffset = -T * 40; c.lineCap = 'round'; c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]);
  ell(c, q[0], q[1], 13, 13, null, 8); c.strokeStyle = '#ff4d6a'; c.lineWidth = 4; c.stroke();
}
function draw(dt) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sky, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const w of clouds) { if (!calm) w.x = (w.x + w.v * dt) % 1.3; c.globalAlpha = .55 + w.s * .3; cloud((w.x - .15) * W, w.y * H, w.s * Math.max(.6, Math.min(1.3, W / 800))); } c.globalAlpha = 1;
  dark += ((phase === 'kampf' && battle.stormIn < 3 ? .42 : 0) - dark) * Math.min(1, dt * 3);
  if (dark > .01) { c.fillStyle = `rgba(42,26,90,${dark})`; c.fillRect(0, 0, W, H); }
  c.save(); if (shake > .3 && !calm) c.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5); shake *= Math.exp(-dt * 7);
  if (run && (phase === 'karte' || phase === 'truhe')) drawKarte(); else { const v = zielt ? zielt.side : 0; drawIsland(1 - v, dt); if (zielt) { c.fillStyle = 'rgba(42,26,90,.45)'; c.fillRect(-20, -20, W + 40, H + 40); } drawIsland(v, dt); aimLines(); }
  if (battle && phase === 'kampf') for (const s of battle.shots) {
    const p = Math.min(1, s.t / s.fly), up = s.from.side, a = s.from.bahn === undefined ? atTeil(up, s.from, 48) : at(up, s.from.x, s.from.d, 55), b = upos(s.to), lob = !['kanone', 'chili', 'breitseite', 'schnee', 'atem', 'dreier', 'zauber', 'salve', 'laser', 'galeone', 'mecha'].includes(s.type);
    if (s.type === 'laser') { let e = b; for (const u of battle.units[s.to.side]) if (!bahnAbstand(u, s.to.x) && u.hp > 0 && u.d > s.to.d) e = upos(u); c.lineCap = 'round'; for (const [col, w] of [[INK, 13], ['#ff5a7a', 9], ['#fff', 4]]) { c.strokeStyle = col; c.lineWidth = w * isl[0].s; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...e); c.stroke(); } continue; }
    let [x, y] = arc(a, b, (lob ? 210 : 40) * isl[0].s, p);
    if (s.type === 'satellit') { if (p < .5) continue; x = b[0]; y = b[1]; }
    if (s.type === 'riese' || s.type === 'sterne' || s.type === 'sternwarte') { const q = Math.max(0, (p - .35) / .65); x = b[0]; y = -120 + (b[1] + 120) * q * q; if (p < .35) continue; }
    c.save(); c.translate(x, y); c.scale(isl[0].s, isl[0].s); Kunst.shot(c, s.type, { t: s.t, dir: up ? -1 : 1 }); c.restore();
  }
  if (drag?.moved) { const [gx, gy] = drag.over ? atTeil(0, { ...drag.over, type: drag.p.type }) : [drag.px, drag.py - 14]; c.save(); c.translate(gx, gy); c.scale(isl[0].s * 1.1, isl[0].s * 1.1); Kunst.part(c, drag.p.type, { t: T, kick: 9, hut: KLASSEN[run.klasse].hut }); c.restore(); }
  const wt = run && phase !== 'start' && phase !== 'karte' && phase !== 'truhe' && wetter(); if (wt) zeichneWetter(wt);
  drawFx(dt); c.restore();
  if (flash > .02) { if (!calm) { c.fillStyle = `rgba(255,255,255,${flash * .35})`; c.fillRect(0, 0, W, H); } flash *= Math.exp(-dt * 9); }
}
// ---------- Weltkarte ----------
const ART = { normal: 'Kampf', elite: 'Elite', schatz: 'Schatz', ereignis: 'Ereignis', boss: 'Boss' };
const TYPISCH = ['kanone', 'chili', 'huhn', 'schnee', 'torte', 'robo'];
function kartenOrt(r0, c0) { // Bildschirmpunkt einer Station; hochkant von unten nach oben, quer von links nach rechts
  const b = $('buehne').getBoundingClientRect(), hoch = b.height > b.width * .8;
  if (hoch) { const w = Math.min(b.width, 620); return [b.left + b.width / 2 + (c0 - 1) * w * .31, b.bottom - b.height * (.115 + (r0 + .45) * .166), Math.min(w / 4.3, b.height * .125) / 100]; }
  return [b.left + b.width * (.135 + (r0 + .5) * .165), b.top + b.height * (.54 + (c0 - 1) * .32), Math.min(b.width / 7.8, b.height * .27, 150) / 100];
}
function drawKarte() {
  const K = run.karte, jetzt = reihe(), frei = offen(), wi = weltBild(run.level), L = Kunst.LOOK[WELTEN[wi].look], start = kartenOrt(-1, 1), war = (r, k) => run.weg[r] === k;
  c.lineCap = 'round';
  const linie = (a, b, col, w, dash) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.setLineDash(dash || []); c.lineWidth = w; c.strokeStyle = col; c.stroke(); c.setLineDash([]); };
  const wege = [];
  K[0].forEach((k, i) => k && wege.push([start, kartenOrt(0, i), war(0, i), jetzt === 0]));
  K.forEach((R, r) => R.forEach((k, i) => k && k.next.forEach(n => wege.push([kartenOrt(r, i), kartenOrt(r + 1, n), war(r, i) && war(r + 1, n), run.pos && run.pos.r === r && run.pos.c === i]))));
  wege.sort((a, b) => (a[2] + a[3]) - (b[2] + b[3]));
  for (const [a, b, da, geht] of wege) { linie(a, b, da || geht || wi < 5 ? INK : '#b9a8f0', da || geht ? 9 : 6, da ? null : [1, 13]); if (da || geht) linie(a, b, da ? '#ffc928' : '#fff', 5, da ? null : [1, 13]); }
  K.forEach((R, r) => R.forEach((k, i) => {
    if (!k) return; const [x, y, s] = kartenOrt(r, i), geht = r === jetzt && frei.includes(i), da = war(r, i), an = geht && ziel === i, boss = k.art === 'boss';
    c.save(); c.translate(x, y + (geht && !calm ? Math.sin(T * 3 + i) * 3 : 0)); const q = s * (boss ? 1.25 : 1); c.scale(q, q); c.lineJoin = 'round';
    c.globalAlpha = geht || da || boss ? 1 : r < jetzt ? .4 : .72;
    if (geht) ell(c, 0, 0, 57 + (calm ? 0 : Math.sin(T * 4) * 2), 27, an ? '#ffc928' : '#fff', 4);
    c.beginPath(); c.moveTo(-46, 0); c.bezierCurveTo(-42, 22, -22, 22, -15, 30); c.quadraticCurveTo(-6, 35, 0, 37); c.quadraticCurveTo(9, 34, 17, 29); c.bezierCurveTo(24, 21, 42, 22, 46, 0); c.closePath(); c.fillStyle = L.l; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    ell(c, 0, 0, 46, 20, k.art === 'elite' ? '#ff8a94' : L.a, 4);
    c.translate(0, 3);
    if (boss) { const F = WELTEN[wi].boss; if (F.figur) { c.translate(0, F.figur === 'chili' ? -6 : -3); c.scale(.25, .25); Kunst.figur(c, F.figur, calm ? 0 : T); } else { c.scale(.85, .85); Kunst.part(c, 'kern', { t: calm ? 0 : T, dir: -1, enemy: 1, boss: 'schiff' }); } }
    else if (k.art === 'schatz') { c.scale(.72, .72); Kunst.truhe(c, { offen: da }); }
    else if (k.art === 'ereignis') { c.translate(0, -26); Kunst.frage(c, calm ? 0 : T); }
    else if (k.art === 'elite') { c.scale(.8, .8); Kunst.part(c, 'kern', { t: calm ? 0 : T, dir: -1, enemy: 1, boss: 'krone' }); }
    else { c.scale(.85, .85); Kunst.part(c, TYPISCH[wi], { t: calm ? 0 : T, dir: -1 }); }
    c.restore(); c.globalAlpha = 1;
    if (geht || boss) { c.font = '400 16px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; const ty = y + 36 * q; c.strokeText(ART[k.art], x, ty); c.fillStyle = k.art === 'elite' || boss ? '#ffb3bb' : ruhig(k.art) ? '#ffe36b' : '#fff'; c.fillText(ART[k.art], x, ty); }
  }));
  const [x, y, s] = run.pos ? kartenOrt(run.pos.r, run.pos.c) : start; c.save(); c.translate(x, y - (run.pos ? 34 * s : 0)); c.scale(s * .8, s * .8); Kunst.part(c, 'kern', { t: calm ? 0 : T, dir: 1, hut: hutVon(Profil.stil, run.klasse) }); c.restore();
}
function karte() {
  phase = 'karte'; battle = null; pick = sel = drag = zuletzt = null; fx = []; run.ort = null;
  const W0 = WELTEN[weltBild(run.level)]; setHimmel(W0.look);
  zeige('karte'); const f = offen(); ziel = f.length === 1 ? f[0] : null; save(); kopf(); kartenInfo();
}
function kartenInfo() {
  const k = ziel === null ? null : run.karte[reihe()][ziel], W0 = WELTEN[weltBild(run.level)]; let h = '<p><b>Wohin fliegst du?</b> Tippe auf eine leuchtende Insel. Die Wege führen alle zum Boss.</p>';
  if (k) {
    const w = wetterFuer(run.level, k.art, k.seed), f = ruhig(k.art) ? null : enemyFor(run.level, k.art, k.seed), g = reward(run.level, k.art) + kraft().gold;
    h = k.art === 'ereignis' ? '<p><b>Ereignis:</b> Was hier wohl wartet? Vielleicht ein Händler, eine Werkstatt oder ein kleines Abenteuer. Hier gibt es keinen Kampf.</p>' : k.art === 'schatz' ? '<p><b>Schatztruhe:</b> Darin liegt ein besonderer Gegenstand. Vorsicht, manche Truhen sind verflucht! Hier gibt es keinen Kampf, aber auch kein Gold und keine Karte.</p>'
      : `<p><b>${k.art === 'elite' ? 'Elite: ' : k.art === 'boss' ? 'Boss: ' : ''}${esc(f.name)}.</b> ${esc(f.tip)} <b>Belohnung:</b> ${g} Gold und ${k.art === 'normal' ? 'eine Karte' : 'zwei Karten'}${k.art === 'boss' ? ', dazu ein Herz' : ''}.${w ? ` <b>${WETTER[w].name}:</b> ${WETTER[w].text}` : ''}</p>`;
  }
  $('kinfo').innerHTML = h; $('los2').disabled = !k; $('los2').textContent = k?.art === 'schatz' ? 'Zur Truhe!' : k?.art === 'ereignis' ? 'Nachsehen!' : 'Hinfliegen!';
}
function betrete() {
  const r = reihe(), k = run.karte[r][ziel]; run.pos = { r, c: ziel }; run.weg[r] = ziel;
  if (ruhig(k.art)) { save(); return station(); }
  run.ort = { r, c: ziel }; bau();
}
const punkte = art => Math.round(punkteFuer(run.level, art) * (1 + .1 * (run.haerte || 0)));
function weiter(art) { // Station geschafft
  run.xp += xpFuer(run.level, art); run.punkte += punkte(art);
  run.level++; run.ort = null;
  if ((run.level - 1) % 5 === 0) { run.karte = weltkarte(zufall('karte')); run.pos = null; run.weg = []; run.neueWelt = true; }
}
const station = () => run.karte[run.pos.r][run.pos.c].art === 'ereignis' ? ereignisSheet() : truheSheet();
// ---------- Ereignisse ----------
// Der Startwert der Station bestimmt alles, also hilft Neuladen nicht.
const RAETSEL = [
  ['Was hat Zähne, kann aber nicht beißen?', 'Ein Kamm', 'Ein Hai', 'Ein Kissen'], ['Was wird nasser, je mehr es trocknet?', 'Ein Handtuch', 'Eine Wolke', 'Ein Föhn'],
  ['Was hat einen Hals, aber keinen Kopf?', 'Eine Flasche', 'Eine Giraffe', 'Ein Stuhl'], ['Welcher Baum hat keine Blätter?', 'Der Purzelbaum', 'Der Apfelbaum', 'Die Eiche'],
  ['Was gehört dir, aber andere benutzen es öfter?', 'Dein Name', 'Deine Zahnbürste', 'Deine Nase'], ['Was geht durch die Fensterscheibe, ohne sie zu zerbrechen?', 'Das Licht', 'Ein Ball', 'Ein Huhn'],
  ['Welches Tier hat seine Schuhe immer dabei?', 'Das Pferd, es hat Hufeisen', 'Der Fisch', 'Die Schlange'], ['Was läuft und hat doch keine Beine?', 'Die Nase', 'Der Hund', 'Der Tisch'],
];
const gibSchatz = r => { const s = mix(Object.keys(SCHATZ), r).find(k => !run.schatz.includes(k)); if (s) { run.schatz.push(s); return `<div class="liste">${zeile(s)}</div>`; } run.gold += 150; return '<p>150 Gold!</p>'; };
const gibGold = n => { run.gold += n; return `<p><b>+${n} Gold!</b></p>`; };
const gibTeil = t => { if (run.types.includes(t)) { run.star[t] = (run.star[t] || 0) + 1; } else run.types.push(t); run.gratis[t] = (run.gratis[t] || 0) + 1; return `<div class="liste"><div>${icon(t)}<p><b>${esc(TYPES[t].name)}</b><br>${run.star[t] ? `Alle +${run.star[t] * 25} % stärker, dazu eins gratis.` : 'Neu für deine Festung, das erste ist gratis.'}</p></div></div>`; };
const EREIGNIS = {
  pirat: { bild: 'k:schiff', titel: 'Der gestrandete Pirat', text: '„Ahoi! Mein Schiff hat ein Loch. Hilfst du mir beim Flicken?“', wahl: [
    ['Helfen (40 Gold)', 40, r => r() < .7 ? '<p>„Danke, Landratte! Das hier schenke ich dir.“</p>' + gibSchatz(r) : '<p>„Danke! Hier, meine geheime Reisekasse.“</p>' + gibGold(110 + run.level * 2)],
    ['Weiterfliegen', 0, () => '<p>Du winkst und findest ein paar Münzen, die auf dem Wasser glitzern.</p>' + gibGold(15)]] },
  ei: { bild: 'ei', titel: 'Das wackelnde Ei', text: 'Auf der Insel liegt ein riesiges Ei. Es wackelt!', wahl: [
    ['Ausbrüten', 0, r => r() < .65 ? '<p>Knack! Ein sehr stolzes Huhn schlüpft.</p>' + gibTeil('huhn') : '<p>Knack! Ein Drachenbaby! Es lässt dir etwas da und flattert davon.</p>' + gibSchatz(r)],
    ['Den Hühnern zurückbringen', 0, () => run.leben < maxLeben() ? (run.leben++, '<p>Die Hühnermama gackert vor Freude und schenkt dir <b>ein Herz</b>!</p>') : '<p>Die Hühnermama gackert vor Freude und scharrt Münzen aus dem Sand.</p>' + gibGold(70 + run.level * 2)]] },
  brunnen: { bild: 'brunnen', titel: 'Der Wunschbrunnen', text: 'Ein alter Brunnen gluckert. „Wirf 30 Gold hinein und wünsch dir was!“', wahl: [
    ['30 Gold hineinwerfen', 30, r => { const q = r(); return q < .45 ? '<p>Es rumpelt, und der Brunnen spuckt Gold!</p>' + gibGold(110 + run.level * 3) : q < .75 ? '<p>Etwas Glänzendes taucht auf.</p>' + gibSchatz(r) : '<p>Blubb. Ein Fisch schaut heraus, sagt „Danke!“ und taucht wieder ab.</p>'; }],
    ['Lieber nicht', 0, () => '<p>Du trinkst einen Schluck Wasser und fliegst weiter. Am Rand lagen noch Münzen.</p>' + gibGold(10)]] },
  zwerg: { bild: 'k:zauber', titel: 'Der Rätselzwerg', text: '', raetsel: 1 },
  drache: { bild: 'figur:drache', titel: 'Der schlafende Drache', text: 'Ein Drache schnarcht auf einem Berg aus Gold.', wahl: [
    ['Hinschleichen und Gold nehmen', 0, r => r() < .65 ? '<p>Er schmatzt nur im Schlaf. Geschafft!</p>' + gibGold(130 + run.level * 4) : (run.fluch.includes('riss') || run.fluch.push('riss'), '<p>Er wacht auf und niest! Dein Kristall bekommt einen Sprung.</p><div class="liste">' + zeile('riss') + '</div>')],
    ['Leise zudecken', 0, () => '<p>Der Drache lächelt im Schlaf und schiebt dir ein paar Münzen hin.</p>' + gibGold(45 + run.level)]] },
  haendler: { bild: 'esel', titel: 'Händler Goldohr' }, werkstatt: { bild: 'k:helm', titel: 'Die fliegende Werkstatt' },
};
function ereignisSheet() {
  phase = 'truhe'; zeige('karte'); kopf();
  const k = run.karte[run.pos.r][run.pos.c], r = rng(k.seed ^ 0x2f6e2b1), id = ['haendler', 'haendler', 'werkstatt', 'werkstatt', 'pirat', 'ei', 'brunnen', 'zwerg', 'drache'][Math.floor(r() * 9)], E = EREIGNIS[id];
  const kopfbild = `<h2>${E.titel}</h2><canvas class="gross-bild" data-t="${E.bild}" width="352" height="320"></canvas>`;
  const ende = html => { delete run.gekauft; weiter('ereignis'); save(); kopf(); S.schatz(); blatt(`<h2>${E.titel}</h2>${html}<button class="gross" id="ok">Weiter</button>`); $('ok').onclick = fertig; };
  if (id === 'haendler') {
    const da = run.gekauft ??= [], karte = mix(run.deck.filter(t => !TYPES[t].gross), r)[0], schatz = mix(Object.keys(SCHATZ), r).find(s => !run.schatz.includes(s) || da.includes('schatz')), waren = [];
    waren.push(['karte', karte, TYPES[karte].name, run.types.includes(karte) ? 'Alle dieser Art 25 % stärker, dazu eins gratis.' : 'Neu für deine Festung, das erste ist gratis.', 45 + run.level * 2, () => gibTeil(karte)]);
    if (schatz) waren.push(['schatz', schatz, SCHATZ[schatz].name, SCHATZ[schatz].text, 110 + run.level * 4, () => run.schatz.push(schatz)]);
    if (!option('ewig') && (run.leben < maxLeben() || da.includes('herz'))) waren.push(['herz', 'herzchen', 'Ein Herz', 'Du bekommst ein Leben zurück.', 80 + run.level * 3, () => run.leben++]);
    if (run.fluch.length || da.includes('seife')) waren.push(['seife', 'schaum', 'Fluch-Seife', 'Wäscht alle deine Flüche ab.', 50 + run.level, () => { run.fluch = []; }]);
    const d = blatt(`${kopfbild}<p>„I-aah! Feinste Ware, direkt vom Himmel gefallen!“</p><div class="liste wahl">${waren.map(([w, b, n, t, p]) => `<button data-w="${w}" ${da.includes(w) || p > run.gold ? 'disabled' : ''}>${icon(b)}<p><b>${esc(n)}</b> <em class="neu">${da.includes(w) ? 'Gekauft' : p + ' Gold'}</em><br>${esc(t)}</p></button>`).join('')}</div><button class="gross" id="ok">Weiterfliegen</button>`);
    d.querySelectorAll('.wahl button').forEach(b => b.onclick = () => { const w = waren.find(q => q[0] === b.dataset.w); run.gold -= w[4]; da.push(w[0]); w[5](); S.schatz(); save(); ereignisSheet(); });
    $('ok').onclick = () => { delete run.gekauft; weiter('ereignis'); fertig(); }; return;
  }
  let wahl = E.wahl, text = E.text;
  if (id === 'werkstatt') {
    const gut = mix(run.parts.filter(p => p.type !== 'kern' && (p.st || 1) < STUFEN), r).slice(0, 3); text = 'Es klopft, zischt und hämmert. „Was dürfen wir für dich tun?“';
    wahl = [];
    if (gut.length) wahl.push([`${gut.length === 1 ? 'Ein Gebäude' : gut.length + ' Gebäude'} gratis verbessern`, 0, () => { gut.forEach(p => { p.st = (p.st || 1) + 1; }); return `<p>Frisch verbessert:</p><div class="liste">${gut.map(p => `<div>${icon(p.type)}<p><b>${esc(TYPES[p.type].name)}</b><br>jetzt Stufe ${p.st}</p></div>`).join('')}</div>`; }]);
    if (run.fluch.length) wahl.push(['Flüche abschrauben lassen', 0, () => { run.fluch = []; return '<p>Quietsch, ratsch, weg! Du bist alle Flüche los.</p>'; }]);
    wahl.push(['Alten Schrott verkaufen', 0, () => '<p>„Genau so ein Zahnrad haben wir gesucht!“</p>' + gibGold(50 + run.level * 4)]);
  }
  if (E.raetsel) { const [frage, richtig, ...falsch] = RAETSEL[Math.floor(r() * RAETSEL.length)]; text = `„Löse mein Rätsel, dann gibt es Gold! ${frage}“`; wahl = mix([richtig, ...falsch], r).map(a => [a, 0, () => a === richtig ? '<p>„Richtig! Du bist ja ein schlaues Köpfchen.“</p>' + gibGold(90 + run.level * 4) : `<p>„Hihi, nein! Es ist: ${esc(richtig)}.“ Zum Trost gibt es trotzdem etwas.</p>` + gibGold(20)]); }
  const d = blatt(`${kopfbild}<p>${esc(text)}</p><div class="wege">${wahl.map((w, i) => `<button data-i="${i}" ${w[1] > run.gold ? 'disabled' : ''}>${esc(w[0])}</button>`).join('')}</div>`);
  d.querySelectorAll('.wege button').forEach(b => b.onclick = () => { const w = wahl[b.dataset.i]; run.gold -= w[1]; ende(w[2](r)); });
}
function truheSheet() {
  phase = 'truhe'; zeige('karte');
  blatt(`<h2>Eine Schatztruhe!</h2><canvas class="gross-bild" data-t="truhe" width="352" height="320"></canvas><p>Öffnen ist spannend, aber manche Truhen sind verflucht. Du kannst auch nur die Münzen daneben einsammeln.</p><div class="reihe"><button class="gross" id="auf">Öffnen!</button><button id="zu">${40 + run.level * 2} Gold nehmen</button></div>`);
  $('zu').onclick = () => { run.gold += 40 + run.level * 2; weiter('schatz'); fertig(); };
  $('auf').onclick = () => {
    const w = zufall('truhe'), frei = mix(Object.keys(SCHATZ), w).filter(k => !run.schatz.includes(k)), boese = mix(Object.keys(FLUCH), w).filter(k => !run.fluch.includes(k)), s = frei[0], f = w() < (run.haerte > 4 ? .7 : .35) ? boese[0] : null;
    if (s) run.schatz.push(s); else run.gold += 150; if (f) run.fluch.push(f);
    weiter('schatz'); save(); S.schatz(); if (f) setTimeout(S.nein, 450);
    blatt(`<h2>${f ? 'Oh nein, verflucht!' : 'Was für ein Fund!'}</h2><div class="liste">${s ? zeile(s) : '<p>150 Gold!</p>'}${f ? zeile(f) : ''}</div>${f ? '<p>Der Fluch verschwindet, sobald du den nächsten Boss besiegst.</p>' : ''}<button class="gross" id="ok">Weiter</button>`); $('ok').onclick = fertig;
  };
}
const zeile = id => { const d = SCHATZ[id] || FLUCH[id]; return `<div class="${FLUCH[id] ? 'fluch' : ''}">${icon(id)}<p><b>${esc(d.name)}</b><br>${esc(d.text)}</p></div>`; };
const fertig = () => { $('decke').hidden = true; karte(); if (run.neueWelt) neueWelt(); };
function neueWelt() {
  const wi = weltBild(run.level);
  blatt(`<h2>Neue Welt: ${esc(WELTEN[wi].name)}!</h2><p>${run.endlos ? `Endlos-Modus, Runde ${Math.floor((run.level - 1) / LEVELS) + 1}. Ab hier werden die Gegner mit jedem Level stärker. Am Ende der Welt wartet wieder <b>${esc(WELTEN[wi].boss.name)}</b>. Wie weit kommst du?` : `Welt ${wi + 1} von 6. Hier warten neue Gegner und am Ende <b>${esc(WELTEN[wi].boss.name)}</b>. Dein Kristallkern ist gewachsen und hält mehr aus.`}</p><button class="gross" id="ok">Weiter!</button>`);
  $('ok').onclick = () => { delete run.neueWelt; save(); $('decke').hidden = true; };
}
let last = 0, acc = 0, endT = 0;
function tick(dt, ohneBild) {
  T += dt; place(calm ? 1 : 1 - Math.exp(-dt * 6));
  if (phase === 'kampf' && !zielt && $('decke').hidden) { // das Menü hält den Kampf an
    acc += dt * speed; while (acc > 1 / 60) { acc -= 1 / 60; battle.step(1 / 60); } consume();
    $('hp0').style.transform = `scaleX(${battle.core(0).hp / battle.core(0).max})`; $('hp1').style.transform = `scaleX(${battle.core(1).hp / battle.core(1).max})`;
    const u = Math.floor(battle.t); if ($('uhr').textContent !== '' + u) $('uhr').textContent = u;
    if (battle.over) { phase = 'ende'; zielt = null; endT = T + 1.3; battle.shots = []; $('off').disabled = $('def').disabled = true; const k = battle.core(battle.over === 'sieg' ? 1 : 0), [x, y] = upos(k); puff(x, y, isl[0].s * 1.6, ['#ffc928', '#fff', '#ff5fb0', '#38c8f5'], 34, 240); }
  } else if (phase === 'ende' && endT && T > endT) { endT = 0; ergebnis(); }
  if (!ohneBild) draw(dt);
}
function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); requestAnimationFrame(loop); }

// ---------- Oberfläche ----------
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const icon = t => `<canvas data-t="${t}" width="176" height="160"></canvas>`;
function icons(root) { root.querySelectorAll('canvas[data-t]').forEach(k => { const q = k.getContext('2d'); if (k.classList.contains('gross-bild')) q.translate(176, 270); else q.translate(88, 128); q.scale(1.3, 1.3); if (k.classList.contains('gross-bild')) q.scale(1.9, 1.9); Kunst.icon(q, k.dataset.t); }); }
const HERZ = v => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" fill="${v ? '#ff4d6a' : '#d9cfe0'}" stroke="#2a1a4a" stroke-width="2.600" stroke-linejoin="round"/></svg>`;
function kopf() {
  const lv = run.level - (run.wahl ? 1 : 0); $('stufe').textContent = run.schau ? 'Turnier' : run.duell ? 'Duell' : run.frei ? 'Freies Bauen' : run.zwei ? `${run.zwei.n[run.zwei.dran]} baut` : run.endlos ? `Endlos, Level ${lv}` : run.tag ? `Tagesreise, Level ${run.level - (run.wahl ? 1 : 0)}` : `Level ${run.level - (run.wahl ? 1 : 0)} von ${LEVELS}`; $('leben').hidden = ohneReise(); $('raus').hidden = !run.duell && !run.frei; $('raus').textContent = run.frei ? 'Gegner' : 'Fertig'; $('start').textContent = run.zwei ? 'Fertig!' : 'Kampf!'; $('gegner').textContent = phase === 'karte' || phase === 'truhe' ? WELTEN[weltBild(run.level)].name : foe.name; $('gold').textContent = run.frei ? '∞' : run.gold; $('gold').parentNode.hidden = !!run.schau;
  if (option('ewig')) { $('leben').innerHTML = HERZ(1) + '<b class="zahl">∞</b>'; $('leben').setAttribute('aria-label', 'Unsterblich'); }
  else $('leben').innerHTML = Array.from({ length: maxLeben() }, (_, i) => HERZ(i < run.leben)).join(''), $('leben').setAttribute('aria-label', `${run.leben} von ${maxLeben()} Leben`);
  $('ton').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#2a1a4a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#ffc928"/>${ton ? '<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 9.500l5 5M22 9.500l-5 5"/>'}</svg>`;
}
function zeige(teil) { // welcher Teil der Fußleiste sichtbar ist
  $('app').hidden = false; $('logo').hidden = true; $('decke').hidden = true;
  $('karte').hidden = teil !== 'karte'; $('bau').hidden = teil !== 'bau'; $('kampf').hidden = $('balken').hidden = teil !== 'kampf';
}
const preis = t => run.gratis[t] > 0 ? 0 : TYPES[t].cost;
const steht = t => !!TYPES[t].gross && run.parts.some(p => p.type === t); // Wahrzeichen gibt es nur einmal
function laden() {
  const box = $('laden'), left = box.scrollLeft;
  box.innerHTML = PARTS.filter(t => run.types.includes(t)).map(t => {
    const g = run.gratis[t] || 0, st = run.star[t] || 0, da = steht(t);
    return `<button data-t="${t}" class="${pick === t ? 'an' : ''} ${da || preis(t) > run.gold ? 'teuer' : ''} ${TYPES[t].gross ? 'wahr' : ''}" aria-pressed="${pick === t}" aria-label="${esc(TYPES[t].name)}, ${preis(t)} Gold">${icon(t)}${st ? `<span class="plus">+${st * 25} %</span>` : ''}<b>${da ? 'Gebaut' : g ? 'Gratis' : TYPES[t].cost}</b></button>`;
  }).join(''); icons(box); box.scrollLeft = left;
  const p = sel && !sel.side && sel.p.type !== 'kern' ? sel.p : null; box.hidden = !!p || plan; $('werk').hidden = !p && !plan;
  $('plan').setAttribute('aria-pressed', plan); $('plan').textContent = plan ? 'Zurück zum Bauen' : 'Stufen zeigen';
  if (plan && p) {
    const st = p.st || 1, k = st < STUFEN ? ausbau(p) : 0, fehlt = k - run.gold;
    $('werk').innerHTML = `${k ? `<button id="ja" class="gross" ${fehlt > 0 ? 'disabled' : ''}>Ja, verbessern<small>${fehlt > 0 ? `${k} Gold, dir fehlen ${fehlt}` : `für ${k} Gold`}</small></button>` : '<button class="gross" disabled>Höchste Stufe</button>'}<button id="nein">${k ? 'Nein' : 'Zurück'}</button>`;
    if (k) $('ja').onclick = () => { verbessere(p); sel = null; const h = `${TYPES[p.type].name} ist jetzt Stufe ${p.st}.`; hint = h; ui(); };
    $('nein').onclick = () => { sel = null; ui(); };
  } else if (plan) {
    const n = [1, 2, 3].map(s => run.parts.filter(q => q.type !== 'kern' && (q.st || 1) === s).length);
    $('werk').innerHTML = n.map((k, i) => `<div class="chip s${i + 1}"><b>${k}</b>Stufe ${i + 1}</div>`).join('');
  } else if (p) {
    const st = p.st || 1, k = st < STUFEN ? ausbau(p) : 0;
    $('werk').innerHTML = `<button id="besser" class="gross" ${k ? '' : 'disabled'}>${k ? `Verbessern<small>Stufe ${st + 1}: +40 % für ${k} Gold</small>` : 'Höchste Stufe'}</button><button id="verkauf">Abbauen<small>+${wert(p)} Gold</small></button><button id="fertig">Fertig</button>`;
    $('besser').onclick = () => verbessere(p);
    $('fertig').onclick = () => { sel = null; ui(); };
    $('verkauf').onclick = () => { run.parts.splice(run.parts.indexOf(p), 1); run.gold += wert(p); if (p.gratis) run.gratis[p.type] = (run.gratis[p.type] || 0) + 1; sel = null; S.weg(); save(); ui(); };
  }
}
function verbessere(p) {
  const st = p.st || 1; if (st >= STUFEN) return nope(`${TYPES[p.type].name} hat schon die höchste Stufe.`);
  const k = ausbau(p); if (k > run.gold) return nope(`Dafür fehlen dir ${k - run.gold} Gold.`);
  run.gold -= k; p.st = st + 1; p.pop = T; S.schatz(); const [x, y] = atTeil(0, p, 20); puff(x, y, isl[0].s, ['#ffc928', '#fff'], 14, 120);
  hint = `${TYPES[p.type].name} ist jetzt Stufe ${p.st}.`; save(); ui();
}
function zahlen(p) { // Leben und Schaden, dieselbe Rechnung wie im Kampf
  const u = new Battle([{ type: 'kern', x: 0, d: 0 }, { ...p, x: 6, d: 6 }], foe, { star: run.star, level: run.level, mod: kraft() }).units[0][1], m = kraft(), D = TYPES[p.type].dmg;
  return [u.max, D ? Math.round(D * u.mul * m.schaden * (p.type === 'kanone' ? m.kanone : 1)) : 0];
}
function werte(p) { if (p.type === 'kern') return ''; const [l, s] = zahlen(p); return ` (Leben ${l}${s ? `, Schaden ${s}` : ''})`; }
function vergleich(p) { const [l, s] = zahlen(p), [l2, s2] = zahlen({ ...p, st: (p.st || 1) + 1 }); return `Leben ${l} wird ${l2}${s ? `, Schaden ${s} wird ${s2}` : ''}.`; }
function info() {
  let h;
  if (hint) h = `<p><b>${esc(hint)}</b></p>`;
  else if (plan && sel) {
    const p = sel.p, st = p.st || 1, n = `<b>${esc(TYPES[p.type].name)}`;
    h = st < STUFEN ? `<p>${n} auf Stufe ${st + 1} verbessern?</b> ${vergleich(p)}${run.star[p.type] ? ` <span class="karte-plus">+${run.star[p.type] * 25} % durch Karten</span>` : ''}</p>` : `<p>${n}</b> hat schon die höchste Stufe${werte(p)}.</p>`;
  } else if (plan) h = '<p><b>Stufen-Ansicht:</b> Neben der Stufe steht der Preis zum Verbessern, bei Grün reicht dein Gold. Ein roter Stern heißt: durch Karten verstärkt.</p>';
  else if (sel) {
    const T0 = TYPES[sel.p.type], own = !sel.side;
    h = `<p><b>${esc(T0.name)}</b>${sel.p.type === 'kern' ? '' : ` Stufe ${sel.p.st || 1}`}${own ? '' : ' (Gegner)'}${own && run.star[sel.p.type] ? `, <span class="karte-plus">+${run.star[sel.p.type] * 25} % durch Karten</span>` : ''}${own ? werte(sel.p) : ''}: ${esc(T0.text)}${kombiText(sel)}${form(sel.side)?.huegel.includes(feldNr(sel.p.x, sel.p.d)) && T0.dmg && !T0.gross ? ' <b>Auf dem Hügel:</b> 20 % mehr Schaden.' : ''}${T0.gross && T0.dmg ? ' Höchstens zwei Helfer gleicher Art wirken auf es.' : ''}</p>`;
  } else if (pick) h = `<p><b>${esc(TYPES[pick].name)}:</b> ${esc(TYPES[pick].text)} ${TYPES[pick].gross ? 'Es braucht vier freie Felder im Quadrat.' : 'Tippe auf ein Feld.'}</p>`;
  else if (run.level === 1 && run.parts.length < 2) h = '<p><b>Los geht’s!</b> Tippe unten auf ein Bauteil und dann auf ein Feld deiner Insel.</p>';
  else h = `<p><b>${foe.art === 'elite' ? 'Elite: ' : ''}${esc(foe.name)}.</b> ${esc(foe.tip)}${wetter() ? ` <b>${WETTER[wetter()].name}:</b> ${WETTER[wetter()].text}` : ''}</p>`;
  $('info').classList.toggle('plan', plan); $('info').innerHTML = h; hint = null;
}
const kombiText = s => s.side && foe.art !== 'duell' ? '' : kombisIn(s.side ? foe.parts : run.parts).filter(k => k[1] === s.p).map(([id]) => run.frei && !Profil.kennt(id) ? ' <b>Geheime Kombination!</b> Baue sie auf einer Reise nach, dann kommt sie in dein Sammelbuch.' : ` <b>${KOMBI[id].name}:</b> ${KOMBI[id].text}`).join('');
function entdecken() {
  if (run.frei) return; // Entdeckungen zählen nur auf Reisen und im Duell
  // neue Kombinationen feiern und ins Sammelbuch schreiben
  for (const [id, a] of kombisIn(run.parts)) if (!Profil.kennt(id)) {
    Profil.entdecke(id); hint = `Geheime Kombination entdeckt: ${KOMBI[id].name}! ${KOMBI[id].text}`; S.schatz();
    const [x, y] = at(0, a.x, a.d, 70); wort(x, y, isl[0].s * 1.6, KOMBI[id].name.toUpperCase() + '!', '#ffc928'); puff(x, y, isl[0].s, ['#ffc928', '#fff', '#ff5fb0'], 20, 180);
  }
}
function ui() { if (run.frei) run.gold = 1e6; if (!drag) entdecken(); kopf(); laden(); info(); }
function bau() {
  if (run.duell) return duellBau(); if (run.frei) return freiBau(); if (run.zwei) return zweiBau();
  const k = run.karte[run.ort.r][run.ort.c];
  phase = 'bau'; battle = null; foe = enemyFor(run.level, k.art, k.seed); pick = sel = drag = zuletzt = null; fx = []; plan = false;
  if (run.neuStark?.length) { hint = [...new Set(run.neuStark)].map(t => `${TYPES[t].name}: jetzt alle +${run.star[t] * 25} % stärker.`).join(' '); delete run.neuStark; }
  setHimmel(foe.look); zeige('bau'); save(); ui();
}
const nope = t => { hint = t; S.nein(); info(); };
$('laden').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t;
  if (pick === t) pick = null; else if (steht(t)) { pick = null; sel = { p: run.parts.find(p => p.type === t), side: 0 }; return ui(); } else if (preis(t) > run.gold) { pick = sel = null; laden(); return nope(`Dafür fehlen dir ${preis(t) - run.gold} Gold.`); } else pick = t;
  sel = null; ui();
});
$('plan').addEventListener('click', () => { plan = !plan; pick = sel = null; ui(); });
const tonWechsel = () => { ton = !ton; store('-ton', ton); kopf(); };
$('ton').addEventListener('click', tonWechsel);
$('menu').addEventListener('click', menueSheet);
function menueSheet() {
  if (phase === 'ende') return; // der Kampf ist gerade entschieden
  const kampf = phase === 'kampf';
  blatt(`<h2>Pause</h2><p>${run.schau ? 'Turnier' : run.duell ? 'Deine Duell-Festung' : run.frei ? 'Freies Bauen' : run.zwei ? `${esc(run.zwei.n[0])} gegen ${esc(run.zwei.n[1])}` : `${run.endlos ? 'Endlos-Modus, ' : run.tag ? 'Reise des Tages, ' : ''}Level ${run.level}, ${run.punkte.toLocaleString('de-DE')} Punkte`}</p><div class="wege"><button class="gross" id="ok">Weiterspielen</button><button id="mton">${ton ? 'Ton ausschalten' : 'Ton einschalten'}</button>${run.schau ? '<button id="schluss">Zurück zum Turnier</button>' : kampf ? '' : '<button id="heim">Speichern und zum Startbild</button>'}${ohneReise() ? '' : '<button id="abbruch">Reise abbrechen</button>'}</div>`);
  $('ok').onclick = () => { $('decke').hidden = true; }; $('mton').onclick = () => { tonWechsel(); menueSheet(); };
  if (run.schau) $('schluss').onclick = schauEnde; else if (!kampf) $('heim').onclick = titel;
  if (!ohneReise()) $('abbruch').onclick = abbruchSheet;
}
function abbruchSheet(zurueck) {
  blatt(`<h2>Reise abbrechen?</h2><p>Du kannst sie danach nicht mehr fortsetzen. ${run.tag ? 'Heute kannst du die Reise des Tages nicht noch einmal spielen. Dein Ergebnis zählt trotzdem.' : run.punkte > 0 ? 'Deine Punkte kommen in die Bestenliste und die Erfahrung behältst du.' : 'Du hast noch keine Punkte gesammelt.'}</p><div class="reihe"><button class="gross" id="ok">Weiterspielen</button><button id="ja">Ja, abbrechen</button></div>`);
  $('ok').onclick = () => { $('decke').hidden = true; if (typeof zurueck === 'function') zurueck(); };
  $('ja').onclick = () => { // zählt wie eine verlorene Reise
    if (!run.tag && !run.punkte) { store(ort(run), null); run = null; return titel(); }
    phase = 'ende'; endT = 0; battle = zielt = null; $('zielhilfe').hidden = true; abschluss(false, '<p>Du hast die Reise beendet.</p>');
  };
}
$('los2').addEventListener('click', () => { if (ziel !== null) { S.setzen(); betrete(); } });
const fzeile = (F, extra = '') => `<div>${icon(F.id)}<p><b>${esc(FAEHIG[F.id].name)}, Stufe ${F.st}</b>${extra}<br>${esc(FAEHIG[F.id].text)}</p></div>`;
$('beutel').addEventListener('click', () => {
  const K = KLASSEN[run.klasse], s = [...run.schatz, ...run.fluch];
  blatt(`<h2>Deine Ausrüstung</h2><div class="liste">${fzeile(run.faeh.off)}${fzeile(run.faeh.def)}<div>${icon('k:' + K.hut)}<p><b>${K.name}</b><br>${esc(K.bonus)}</p></div>${s.map(zeile).join('')}</div>${s.length ? '' : '<p>Schätze findest du in Truhen auf der Karte.</p>'}<div class="reihe"><button class="gross" id="ok">Zurück</button><button id="heim">Zum Startbild</button></div>`); $('ok').onclick = () => { $('decke').hidden = true; }; $('heim').onclick = titel;
});
addEventListener('keydown', e => { // Zielen mit Pfeiltasten, Eingabe und Escape
  if (!zielt) return; const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Escape') { zielt = null; knoepfe(); } else if (e.key === 'Enter' && document.activeElement?.id !== zielt.q) ausloesen();
  else if (v) { document.activeElement?.blur(); const G = battle.grenzen[zielt.side], x = Math.max(G.x0, Math.min(G.x1, zielt.x + v[0])), d = zielt.d + (zielt.side ? -v[1] : v[1]); Object.assign(zielt, zielt.bahn ? { x } : feldMitte({ x, d }, G)); } else return;
  e.preventDefault();
});
addEventListener('keydown', e => { // Weltkarte mit Pfeiltasten
  if (phase !== 'karte' || !$('decke').hidden || !/^Arrow/.test(e.key)) return; const f = offen(), i = f.indexOf(ziel), d = /Left|Up/.test(e.key) ? -1 : 1;
  ziel = f[(i + d + f.length + (i < 0 && d < 0 ? 1 : 0)) % f.length]; kartenInfo(); e.preventDefault();
});
$('start').addEventListener('click', () => {
  if (!run.parts.some(p => TYPES[p.type].dmg)) return nope('Du brauchst mindestens eine Waffe!');
  if (run.zwei) return zweiFertig();
  delete run.wuchsNeu; pick = sel = null; battle = new Battle(run.parts, foe, { star: run.star, level: run.level, mod: kraft(), faeh: run.faeh, form: run.form, wuchs: run.wuchs, wetter: wetter(), haerte: run.haerte, rnd: run.tag ? zufall('kampf' + run.leben) : null }); fx = []; acc = 0; phase = 'kampf'; plan = false;
  kampfAnfang();
});
function kampfAnfang(a = 'Du', b = 'Gegner', zusehen) { // zusehen: niemand löst Fähigkeiten aus
  zeige('kampf'); zielt = null; knoepfe(); $('uhr').textContent = '0'; $('name0').textContent = a; $('name1').textContent = b; $('off').hidden = $('def').hidden = !!zusehen;
}
function knoepfe() { // Fähigkeiten im Kampf; beim Zielen wird der Knopf zu „Abbrechen“
  for (const q of ['off', 'def']) {
    const F = battle.faeh[q], b = $(q), an = zielt?.q === q; b.disabled = F.n <= 0 || (zielt && !an); b.classList.toggle('zielt', an);
    b.innerHTML = `${icon(F.id)}<span>${an ? 'Abbrechen' : esc(FAEHIG[F.id].name)}</span>${F.n > 0 && !an ? `<em aria-label="noch ${F.n} mal">${F.n}×</em>` : ''}`; icons(b);
  }
  $('zielhilfe').hidden = !zielt; if (zielt) $('zielhilfe').textContent = FAEHIG[battle.faeh[zielt.q].id].ziel + ' Tippe auf die Insel.';
}
for (const q of ['off', 'def']) $(q).addEventListener('click', () => {
  if (phase !== 'kampf' || battle.faeh[q].n <= 0) return;
  if (zielt) zielt = null;
  else { const f = FAEHIG[battle.faeh[q].id]; if (f.ziel) { zielt = { q, bahn: f.bahn, side: q === 'off' ? 1 : 0, x: 3, d: 3 }; S.setzen(); } else battle.power(q); }
  knoepfe();
});
function zielAuf(px, py) { // Finger oder Maus -> Zielfeld; knapp neben der Insel zählt der nächste Rand
  const [a, b] = tileRoh(zielt.side, px, py), G = battle.grenzen[zielt.side]; if (a < G.x0 - 2 || b < -2 || a > G.x1 + 2 || b > G.d1 + 2) return false;
  Object.assign(zielt, zielt.bahn ? { x: Math.max(0, Math.min(N - 1, a)) } : feldMitte({ x: a, d: b }, G)); return true;
}
function ausloesen() {
  const { q, x, d } = zielt;
  if (battle.faeh[q].id === 'aufbau' && !battle.units[0].some(u => u.hp <= 0 && imFeld(u, zielt))) { S.nein(); delete zielt.id; $('zielhilfe').textContent = 'Hier ist nichts zerstört. Wähle ein anderes Feld.'; return; }
  zielt = null; battle.power(q, { x, d }); knoepfe();
}
$('tempo').addEventListener('click', () => { speed = speed === 1 ? 2 : 1; $('tempo').textContent = speed + '×'; });

// Bauen: antippen und setzen, oder ein Bauteil mit dem Finger verschieben
function setze(typ, t) {
  const p = { type: typ, x: t.x, d: t.d, st: 1, pop: T };
  if (run.gratis[typ] > 0) { run.gratis[typ]--; p.gratis = 1; } else run.gold -= TYPES[typ].cost;
  run.parts.push(p); zuletzt = p; S.setzen(); const [x, y] = atTeil(0, p, 5); puff(x, y, isl[0].s, ['#fff', '#fff8e6'], 6, 60);
  if (preis(typ) > run.gold || steht(typ)) pick = null;
  sel = null; save(); ui();
}
const belegt = t => t && run.parts.find(p => deckt(p, t));
// Wohin ein Bauteil passt, wenn man auf Feld t tippt: Wahrzeichen dürfen das Feld mit jeder ihrer vier Ecken bedecken
function platz(typ, t, ohne) {
  if (!t) return null;
  for (const [a, b] of TYPES[typ].gross ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) {
    const p = { x: t.x - a, d: t.d - b };
    if (felder({ ...p, type: typ }).every(([x, d]) => feldDa(0, x, d) && !run.parts.some(q => q !== ohne && deckt(q, { x, d })))) return p;
  }
  return null;
}
const ENG = 'Hier ist es zu eng. Es braucht vier freie Felder im Quadrat.';
cv.addEventListener('pointerdown', e => {
  const px = e.clientX, py = e.clientY;
  if (phase === 'karte') {
    let best = null, q = 1e9; for (const i of offen()) { const [x, y, s] = kartenOrt(reihe(), i), a = Math.hypot(px - x, (py - y + 20 * s)); if (a < q) { q = a; best = i; } }
    if (q < Math.max(60, 75 * kartenOrt(0, 1)[2])) { ziel = best; S.setzen(); kartenInfo(); } return;
  }
  if (zielt) { if (zielt.id === undefined && zielAuf(px, py)) { zielt.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } } return; }
  if (phase !== 'bau' || drag) return;
  const t = tileAt(0, px, py), start = o => { if (plan) return; drag = { id: e.pointerId, sx: px, sy: py, px, py, over: null, moved: false, ...o }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } };
  if (plan) { const q = belegt(t) || hitPart(0, run.parts, px, py); sel = q && q.type !== 'kern' ? { p: q, side: 0 } : null; if (sel) S.setzen(); ui(); return; }
  if (pick && t && !belegt(t)) { sel = null; const o = platz(pick, t); return o ? start({ p: { type: pick }, neu: true, moved: true, over: o }) : nope(ENG); }
  const own = pick ? belegt(t) : hitPart(0, run.parts, px, py);
  if (sel && !sel.side && t && !own) { const o = platz(sel.p.type, t, sel.p); if (!o) return nope(ENG); Object.assign(sel.p, o, { pop: T }); S.setzen(); save(); return ui(); }
  if (own) { pick = null; sel = { p: own, side: 0 }; start({ p: own }); return ui(); }
  const f = hitPart(1, foe.parts, px, py); pick = null; sel = f ? { p: f, side: 1 } : null; ui();
});
cv.addEventListener('pointermove', e => {
  if (zielt && (zielt.id === undefined || zielt.id === e.pointerId)) { zielAuf(e.clientX, e.clientY); return; }
  if (!drag || e.pointerId !== drag.id) return;
  drag.px = e.clientX; drag.py = e.clientY; if (Math.hypot(drag.px - drag.sx, drag.py - drag.sy) > 9) drag.moved = true;
  const t = tileAt(0, drag.px, drag.py); drag.over = TYPES[drag.p.type].gross ? platz(drag.p.type, t, drag.neu ? null : drag.p) : t;
});
const drop = e => {
  if (zielt && zielt.id === e.pointerId) { if (e.type === 'pointercancel' || !zielAuf(e.clientX, e.clientY)) delete zielt.id; else ausloesen(); return; } // Finger weggezogen: weiter zielen
  if (!drag || e.pointerId !== drag.id) return; const { p, over, moved, neu } = drag; drag = null;
  if (neu) { if (over && platz(p.type, over) && e.type !== 'pointercancel') setze(p.type, over); return; }
  if (!moved || !over || e.type === 'pointercancel') return;
  const q = TYPES[p.type].gross ? null : run.parts.find(r => r !== p && deckt(r, over)); if (q && TYPES[q.type].gross) return nope(`${TYPES[q.type].name} braucht seinen Platz.`); if (q) { q.x = p.x; q.d = p.d; q.pop = T; }
  p.x = over.x; p.d = over.d; p.pop = T; S.setzen(); save(); ui();
};
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

// ---------- Zwischen den Kämpfen ----------
function blatt(html, unten) { const d = $('decke'), still = !d.hidden && d.innerHTML; d.className = (unten ? 'start' : '') + (still ? ' still' : ''); $('logo').hidden = !unten; d.hidden = false; d.innerHTML = `<div class="blatt">${html}</div>`; icons(d); d.scrollTop = 0; return d; }
function ziehe() { // drei Karten; mindestens eine hilft in der aktuellen Welt
  const wi = weltBild(run.level), pool = run.deck.filter(t => !TYPES[t].gross || run.level > GROSS_LEVEL), w = zufall('karten' + run.wahl.rest), gut = mix(WELTEN[wi].gut.filter(t => pool.includes(t)), w)[0] || mix(pool, w)[0], n = kraft().karten;
  const neu = mix(pool.filter(t => t !== gut && !run.types.includes(t)), w), alt = mix(pool.filter(t => t !== gut && run.types.includes(t)), w);
  return mix([gut, ...[...neu.slice(0, 2), ...alt, ...neu.slice(2)].slice(0, n - 1)], w);
}
function grundText() { // woran die Niederlage lag, mit einem Rat
  const d = battle.coreDmg[0], src = Object.keys(d).sort((a, b) => d[b] - d[a])[0];
  const NAME = { blitz: 'das Gewitter', breitseite: 'die Breitseite', kanone: 'Kartoffelkanonen', chili: 'Chili-Spucker', wasser: 'Wasserbomben', huhn: 'Hühner-Katapulte', bienen: 'Bienen', schnee: 'Schneebälle', torte: 'Torten', eier: 'Eier', feuerregen: 'der Feuerregen', atem: 'der Feueratem', galeone: 'das Piratenschiff', sternwarte: 'der Sternenturm', mecha: 'der Riesenroboter' };
  const RAT = { bienen: 'Bienen fliegen durch Blasen. Zerstöre die Bienenkörbe schnell, etwa mit Hühnern.', schnee: 'Stelle Mauern in die Bahn vor deinem Kern.', torte: 'Halte Mauern im Spiel: Torten zielen zuerst auf sie.', eier: 'Viele andere Bauteile lenken die Eier vom Kern ab, Blasen schützen ihn.', feuerregen: 'Eine Wasser-Schleuder löscht Brände, Blasen schützen den Kern.', atem: 'Der Feueratem trifft drei Bahnen auf einmal. Blasen neben dem Kern und mehr Waffen helfen.', blitz: 'Nach 50 Sekunden blitzt es auf beide Kerne. Baue mehr Waffen, damit du schneller bist.', breitseite: 'Steinmauern in jeder Bahn fangen die Breitseite ab.', kanone: 'Stelle Mauern in die Bahn vor deinem Kern.', chili: 'Steinmauern halten Feuer auf, Wasserbomben schalten Chilis aus.', wasser: 'Eine Blasen-Maschine neben dem Kern schützt ihn.', huhn: 'Hühner fliegen über Mauern. Rücke Bauteile vom Kern ab oder schütze ihn mit Blasen.' };
  return `<p>Deinen Kern haben vor allem <b>${NAME[src] || 'fliegende Geschosse'}</b> erwischt. ${RAT[src] || 'Schütze ihn mit Blasen und mehr Mauern.'}</p>`.replace(/haben vor allem <b>(das|die|der) /, 'hat vor allem <b>$1 ');
}
function ergebnis() {
  if (run.schau) return schauErgebnis(); if (run.duell) return duellErgebnis(); if (run.frei) return freiErgebnis(); if (run.zwei) return zweiErgebnis();
  if (battle.over === 'sieg') {
    S.sieg(); const art = run.karte[run.ort.r][run.ort.c].art, boss = art === 'boss', esel = Math.round(battle.units[0].filter(u => u.type === 'esel' && u.hp > 0).reduce((a, u) => a + 12 * u.mul * (battle.hat(u, 'schatz') ? 2 : 1), 0)), g = reward(run.level, art) + kraft().gold + esel; run.gold += g;
    if (run.level === LEVELS && !run.endlos) { run.xp += xpFuer(run.level, art); run.punkte += punkte(art); return abschluss(true, '<p>Drache Donnerschreck ist besiegt und alle sechs Welten sind frei!</p>'); }
    const herz = boss && run.leben < maxLeben(); if (herz) run.leben++; const frei = boss && run.fluch.length; if (boss) run.fluch = [];
    const d = battle.dmg[0], best = Object.keys(d).filter(k => TYPES[k]).sort((a, b) => d[b] - d[a])[0];
    const dazu = option('insel') ? Math.min(2, WUCHS.length - (run.wuchs || 0)) : 0; if (dazu) { run.wuchs = (run.wuchs || 0) + dazu; run.wuchsNeu = Math.min(run.wuchs, (run.wuchsNeu || 0) + dazu); run.hilfe |= 2; }
    run.wahl = { karten: 0, rest: art === 'normal' ? 1 : 2, text: `+${g} Gold${herz ? ' und ein Herz' : ''}!${esel ? ` Davon ${esel} von deinen Goldeseln.` : ''}${dazu ? ' Deine Insel ist um 2 Felder gewachsen!' : ''}${frei ? ' Alle Flüche sind verschwunden.' : ''}${best ? ` Dein Held: ${TYPES[best].name} mit ${Math.round(d[best])} Schaden.` : ''}`, boss, elite: art === 'elite' };
    if (boss) run.tausch = mix(Object.keys(FAEHIG).filter(k => (!FAEHIG[k].klasse || FAEHIG[k].klasse === run.klasse) && k !== run.faeh.off.id && k !== run.faeh.def.id), zufall('tausch')).slice(0, 3);
    if (boss) { const vorher = schmuckListe(); if (!run.endlos) Profil.bossSieg(weltOf(run.level) + 1); run.wahl.neu = schmuckListe().filter(q => !vorher.includes(q)); }
    weiter(art); run.wahl.karten = ziehe(); save(); karten();
  } else {
    S.verloren(); const grund = grundText(), trost = run.haerte > 3 ? 0 : 20;
    if (option('ewig')) { // Unsterblich: kein Herz weg, dasselbe Level gleich noch einmal
      run.hilfe |= 1; run.gold += trost; save(); kopf();
      blatt(`<h2>Knapp daneben!</h2>${grund}<p>Du bist unsterblich und kannst es gleich noch einmal versuchen. Deine Festung ist repariert${trost ? ' und du bekommst 20 Gold extra' : ''}.</p><div class="reihe"><button class="gross" id="weiter">Umbauen</button><button id="nochmal">Gleich noch mal</button></div><button id="abbruch">Reise beenden</button>`);
      $('weiter').onclick = bau; $('nochmal').onclick = () => { bau(); $('start').click(); }; $('abbruch').onclick = () => abbruchSheet(ergebnisWieder); return;
    }
    if (--run.leben > 0) {
      run.gold += trost; save(); kopf();
      blatt(`<h2>Knapp daneben!</h2>${grund}<p>Noch ${run.leben === 1 ? 'ein Leben' : run.leben + ' Leben'}. Deine Festung ist repariert${trost ? ' und du bekommst 20 Gold extra' : ''}.</p><button class="gross" id="weiter">Umbauen</button>`); $('weiter').onclick = bau;
    } else {
      kopfAus(); abschluss(false, grund);
    }
  }
}
const ergebnisWieder = () => bau(); // doch nicht beendet: zurück zum Umbauen
const kopfAus = () => { $('leben').innerHTML = Array.from({ length: maxLeben() }, () => HERZ(0)).join(''); };
function karten() {
  kopf(); const w = run.wahl;
  const d = blatt(`<h2>${w.boss ? 'Boss besiegt!' : w.elite ? 'Elite besiegt!' : 'Gewonnen!'}</h2><p>${esc(w.text)}<br><b>${w.rest > 1 ? 'Wähle zwei Karten, erst die eine:' : 'Wähle eine Karte:'}</b></p>${w.neu?.length ? `<div class="liste klein andenken">${w.neu.map(neuerSchmuck).join('')}</div>` : ''}<div class="karten n${w.karten.length}">${w.karten.map(t => {
    const neu = !run.types.includes(t); return `<button data-t="${t}">${icon(t)}<b>${esc(TYPES[t].name.replace('-', '-\u200b'))}</b><em class="${neu ? 'neu' : ''}">${neu ? 'Neu!' : run.star[t] ? `+${run.star[t] * 25} % wird +${run.star[t] * 25 + 25} %` : '+25 % stärker'}</em>${TYPES[t].gross ? `<em>${TYPES[t].cost} Gold</em>` : ''}<span>${esc(TYPES[t].text)}</span></button>`;
  }).join('')}</div><p style="margin:10px 0 0">${w.karten.some(t => TYPES[t].gross) ? 'Ein Wahrzeichen kostet Gold, von allen anderen Karten bekommst du sofort eins gratis dazu.' : 'Eins davon bekommst du sofort gratis dazu.'} Verstärkungen gelten für alle Gebäude dieser Art und addieren sich.</p>`);
  d.querySelectorAll('.karten button').forEach(b => b.onclick = () => {
    const t = b.dataset.t; if (run.types.includes(t)) { run.star[t] = (run.star[t] || 0) + 1; (run.neuStark ??= []).push(t); } else run.types.push(t);
    if (!TYPES[t].gross) run.gratis[t] = (run.gratis[t] || 0) + 1; S.setzen();
    if (--w.rest > 0) { w.karten = ziehe(); save(); karten(); } else { run.wahl = null; save(); nachKarten(); }
  });
}
const nachKarten = () => run.tausch ? faehigSheet() : fertig();
function faehigSheet() { // nach jedem Boss: eine Fähigkeit aufwerten oder austauschen
  const knopf = (q, id, st, neu) => `<button data-q="${q}" data-id="${id}">${icon(id)}<p><b>${esc(FAEHIG[id].name)}</b> <em class="${neu ? 'neu' : ''}">${neu ? `ersetzt ${esc(FAEHIG[run.faeh[q].id].name)}` : `Stufe ${st} wird Stufe ${st + 1}`}</em><br>${esc(FAEHIG[id].text)}</p></button>`;
  const d = blatt(`<h2>Fähigkeiten</h2><p>Wähle eins: Werte eine Fähigkeit auf (+${FSTUFE * 100} %) oder tausche sie aus. Die neue übernimmt die Stufe.</p><b>Aufwerten</b><div class="liste wahl">${['off', 'def'].map(q => knopf(q, run.faeh[q].id, run.faeh[q].st)).join('')}</div><b>Austauschen</b><div class="liste wahl">${run.tausch.map(id => knopf(FAEHIG[id].art, id, 0, true)).join('')}</div>`);
  d.querySelectorAll('.wahl button').forEach(b => b.onclick = () => { const F = run.faeh[b.dataset.q]; if (F.id === b.dataset.id) F.st++; else F.id = b.dataset.id; delete run.tausch; S.schatz(); save(); fertig(); });
}
const balken = s => `<div class="xp"><i style="width:${Math.round(100 * s.rest / s.bis)}%"></i><span>Stufe ${s.stufe}: noch ${s.bis - s.rest} Erfahrung</span></div>`;
function abschluss(sieg, grund) { // Reise zu Ende: Erfahrung gutschreiben, in die Bestenliste eintragen
  const geschafft = sieg ? LEVELS : run.level - 1, vorher = Profil.stufe().stufe, klassen = REIHENFOLGE.filter(Profil.frei), hart = Profil.haerte(), schmuck = schmuckListe(), x = run.xp - (run.xpAlt || 0), pk = run.punkte, r = run, endlos = sieg && !run.tag;
  const wahr = Profil.gross(run.klasse) ? null : run.klasse;
  const tag = run.tag, id = Profil.laufWeiter(run.id, { k: run.klasse, l: geschafft, p: pk, x: run.xp, t: tag, r: run.haerte, e: run.direkt, h: run.hilfe }), jetzt = Profil.stufe();
  store(ort(run), null); run = null;
  const neu = Object.keys(AB_STUFE).filter(t => AB_STUFE[t] > vorher && AB_STUFE[t] <= jetzt.stufe), kl = REIHENFOLGE.filter(k => Profil.frei(k) && !klassen.includes(k));
  const w = wahr && Profil.gross(wahr) && wahrzeichen(wahr); if (neu.length || kl.length || w) S.schatz();
  blatt(`<h2>${sieg ? 'Du hast das Spiel gewonnen!' : `${geschafft} ${geschafft === 1 ? 'Level' : 'Level'} geschafft!`}</h2>${grund}<p><b class="zahl gross-zahl">${pk.toLocaleString('de-DE')} Punkte</b><br>+${x} Erfahrung${jetzt.stufe > vorher ? `, du bist jetzt Stufe ${jetzt.stufe}!` : ''}</p>${balken(jetzt)}
    ${w || kl.length || neu.length || Profil.haerte() > hart || schmuckListe().length > schmuck.length ? `<div class="liste">${w ? `<div class="neu">${icon(w)}<p><b>Wahrzeichen frei: ${TYPES[w].name}!</b><br>${esc(TYPES[w].text)} Lege es in dein Deck: ${KLASSEN[wahr].name}.</p></div>` : ''}${Profil.haerte() > hart ? `<div class="neu">${icon('kessel')}<p><b>Härte ${Profil.haerte()} ist frei!</b><br>${esc(HAERTE[Profil.haerte()])} Dafür gibt es mehr Punkte.</p></div>` : ''}${schmuckListe().filter(q => !schmuck.includes(q)).map(neuerSchmuck).join('')}${kl.map(k => `<div class="neu">${icon('k:' + KLASSEN[k].hut)}<p><b>Neue Klasse: ${KLASSEN[k].name}!</b><br>${esc(KLASSEN[k].bonus)}</p></div>`).join('')}${neu.map(t => `<div>${icon(t)}<p><b>Neu für dein Deck: ${esc(TYPES[t].name)}</b><br>${esc(TYPES[t].text)}</p></div>`).join('')}</div>` : ''}
    <label for="name">Dein Name für die Bestenliste</label><input id="name" maxlength="14" autocomplete="off" value="${esc(Profil.name)}" placeholder="Spitzname">${endlos ? '<p>Willst du mit dieser Festung in den Endlos-Modus? Deine Punkte zählen dort weiter.</p>' : ''}<div class="reihe">${endlos ? '<button class="gross" id="endlos">Endlos weiterfliegen</button>' : ''}<button class="${endlos ? '' : 'gross'}" id="weiter">${tag ? 'Vergleichen' : r.endlos ? 'Spielmodi' : 'Neue Reise'}</button><button id="best">Bestenliste</button></div>`);
  const merke = () => Profil.benenne(id, $('name').value); $('name').onchange = merke;
  $('weiter').onclick = () => { merke(); run = altesSpiel(load('-reise')); if (tag) tagesSheet(tag); else if (r.endlos) modiSheet(); else klassenSheet(); };
  if (endlos) $('endlos').onclick = () => { merke(); beendeEndlos(); run = endlosWeiter(r, id); fortsetzen(); };
  $('best').onclick = () => { merke(); listenSheet(id); };
}
const neuerSchmuck = q => { const [a, i] = q.split('/'), s = SCHMUCK[a][i]; return `<div class="neu">${icon('schmuck:' + q)}<p><b>${a === 'hut' && s.wer?.[0] === 'boss' ? 'Andenken' : 'Neuer Schmuck'}: ${esc(s.name)}${a === 'symbol' || a === 'muster' ? ' für die Flagge' : ''}</b><br>Zu finden unter „Schmücken“.</p></div>`; };
const schmuckListe = () => Object.keys(SCHMUCK).flatMap(a => Object.keys(SCHMUCK[a]).filter(i => Profil.schmuckFrei(a, i)).map(i => a + '/' + i));
function klassenSheet(k = Profil.klasse, h = Math.min(load('-haerte') || 0, Profil.haerte())) {
  const max = Profil.haerte();
  const K = KLASSEN[k], frei = Profil.frei(k), i = REIHENFOLGE.indexOf(k), fehlt = i - Profil.siege(), dk = Profil.deck(k);
  const d = blatt(`<h2>Wer fliegt los?</h2><div class="klassen">${REIHENFOLGE.map(q => `<button data-k="${q}" class="${q === k ? 'an' : ''} ${Profil.frei(q) ? '' : 'zu'}" aria-pressed="${q === k}">${icon('k:' + KLASSEN[q].hut)}<b>${KLASSEN[q].name}</b></button>`).join('')}</div>
    <p>${frei ? esc(K.bonus) : `<b>Noch gesperrt.</b> Schaffe ${fehlt === 1 ? 'einmal' : 'noch ' + fehlt + '-mal'} alle 30 Level.`}</p>
    <div class="liste klein">${[K.off, K.def].map(f => `<div>${icon(f)}<p><b>${esc(FAEHIG[f].name)}</b><br>${esc(FAEHIG[f].text)}</p></div>`).join('')}${[...K.start, ...K.fest].filter(t => TYPES[t].klasse).map(t => `<div>${icon(t)}<p><b>${esc(TYPES[t].name)}</b><br>${esc(TYPES[t].text)}</p></div>`).join('')}</div>
    ${max ? `<div class="haerte"><button id="hw" aria-label="leichter" ${h ? '' : 'disabled'}>−</button><b class="zahl">Härte ${h}</b><button id="hm" aria-label="härter" ${h < max ? '' : 'disabled'}>+</button></div><p class="regeln">${h ? `${HAERTE.slice(1, h + 1).map(esc).join(' ')} <b>+${h * 10} % Punkte.</b>` : 'Normale Reise. Härtere Stufen bringen mehr Punkte.'}</p>` : ''}
    ${run ? '<p>Deine laufende Reise endet dann und kommt in die Bestenliste.</p>' : ''}<div class="reihe"><button class="gross" id="flieg" ${frei ? '' : 'disabled'}>Losfliegen!</button><button id="deck" ${frei ? '' : 'disabled'}>Deck (${dk.length} von ${DECK_MAX})</button><button id="zur">Zurück</button></div>`);
  d.querySelectorAll('.klassen button').forEach(b => b.onclick = () => klassenSheet(b.dataset.k, h));
  if (max) for (const [q, v] of [['hw', -1], ['hm', 1]]) $(q).onclick = () => { store('-haerte', h + v); klassenSheet(k, h + v); };
  $('zur').onclick = titel; $('deck').onclick = () => deckSheet(k);
  $('flieg').onclick = () => { Profil.klasse = k; if (run && run.punkte > 0) Profil.neuerLauf({ k: run.klasse, l: run.level - 1, p: run.punkte, x: run.xp, r: run.haerte }); run = neueReise(k, h); fertig(); };
}
function deckSheet(k, d = Profil.deck(k), info = '') {
  const K = KLASSEN[k], fest = [...K.start, ...K.fest], voll = d.length >= DECK_MAX;
  const b = blatt(`<h2>Deck: ${K.name}</h2><p>Aus diesen Karten wählst du unterwegs. Suche dir ${DECK_MIN} bis ${DECK_MAX} aus: <b>${d.length} gewählt</b></p><p class="dinfo">${info || 'Tippe auf eine Karte, um sie ins Deck zu legen oder herauszunehmen.'}</p>
    <div class="deck">${fest.map(t => `<div class="fest">${icon(t)}<b>${esc(TYPES[t].name.replace('-', '-\u200b'))}</b><small>immer dabei</small></div>`).join('')}${Profil.auswahl(k).map(t => { const an = d.includes(t), hat = Profil.hat(t); return `<button data-t="${t}" class="${an ? 'an' : ''} ${hat ? '' : 'zu'} ${TYPES[t].gross ? 'wahr' : ''}" aria-pressed="${an}">${icon(t)}<b>${esc(TYPES[t].name.replace('-', '-\u200b'))}</b><small>${hat ? an ? 'im Deck' : 'dazulegen' : TYPES[t].gross ? 'Wahrzeichen' : 'ab Stufe ' + AB_STUFE[t]}</small></button>`; }).join('')}</div>
    <button class="gross" id="ok" ${d.length < DECK_MIN ? 'disabled' : ''}>${d.length < DECK_MIN ? `Noch ${DECK_MIN - d.length} wählen` : 'Deck speichern'}</button>`);
  b.querySelectorAll('.deck button').forEach(q => q.onclick = () => {
    const t = q.dataset.t, y = $('decke').scrollTop; let n = d, i = `<b>${esc(TYPES[t].name)}:</b> ${esc(TYPES[t].text)}`;
    if (TYPES[t].gross) i += Profil.hat(t) ? ' Taucht ab Level 10 als Karte auf.' : ` <b>So bekommst du es:</b> Besiege mit dieser Klasse den Boss in Level 20 oder spiele zehn Reisen mit ihr (bisher ${Profil.reisen(k)}).`;
    if (!Profil.hat(t)) S.nein(); else if (d.includes(t)) n = d.filter(z => z !== t); else if (voll) { S.nein(); i = '<b>Dein Deck ist voll.</b> Nimm erst eine Karte heraus.'; } else { n = [...d, t]; S.setzen(); }
    deckSheet(k, n, i); $('decke').scrollTop = y;
  });
  $('ok').onclick = () => { Profil.setDeck(k, d); klassenSheet(k); };
}
const rang = (e, i, neu) => `<li class="${e.id && e.id === neu ? 'neu' : e.ich ? 'ich' : ''}"><b class="zahl">${i + 1}</b>${icon('k:' + KLASSEN[e.k].hut)}<span><b>${e.ich ? e.n ? esc(e.n) + ' (du)' : 'Du' : esc(e.n || 'Ohne Namen')}</b><br>${KLASSEN[e.k].name}, ${e.l > LEVELS ? `endlos bis Level ${e.l}` : e.l >= LEVELS ? 'alle 30 Level' : `Level ${e.l} geschafft`}${e.r ? `, Härte ${e.r}` : ''}${e.h & 1 ? ' <em class="hilfe" aria-label="mit Unsterblich">∞</em>' : ''}${e.h & 2 ? ' <em class="hilfe" aria-label="mit wachsender Insel">+2</em>' : ''}</span><b class="zahl">${e.p.toLocaleString('de-DE')}</b></li>`;
const hilfeText = l => { const T = [[1, '∞ „Unsterblich“'], [2, '+2 „Wachsende Insel“']].filter(([q]) => l.some(e => e.h & q)).map(q => q[1]); return T.length ? `<p class="klein">Mit Hilfe gespielt: ${T.join(', ')}</p>` : ''; };
function listenSheet(neu) {
  if (globalThis.Freunde) return Freunde.liste(neu);
  const zeig = () => {
    const l = Profil.liste();
    blatt(`<h2>Bestenliste</h2>${l.length ? `<ol class="best">${l.map((e, i) => rang(e, i, neu)).join('')}</ol>${hilfeText(l)}` : '<p>Noch leer. Deine erste Reise landet hier!</p>'}<button class="gross" id="ok">Zurück</button>`); $('ok').onclick = titel;
  };
  zeig(); Profil.ladeListe().then(() => { if (!$('decke').hidden && document.querySelector('.best')) zeig(); });
}
// ---------- Sammelbuch und Schmuck ----------
function buchSheet() {
  const L = Object.entries(KOMBI), da = L.filter(([id]) => Profil.kennt(id));
  blatt(`<h2>Sammelbuch</h2><p>Manche Gebäude werden zu etwas Neuem, wenn sie direkt nebeneinander stehen. <b>${da.length} von ${L.length} entdeckt</b></p>
    <div class="liste buch">${L.map(([id, K]) => Profil.kennt(id) ? `<div>${icon(K.a)}${icon(K.b)}<p><b>${K.name}</b><br>${esc(K.text)}</p></div>` : `<div class="fehlt">${icon('frage')}<p><b>${K.klasse ? `Geheimnis (${KLASSEN[K.klasse].name})` : 'Geheimnis'}</b><br>${esc(K.rat)}</p></div>`).join('')}</div><button class="gross" id="ok">Zurück</button>`); $('ok').onclick = titel;
}
const REITER = { insel: ['Insel', { insel: '' }], tier: ['Tier', { tier: '' }], hut: ['Kostüm', { hut: '' }], flagge: ['Flagge', { farbe: 'Farbe', zweit: 'Zweite Farbe', muster: 'Muster', symbol: 'Symbol' }] };
function schmuckSheet(info = '', reiter = 'insel') {
  const jetzt = Profil.stil, bunt = a => a === 'farbe' || a === 'zweit', ohne = jetzt.muster === 'uni' || jetzt.muster === 'bunt';
  const HINWEIS = { insel: 'Such dir aus, wie deine Insel aussieht. Schmuck macht nicht stärker, nur schöner.', tier: 'Dein Maskottchen läuft über die Insel und jubelt mit dir.', hut: 'Verkleide deinen Kristall. Jeder Boss lässt ein Andenken da.', flagge: 'Bau dir deine eigene Flagge aus Farben, Muster und Symbol.' };
  const d = blatt(`<h2>Festung schmücken</h2><div class="schau"><canvas id="schau" width="640" height="400" aria-hidden="true"></canvas><div class="reiter">${Object.entries(REITER).map(([r, [n]]) => `<button data-r="${r}" class="${r === reiter ? 'an' : ''}" aria-pressed="${r === reiter}">${n}</button>`).join('')}</div><p class="dinfo" aria-live="polite">${info || HINWEIS[reiter]}</p></div>${Object.entries(REITER[reiter][1]).filter(([a]) => a !== 'zweit' || !ohne).map(([a, n]) => `${n ? `<h3>${n}</h3>` : ''}<div class="deck ${bunt(a) ? 'farben' : ''}">${Object.entries(SCHMUCK[a]).filter(([, q]) => globalThis.Freunde || q.wer?.[0] !== 'duelle').map(([id, q]) => { const frei = Profil.schmuckFrei(a, id), an = jetzt[a] === id; return `<button data-a="${a}" data-i="${id}" class="${an ? 'an' : ''} ${frei ? '' : 'zu'}" aria-pressed="${an}" ${bunt(a) ? `aria-label="${esc(q.name)}" style="--f:${Kunst.FARBE[id]}"` : ''}>${bunt(a) ? '' : `${icon(a === 'hut' && id === 'klasse' ? 'k:' + KLASSEN[Profil.klasse].hut : `schmuck:${a}/${id}/${jetzt.farbe}/${jetzt.zweit}`)}<b>${esc(q.name)}</b>`}</button>`; }).join('')}</div>`).join('')}<button class="gross" id="ok">Fertig</button>`);
  const k = $('schau').getContext('2d'); if (reiter === 'flagge') { k.translate(195, 372); k.scale(3.3, 3.3); Kunst.flagge(k, jetzt, .3); } else { k.translate(320, 222); k.scale(.6, .6); Kunst.vorschau(k, jetzt, hutVon(jetzt, Profil.klasse), 0); }
  d.querySelectorAll('.reiter button').forEach(b => b.onclick = () => schmuckSheet('', b.dataset.r));
  d.querySelectorAll('.deck button').forEach(b => b.onclick = () => { const { a, i } = b.dataset, y = d.scrollTop; if (Profil.schmuckFrei(a, i)) { Profil.setStil(a, i); S.setzen(); schmuckSheet('', reiter); } else { S.nein(); schmuckSheet(`<b>${esc(SCHMUCK[a][i].name)}:</b> ${esc(SCHMUCK[a][i].text)}`, reiter); } $('decke').scrollTop = y; });
  $('ok').onclick = () => { const b = globalThis.Freunde && lade('-duell'); if (b) Freunde.stil(Profil.stil); titel(); };
}
// ---------- Reise des Tages ----------
function tagesSheet(tag = tagHeute()) {
  const { klasse, deck } = tagesPlan(tag), K = KLASSEN[klasse], offenerLauf = lade('-tag'), da = offenerLauf?.tag === tag, fertigL = Profil.tagesLauf(tag);
  const zeig = () => {
    const l = Profil.tagesliste(tag), datum = new Date(tag + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    blatt(`<h2 id="tagessheet">Reise des Tages</h2><p><b>${datum}</b><br>${fertigL ? 'Du hast die heutige Reise schon gespielt. Morgen wartet eine neue!' : 'Heute bekommen alle dieselbe Karte, dieselben Gegner und dieselben Karten zur Auswahl. Du hast nur einen Versuch!'}</p>
      ${fertigL ? '' : `<div class="deck tagdeck"><div class="fest">${icon('k:' + K.hut)}<b>${K.name}</b></div>${deck.map(t => `<div class="fest">${icon(t)}<b>${esc(TYPES[t].name.replace('-', '-\u200b'))}</b></div>`).join('')}</div>`}
      ${l.length ? `<ol class="best">${l.map((e, i) => rang(e, i)).join('')}</ol>` : ''}
      <div class="reihe">${fertigL ? '' : `<button class="gross" id="flieg">${da ? `Weiter (Level ${offenerLauf.level})` : 'Losfliegen!'}</button>`}<button id="ok" class="${fertigL ? 'gross' : ''}">Zurück</button></div>`);
    $('ok').onclick = titel;
    if (!fertigL) $('flieg').onclick = () => { if (run) save(); run = da ? offenerLauf : tagesReise(tag); if (da) fortsetzen(); else fertig(); };
  };
  zeig(); Profil.ladeListe().then(() => { if (!$('decke').hidden && $('tagessheet')) zeig(); });
}
// ---------- Spielmodi ----------
function modiSheet() {
  if (run) save(); run = altesSpiel(load('-reise'));
  const e = lade('-endlos'), z = lade('-zwei'), sieg = Profil.siege() > 0, L = [
    ['tag', 'k:krone', 'Reise des Tages', 'Heute für alle gleich. Du hast einen Versuch.', Profil.tagesLauf(tagHeute()) ? '' : 'Neu'],
    ['endlos', 'figur:drache', 'Endlos-Modus', e ? `Deine Reise wartet in Level ${e.level}.` : sieg ? 'Hinter dem Drachen geht es immer weiter.' : 'Besiege zuerst den Drachen in Level 30.', ''],
    ['frei', 'kran', 'Freies Bauen', 'Unendlich Gold und alle Gebäude. Probiere alles aus!', ''],
    ['zwei', 'k:schiff', 'Zu zweit', z ? `${z.zwei.n[0]} gegen ${z.zwei.n[1]}, es steht ${z.zwei.s.join(' zu ')}.` : 'Baut nacheinander an einem Gerät und kämpft gegeneinander.', ''],
    ...(globalThis.Freunde?.turnier ? [['turnier', 'pokal:1', 'Turnier', 'Jede Woche kämpfen eure Duell-Festungen um den Pokal.', Freunde.pokalWartet() ? 'Pokal!' : '']] : []),
  ];
  const d = blatt(`<h2>Spielmodi</h2><div class="liste wahl modi">${L.map(([id, b, n, t, m]) => `<button data-m="${id}" ${id === 'endlos' && !sieg && !e ? 'disabled' : ''}>${icon(b)}<p><b>${n}</b>${m ? ` <b class="marke">${m}</b>` : ''}<br>${esc(t)}</p></button>`).join('')}</div><button class="gross" id="ok">Zurück</button>`);
  const W = { tag: () => tagesSheet(), endlos: () => endlosSheet(), frei: freiStart, zwei: zweiSheet, turnier: () => Freunde.turnier() };
  d.querySelectorAll('[data-m]').forEach(b => b.onclick = W[b.dataset.m]); $('ok').onclick = titel;
}
// Endlos: nach dem Drachen mit derselben Festung weiter, oder mit einer fertigen Festung direkt dahinter starten
const bossTausch = r => mix(Object.keys(FAEHIG).filter(k => (!FAEHIG[k].klasse || FAEHIG[k].klasse === r.klasse) && k !== r.faeh.off.id && k !== r.faeh.def.id)).slice(0, 3);
function endlosWeiter(r, id) {
  const n = { ...r, endlos: 1, id, xpAlt: r.xp, level: LEVELS + 1, leben: Math.min(r.haerte > 7 ? 2 : 3, r.leben + 1), fluch: [], karte: weltkarte(), pos: null, ort: null, weg: [], neueWelt: true, tausch: bossTausch(r) };
  n.wahl = { karten: 0, rest: 2, text: 'Weiter geht es hinter dem Drachen!', boss: 1 }; run = n; n.wahl.karten = ziehe(); return n;
}
function endlosDirekt(k) {
  const r = neueReise(k), typen = [...new Set([...r.deck])].filter(t => !TYPES[t].gross), bau = festungBauen(typen, Regeln.goldBis(LEVELS + 1), mods([], [], k).rabatt);
  return { ...r, endlos: 1, direkt: 1, form: null, level: LEVELS + 1, gold: Math.max(bau.gold, 250), parts: bau.parts, types: r.deck, star: Object.fromEntries(typen.map(t => [t, 3])), schatz: mix(Object.keys(SCHATZ)).slice(0, 3), faeh: { off: { ...r.faeh.off, st: 3 }, def: { ...r.faeh.def, st: 3 } }, neueWelt: true };
}
function beendeEndlos() { // eine angefangene Endlos-Reise in die Bestenliste schreiben, bevor eine neue ihren Platz bekommt
  const e = lade('-endlos'); if (e && e.punkte > 0) Profil.laufWeiter(e.id, { k: e.klasse, l: e.level - 1, p: e.punkte, x: e.xp, r: e.haerte, e: e.direkt, h: e.hilfe }); store('-endlos', null);
}
function endlosSheet(k = Profil.klasse, neu) {
  const e = lade('-endlos');
  if (e && !neu) {
    blatt(`<h2>Endlos-Modus</h2><p>Deine Reise wartet in Level ${e.level} mit ${e.punkte.toLocaleString('de-DE')} Punkten.</p><div class="reihe"><button class="gross" id="flieg">Weiter (Level ${e.level})</button><button id="neu2">Neu anfangen</button><button id="ok">Zurück</button></div>`);
    $('flieg').onclick = () => { if (run) save(); run = e; fortsetzen(); }; $('neu2').onclick = () => endlosSheet(k, true);
  } else {
    const d = blatt(`<h2>Endlos-Modus</h2><p>Du startest hinter dem Drachen in Level ${LEVELS + 1}. Deine Festung steht schon, und du kannst alles umbauen. Die Gegner werden immer stärker, bis du kein Herz mehr hast.</p><div class="klassen">${REIHENFOLGE.map(q => `<button data-k="${q}" class="${q === k ? 'an' : ''} ${Profil.frei(q) ? '' : 'zu'}" ${Profil.frei(q) ? '' : 'disabled'}>${icon('k:' + KLASSEN[q].hut)}<b>${KLASSEN[q].name}</b></button>`).join('')}</div><p>${e ? 'Deine angefangene Endlos-Reise endet dann und kommt in die Bestenliste. ' : ''}Besiegst du den Drachen auf einer normalen Reise, kannst du auch mit der eigenen Festung und allen Punkten weiterfliegen.</p><div class="reihe"><button class="gross" id="flieg">Losfliegen!</button><button id="ok">Zurück</button></div>`);
    d.querySelectorAll('.klassen button').forEach(b => b.onclick = () => endlosSheet(b.dataset.k, true));
    $('flieg').onclick = () => { if (run) save(); beendeEndlos(); run = endlosDirekt(k); fertig(); };
  }
  $('ok').onclick = modiSheet;
}
// Freies Bauen: alles ist da, nichts zählt
const freiGegner = q => q.art === 'puppe' ? { name: 'Übungspuppe', look: 'wiese', art: 'normal', core: 900, mul: .5, gut: [], tip: 'Sie wehrt sich kaum. Probiere in Ruhe alles aus!', parts: [{ type: 'kern', x: 3, d: 4, st: 1 }, ...[0, 1, 2, 3, 4, 5, 6].map(x => ({ type: x % 2 ? 'stein' : 'holz', x, d: 0, st: 1 })), { type: 'kanone', x: 1, d: 2, st: 1 }, { type: 'kanone', x: 5, d: 2, st: 1 }] } : enemyFor(q.l, q.art, q.seed);
function freiStart() {
  if (run) save(); const k = Profil.klasse;
  run = lade('-frei') || { ...neueReise(k), frei: 1, form: null, karte: null, types: PARTS.filter(t => t !== 'esel'), geg: { l: 5, art: 'puppe' }, level: 5, faeh: { off: { id: 'riese', st: 2 }, def: { id: 'schild', st: 2 } } };
  freiBau();
}
function freiBau() {
  phase = 'bau'; battle = null; pick = sel = drag = zuletzt = null; fx = []; plan = false; foe = freiGegner(run.geg); setHimmel(foe.look); zeige('bau'); save(); ui();
}
function freiSheet() {
  const gleich = (a, b) => a.art === b.art && a.l === b.l, L = [[{ l: 5, art: 'puppe' }, 'holz', 'Übungspuppe'], ...WELTEN.flatMap((w, i) => [[{ l: i * 5 + 3, art: 'normal' }, 'schmuck:insel/' + w.look, w.name], [{ l: i * 5 + 5, art: 'boss' }, 'figur:' + (w.boss.figur || 'schiff'), w.boss.name]])];
  const d = blatt(`<h2>Gegner aussuchen</h2><div class="deck">${L.map(([q, b, n], i) => `<button data-i="${i}" class="${gleich(q, run.geg) ? 'an' : ''}">${icon(b)}<b>${esc(n)}</b></button>`).join('')}</div>${['off', 'def'].map(a => `<h3>${a === 'off' ? 'Angriff' : 'Schutz'}: ${esc(FAEHIG[run.faeh[a].id].name)}</h3><div class="deck klein">${Object.keys(FAEHIG).filter(f => FAEHIG[f].art === a).map(f => `<button data-q="${a}" data-f="${f}" class="${run.faeh[a].id === f ? 'an' : ''}" aria-label="${esc(FAEHIG[f].name)}">${icon(f)}</button>`).join('')}</div>`).join('')}<div class="reihe"><button class="gross" id="ok">Weiterbauen</button><button id="leer">Insel leer räumen</button></div>`);
  const nochmal = () => { const y = $('decke').scrollTop; save(); freiSheet(); $('decke').scrollTop = y; };
  d.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { run.geg = { ...L[b.dataset.i][0], seed: Math.floor(Math.random() * 2 ** 31) }; run.level = run.geg.l; S.setzen(); nochmal(); });
  d.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { run.faeh[b.dataset.q] = { id: b.dataset.f, st: 2 }; S.setzen(); nochmal(); });
  $('ok').onclick = freiBau; $('leer').onclick = () => { run.parts = [{ type: 'kern', x: 3, d: 4, st: 1 }]; S.weg(); freiBau(); };
}
function freiErgebnis() {
  const sieg = battle.over === 'sieg'; (sieg ? S.sieg : S.verloren)();
  blatt(`<h2>${sieg ? 'Gewonnen!' : 'Verloren!'}</h2>${sieg ? `<p>Du hast <b>${esc(foe.name)}</b> in ${Math.round(battle.t)} Sekunden besiegt.</p>` : grundText()}<div class="reihe"><button class="gross" id="weiter">Umbauen</button><button id="geg">Anderer Gegner</button></div>`);
  $('weiter').onclick = freiBau; $('geg').onclick = freiSheet;
}
// Zu zweit an einem Gerät: beide bauen verdeckt, dann kämpfen die Festungen ohne Fähigkeiten
const ZWEI_STIL = { insel: 'wueste', tier: 'pinguin', farbe: 'blau' }, ZWEI_GOLD = [[500, 'Klein'], [1000, 'Mittel'], [2000, 'Groß']];
const zweiStil = i => i ? Regeln.pruefeStil(ZWEI_STIL) : Profil.stil, meinStil = () => run?.schau ? run.schau.stil : run?.zwei ? zweiStil(run.zwei.dran) : Profil.stil;
function zweiSheet() {
  const alt = lade('-zwei'), w = { n: ['', ''], k: ['bau', 'bau'], gold: 1000, ...(alt ? { n: [...alt.zwei.n], k: [...alt.zwei.k], gold: alt.zwei.gold } : {}) };
  const zeig = () => {
    const d = blatt(`<h2>Zu zweit</h2><p>Baut nacheinander, ohne dass der andere zuschaut. Dann kämpfen eure Festungen ganz allein.</p>${alt ? `<button class="gross" id="flieg">Weiterspielen (${alt.zwei.s.join(' zu ')})</button><h3>Neues Spiel</h3>` : ''}
      ${[0, 1].map(i => `<label for="z${i}">Name ${i + 1}</label><input id="z${i}" maxlength="14" autocomplete="off" value="${esc(w.n[i])}" placeholder="Spieler ${i + 1}"><div class="klassen k2">${REIHENFOLGE.map(q => `<button data-p="${i}" data-k="${q}" class="${w.k[i] === q ? 'an' : ''}" aria-pressed="${w.k[i] === q}">${icon('k:' + KLASSEN[q].hut)}<b>${KLASSEN[q].name}</b></button>`).join('')}</div>`).join('')}
      <h3>Wie viel Gold bekommt jeder?</h3><div class="reiter r3">${ZWEI_GOLD.map(([g, n]) => `<button data-g="${g}" class="${w.gold === g ? 'an' : ''}">${n}: ${g}</button>`).join('')}</div><br><div class="reihe"><button class="${alt ? '' : 'gross'}" id="neu2">Los geht’s!</button><button id="ok">Zurück</button></div>`);
    const lies = () => { w.n = [0, 1].map(i => $('z' + i).value); }, nochmal = () => { lies(); const y = $('decke').scrollTop; zeig(); $('decke').scrollTop = y; };
    d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { w.k[b.dataset.p] = b.dataset.k; nochmal(); }); d.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { w.gold = +b.dataset.g; nochmal(); });
    if (alt) $('flieg').onclick = () => { if (run) save(); run = alt; zweiGib(); };
    $('neu2').onclick = () => { lies(); if (run) save(); const n = w.n.map((x, i) => x.trim() || `Spieler ${i + 1}`); if (n[0] === n[1]) n[1] += ' 2'; zweiDran({ ...w, n, s: [0, 0], teile: [null, null], rest: [w.gold, w.gold], runde: 1 }, 0); zweiGib(); };
    $('ok').onclick = modiSheet;
  };
  zeig();
}
function zweiDran(z, i) { // run gehört immer dem, der gerade baut
  const k = z.k[i]; z.dran = i; z.bereit = 0;
  run = { ...neueReise(k), zwei: z, form: null, karte: null, level: DUELL.level, types: duellTeile(k), gold: z.rest[i], parts: z.teile[i] || [{ type: 'kern', x: 3, d: 4, st: 1 }] }; save();
}
function zweiGib() { // Übergabe: erst weitergeben, dann zeigt sich die Insel
  const z = run.zwei; phase = 'start'; $('app').hidden = true; battle = null; foe = enemyFor(5, 'boss');
  if (z.bereit) blatt(`<h2>Alles bereit!</h2><p>Kommt beide her und schaut zu: <b>${esc(z.n[0])}</b> gegen <b>${esc(z.n[1])}</b>!</p><button class="gross" id="ok">Kampf!</button>`);
  else blatt(`<h2>${esc(z.n[z.dran])} ist dran!</h2><p>Gib ${esc(z.n[z.dran])} das Gerät. ${esc(z.n[1 - z.dran])}, nicht gucken!</p><button class="gross" id="ok">Ich bin ${esc(z.n[z.dran])}</button>`);
  $('ok').onclick = z.bereit ? zweiKampf : zweiBau;
}
function zweiBau() {
  const z = run.zwei; phase = 'bau'; battle = null; pick = sel = drag = zuletzt = null; fx = []; plan = false;
  foe = { name: `Festung von ${z.n[1 - z.dran]}`, look: 'wiese', art: 'geheim', core: 1, mul: 1, parts: [], gut: [], tip: `Du hast ${z.gold} Gold. Was ${z.n[1 - z.dran]} baut, siehst du erst im Kampf.` };
  setHimmel('wiese'); zeige('bau'); save(); ui();
}
function zweiFertig() {
  const z = run.zwei; z.teile[z.dran] = run.parts; z.rest[z.dran] = run.gold;
  if (z.dran === 0) zweiDran(z, 1); else { z.bereit = 1; save(); } zweiGib();
}
function zweiKampf() {
  const z = run.zwei, M = z.k.map(k => mods([], [], k)); z.dran = 0; foe = { ...burgAlsGegner({ k: z.k[1], parts: z.teile[1], stil: ZWEI_STIL }, z.n[1]) }; setHimmel('wiese'); pick = sel = null; plan = false; fx = []; acc = 0;
  run.klasse = z.k[0]; run.parts = z.teile[0]; battle = new Battle(run.parts, foe, { level: DUELL.level, mod: M[0], mod2: M[1] }); phase = 'kampf'; kopf(); $('stufe').textContent = `Runde ${z.runde}`; $('gegner').textContent = `${z.n[0]} gegen ${z.n[1]}`; kampfAnfang(z.n[0], z.n[1], true);
}
function zweiErgebnis() {
  const z = run.zwei, i = battle.over === 'sieg' ? 0 : 1, d = battle.dmg[i], best = Object.keys(d).filter(k => TYPES[k]).sort((a, b) => d[b] - d[a])[0]; z.s[i]++; z.runde++; z.bereit = 0; S.sieg(); zweiDran(z, 0);
  blatt(`<h2>${esc(z.n[i])} gewinnt!</h2><p>${best ? `Der Held war: <b>${esc(TYPES[best].name)}</b> mit ${Math.round(d[best])} Schaden.<br>` : ''}Es steht <b class="zahl gross-zahl">${z.s.join(' : ')}</b></p><div class="reihe"><button class="gross" id="weiter">Nächste Runde</button><button id="ok">Aufhören</button></div><p>Ihr behaltet eure Festungen und könnt sie umbauen.</p>`);
  $('weiter').onclick = zweiGib; $('ok').onclick = titel;
}
// ---------- Duelle gegen Festungen von Freunden ----------
function duell(f) { // f = { id, name, burg } oder nichts zum Üben
  if (run) save(); gegner = f || null; run = lade('-duell');
  if (!run) return duellKlasse();
  run.types = duellTypen(run.klasse); duellBau();
}
function duellKlasse() {
  const d = blatt(`<h2>Deine Duell-Festung</h2><p>Alle bauen mit ${DUELL.gold} Gold. Freunde können deine Festung angreifen, auch wenn du gerade nicht spielst.</p><b>Wähle eine Klasse:</b><div class="klassen">${REIHENFOLGE.map(q => `<button data-k="${q}" class="${Profil.frei(q) ? '' : 'zu'}" ${Profil.frei(q) ? '' : 'disabled'}>${icon('k:' + KLASSEN[q].hut)}<b>${KLASSEN[q].name}</b></button>`).join('')}</div>${lade('-duell') ? '<p>Deine alte Duell-Festung wird dabei abgebaut.</p>' : ''}<br><button id="ok">Zurück</button>`);
  d.querySelectorAll('.klassen button').forEach(b => b.onclick = () => { run = duellReise(b.dataset.k); duellBau(); }); $('ok').onclick = Freunde.sheet;
}
function duellBau() {
  phase = 'bau'; battle = null; pick = sel = drag = zuletzt = null; fx = []; plan = false;
  foe = gegner ? burgAlsGegner(gegner.burg, `Festung von ${gegner.name}`) : { ...enemyFor(DUELL.level, 'normal', 7), name: 'Übungsgegner', tip: 'Hier kannst du deine Festung ausprobieren. Tippe auf „Fertig“, dann können Freunde sie angreifen.' };
  setHimmel(foe.look); zeige('bau'); save(); ui();
}
function duellErgebnis() {
  const sieg = battle.over === 'sieg'; (sieg ? S.sieg : S.verloren)(); if (gegner) { duellAblegen(); Freunde.melde(gegner, sieg); if (sieg) Profil.duellSieg(); }
  blatt(`<h2>${sieg ? 'Gewonnen!' : 'Verloren!'}</h2>${sieg ? `<p>${gegner ? `Du hast die Festung von <b>${esc(gegner.name)}</b> besiegt!` : 'Deine Festung hat den Übungsgegner geschafft.'}</p>` : grundText()}<div class="reihe"><button class="gross" id="weiter">Umbauen</button><button id="zuf">Zu den Freunden</button></div>`);
  $('weiter').onclick = duellBau; $('zuf').onclick = () => { duellAblegen(); Freunde.sheet(); };
}
// Turnierkampf anschauen: gleicher Text und gleiche Schritte ergeben genau den Kampf, der in der Tabelle steht
function schau(a, b, text, danach) { // a und b = { name, burg }
  if (run) save(); const stil = Regeln.pruefeStil(a.burg.stil);
  run = { ...neueReise(a.burg.k), karte: null, form: null, level: DUELL.level, parts: a.burg.parts, schau: { n: [a.name, b.name], stil, danach } };
  battle = turnierKampf(a.burg, b.burg, text, b.name); foe = burgAlsGegner(b.burg, b.name); setHimmel(foe.look); pick = sel = null; plan = false; fx = []; acc = 0; phase = 'kampf'; kopf(); $('gegner').textContent = `${a.name} gegen ${b.name}`; kampfAnfang(a.name, b.name, true);
}
function schauEnde() { const { danach } = run.schau; phase = 'start'; endT = 0; battle = zielt = null; fx = []; $('app').hidden = true; run = altesSpiel(load('-reise')); foe = enemyFor(5, 'boss'); danach(); }
function schauErgebnis() {
  const i = battle.over === 'sieg' ? 0 : 1, d = battle.dmg[i], best = Object.keys(d).filter(k => TYPES[k]).sort((a, b) => d[b] - d[a])[0]; S.sieg();
  blatt(`<h2>${run.schau.n[i] === 'Du' ? 'Du gewinnst!' : `${esc(run.schau.n[i])} gewinnt!`}</h2>${best ? `<p>Der Held war: <b>${esc(TYPES[best].name)}</b> mit ${Math.round(d[best])} Schaden.</p>` : ''}<button class="gross" id="ok">Zurück zum Turnier</button>`); $('ok').onclick = schauEnde;
}
function duellAblegen() { const b = pruefeBurg({ k: run.klasse, parts: run.parts.map(p => ({ ...p, st: p.st || 1 })), stil: Profil.stil }); if (b) Freunde.burg(b); save(); return !!b; }
$('raus').addEventListener('click', () => {
  if (run.frei) return freiSheet();
  if (!duellAblegen()) return nope('Deine Festung braucht noch mindestens eine Waffe.');
  blatt(`<h2>Gespeichert!</h2><p>Deine Freunde können deine Duell-Festung jetzt angreifen. Umbauen kannst du sie jederzeit.</p><div class="reihe"><button class="gross" id="ok">Zu den Freunden</button><button id="kl">Klasse wechseln</button></div>`);
  $('ok').onclick = Freunde.sheet; $('kl').onclick = duellKlasse;
});
function fortsetzen() { if (run.wahl) { karte(); karten(); } else if (run.tausch) { karte(); faehigSheet(); } else if (run.ort) bau(); else if (run.pos && run.pos.r === reihe()) station(); else fertig(); }
// ---------- Optionen ----------
function optionenSheet() {
  const O = [['ewig', 'herzchen', 'Unsterblich', 'Verlierst du ein Level, kannst du es gleich noch einmal versuchen, so oft du willst.'], ['insel', 'schmuck:insel/wiese', 'Wachsende Insel', 'Nach jedem gewonnenen Kampf bekommt deine Insel zwei neue Baufelder.']];
  const d = blatt(`<h2>Optionen</h2><p>Machen die normale Reise leichter. Du kannst sie jederzeit umschalten, auch für deine laufende Reise. Reise des Tages, Duelle und Turnier bleiben für alle gleich.</p><div class="liste wahl schalter">${O.map(([q, b, n, t]) => `<button role="switch" aria-checked="${!!optionen[q]}" data-o="${q}">${icon(b)}<p><b>${n}</b><br>${t}</p><i></i></button>`).join('')}</div><div class="reihe"><button id="mton">${ton ? 'Ton ausschalten' : 'Ton einschalten'}</button><button id="neues">Das ist neu</button></div><button class="gross" id="ok">Zurück</button>`);
  d.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { optionen = { ...optionen, [b.dataset.o]: !optionen[b.dataset.o] }; store('-optionen', optionen); b.setAttribute('aria-checked', optionen[b.dataset.o]); S.setzen(); });
  $('mton').onclick = () => { ton = !ton; store('-ton', ton); $('mton').textContent = ton ? 'Ton ausschalten' : 'Ton einschalten'; }; $('neues').onclick = () => neuSheet(); $('ok').onclick = titel;
}
// ---------- Das ist neu ----------
// Mit jedem Update pflegen: oben einen Eintrag mit der nächsten Nummer v ergänzen. netz = nur in der Fassung mit Freunden.
// Wer schon gespielt hat, sieht beim nächsten Start einmal alles, was seit dem letzten Besuch dazukam.
const NEUES = [
  { v: 4, b: 'herzchen', t: 'Unsterblich', d: 'Neu unter „Optionen“: Verlierst du ein Level, kannst du es sofort noch einmal versuchen.' },
  { v: 4, b: 'schmuck:insel/wiese', t: 'Wachsende Insel', d: 'Auch unter „Optionen“: Nach jedem Sieg bekommt deine Insel zwei neue Baufelder.' },
  { v: 3, b: 'pokal:1', t: 'Turnier mit Freunden', d: 'Jede Woche kämpft eure Duell-Festung gegen die Festungen aller Freunde. Du kannst jeden Kampf anschauen, und am Montag gibt es Pokale.', netz: 1 },
  { v: 2, b: 'k:krone', t: 'Spielmodi', d: 'Im Startbild gibt es jetzt den Knopf „Spielmodi“. Dort findest du auch die Reise des Tages.' },
  { v: 2, b: 'figur:drache', t: 'Endlos-Modus', d: 'Hast du den Drachen besiegt, kannst du weiterfliegen. Die Gegner werden immer stärker. Wie weit kommst du?' },
  { v: 2, b: 'kran', t: 'Freies Bauen', d: 'Unendlich Gold und alle Gebäude! Such dir einen Gegner aus und probiere verrückte Festungen aus.' },
  { v: 2, b: 'k:schiff', t: 'Zu zweit', d: 'Baut nacheinander an einem Gerät, ohne zu gucken. Dann kämpfen eure Festungen gegeneinander.' },
  { v: 1, b: 'mecha', t: 'Wahrzeichen', d: 'Jede Klasse hat ein riesiges Gebäude, das du dir verdienen kannst.' },
  { v: 1, b: 'schmuck:symbol/krone', t: 'Mehr Schmuck', d: 'Unter „Schmücken“ warten Maskottchen, eigene Flaggen und Kostüme für deinen Kern.' },
  { v: 1, b: 'schild', t: 'Pause-Menü', d: 'Mit dem Knopf oben rechts hältst du das Spiel an. Dort kannst du eine Reise auch abbrechen.' },
  { v: 1, b: 'galeone', t: 'Duelle mit Freunden', d: 'Baue eine Duell-Festung und greife die Festungen deiner Freunde an.', netz: 1 },
];
const neues = seit => NEUES.filter(n => n.v > seit && (!n.netz || globalThis.Freunde)), NEU_JETZT = NEUES[0].v;
function neuSheet(l = neues(0)) {
  store('-neu', NEU_JETZT);
  blatt(`<h2>Das ist neu!</h2><div class="liste neues">${l.map(n => `<div>${icon(n.b)}<p><b>${n.t}</b><br>${n.d}</p></div>`).join('')}</div><button class="gross" id="ok">Alles klar!</button>`);
  $('ok').onclick = titel;
}
function neuBeimStart() {
  const l = neues(load('-neu') ?? (run || load('-profil') ? 1 : NEU_JETZT)); // 1 = Stand vor diesem Bildschirm
  store('-neu', NEU_JETZT); if (l.length) neuSheet(l);
}
function titel() {
  if (run) save(); run = altesSpiel(load('-reise')); gegner = null;
  const heute = tagHeute(), alt = lade('-tag');
  if (alt && alt.tag !== heute) { if (alt.punkte > 0) Profil.neuerLauf({ k: alt.klasse, l: alt.level - 1, p: alt.punkte, x: alt.xp, t: alt.tag }); store('-tag', null); } // der Tag ist vorbei
  phase = 'start'; $('app').hidden = true; foe = enemyFor(5, 'boss'); battle = null; zielt = null; fx = [];
  blatt(`<p style="margin-top:0">Baue deine Festung, fliege durch sechs Welten und besiege den Drachen in Level 30!</p>${balken(Profil.stufe())}<div class="reihe">${run ? `<button class="gross" id="weiter">Weiter (Level ${run.level})</button><button id="neu">Neue Reise</button>` : '<button class="gross" id="neu">Losfliegen!</button>'}</div><div class="reihe menue"><button id="modi">Spielmodi${Profil.tagesLauf(heute) ? '' : '<b class="marke">Neu</b>'}${globalThis.Freunde?.pokalWartet() ? '<b class="marke">Pokal!</b>' : ''}</button><button id="best">Bestenliste</button><button id="buch">Sammelbuch</button><button id="schmuck">Schmücken</button>${globalThis.Freunde ? `<button id="freunde">Freunde${Freunde.anzahl()}</button>` : ''}<button id="optionen">Optionen</button></div>`, true);
  $('neu').onclick = () => klassenSheet(); $('best').onclick = () => listenSheet(); $('modi').onclick = modiSheet; $('optionen').onclick = optionenSheet; $('buch').onclick = buchSheet; $('schmuck').onclick = () => schmuckSheet();
  if (globalThis.Freunde) $('freunde').onclick = () => Freunde.sheet();
  if (run) $('weiter').onclick = fortsetzen;
}
run = altesSpiel(run); if (run) setHimmelStill(WELTEN[weltBild(run.level)].look);
addEventListener('resize', resize); addEventListener('contextmenu', e => e.target === cv && e.preventDefault());
new ResizeObserver(() => calm && place(1)).observe($('buehne'));
titel(); neuBeimStart(); resize(); Profil.verbinde(() => { if (phase === 'start' && $('decke').classList.contains('start')) titel(); }); requestAnimationFrame(loop);
globalThis.Spiel = { fortsetzen, ziehe, oberflaeche: { blatt, icon, esc, S, titel, rang, duell, schau, modiSheet, hilfeText }, get run() { return run; }, get foe() { return foe; }, get battle() { return battle; }, get phase() { return phase; }, get zielt() { return zielt; }, at, tick, kartenOrt, offen, reihe, bau, karte, set foe(f) { foe = f; } }; // für Tests
}
