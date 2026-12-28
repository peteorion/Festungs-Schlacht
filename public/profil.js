// Was über eine Reise hinaus bleibt: Erfahrung, Decks, Klassen, Bestenliste.
// Liegt immer im Browser. Ist die Person bei claude.ai angemeldet, wird es zusätzlich in der
// Datenbank der Seite gesichert, damit es auf Handy und Tablet dasselbe ist.
{
const { KOMBI, HAERTE_MAX, SCHMUCK, LEVELS, LEVEL_MAX, pruefeStil, wahrzeichen, TYPES, tagHeute, KLASSEN, REIHENFOLGE, SAMMLUNG, AB_STUFE, START_DECK, DECK_MAX, stufeAus, xpFuer, punkteFuer } = Regeln;
const KEY = 'festungs-schlacht-profil';
const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let p = { name: '', klasse: 'bau', deck: {}, zeit: 0, laeufe: {}, buch: {}, stil: pruefeStil(), duelle: 0, boss: 0 };
let db = null, ich = null, geladen = false, laeuft = false, nochmal = false, fremde = [], fremdeTage = [];
const zahl = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
const text = x => String(x ?? '').slice(0, 14);
// Gespeichertes nie ungeprüft übernehmen
const sauber = l => ({ n: text(l?.n), k: KLASSEN[l?.k] ? l.k : 'bau', l: zahl(l?.l, LEVEL_MAX), p: zahl(l?.p, 1e6), x: zahl(l?.x, 1e5), z: zahl(l?.z, 1e14), ...(/^20\d\d-\d\d-\d\d$/.test(l?.t) ? { t: l.t } : {}), ...(l?.r > 0 ? { r: zahl(l.r, HAERTE_MAX) } : {}), ...(l?.e ? { e: 1 } : {}), ...(zahl(l?.h, 3) ? { h: zahl(l.h, 3) } : {}) }); // h = Optionen, die geholfen haben; // e = Direktstart in den Endlos-Modus, zählt nicht als Sieg über den Drachen; // t = Reise des Tages

function mische(q) { // zwei Stände zusammenführen: Läufe vereinigen, sonst gilt der neuere Stand
  if (!q || typeof q !== 'object') return;
  for (const [id, l] of Object.entries(q.laeufe || {})) { const a = p.laeufe[id], b = sauber(l); p.laeufe[id] = a && (a.p > b.p || (a.p === b.p && a.n)) ? a : b; }
  for (const id in KOMBI) if (q.buch?.[id]) p.buch[id] = 1;
  p.duelle = Math.max(p.duelle, zahl(q.duelle, 1e6)); p.boss = Math.max(p.boss, zahl(q.boss, 6));
  if ((q.zeit || 0) > p.zeit) { p.stil = pruefeStil(q.stil); p.zeit = q.zeit; p.name = text(q.name); p.klasse = KLASSEN[q.klasse] ? q.klasse : 'bau'; p.deck = {}; for (const k of REIHENFOLGE) if (Array.isArray(q.deck?.[k])) p.deck[k] = q.deck[k].filter(t => SAMMLUNG.includes(t) || t === wahrzeichen(k)); }
}
function lokal() { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ohne Speicher spielbar */ } }
function sichern() { p.zeit = Date.now(); lokal(); hoch(); }
const top = () => Object.values(p.laeufe).sort((a, b) => b.p - a.p).slice(0, 10);
const tagesLauf = t => Object.values(p.laeufe).find(l => l.t === t);
async function hoch() { // immer nur ein Schreibvorgang gleichzeitig
  if (!db || !ich || !geladen) return; if (laeuft) { nochmal = true; return; } laeuft = true;
  try {
    await db.doc(`data/users/${ich}/profil`).set(JSON.parse(JSON.stringify(p)));
    if (top().length) await db.doc(`bestenliste/${ich}`).set({ top: top().map(l => ({ ...l })), tag: tagesLauf(tagHeute()) || null });
  } catch { /* bleibt im Browser gespeichert */ }
  laeuft = false; if (nochmal) { nochmal = false; hoch(); }
}
async function verbinde(fertig) {
  try {
    if (!globalThis.claude?.use) return;
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!d || !u) return;
    ich = await u.id(); if (!ich) return; db = d;
    const s = await db.doc(`data/users/${ich}/profil`).get(); if (s.metadata?.fromCache) return;
    if (s.exists) mische(s.data()); geladen = true; lokal(); hoch(); fertig();
  } catch { /* nur lokal */ }
}
async function ladeListe() {
  if (!db) return; try { const s = await db.collection('bestenliste').get(); fremdeTage = s.docs.filter(d => d.id !== ich && d.data()?.tag).map(d => sauber(d.data().tag)); fremde = s.docs.filter(d => d.id !== ich).flatMap(d => (Array.isArray(d.data()?.top) ? d.data().top : []).slice(0, 10).map(sauber)); } catch { /* eigene Liste reicht */ }
}
mische(lies(KEY));
const alt = zahl(lies('festungs-schlacht-rekord'), 30); // Rekord aus der Zeit vor der Bestenliste
if (alt && !p.laeufe.alt) { let x = 0, q = 0; for (let l = 1; l <= alt; l++) { const a = l % 5 ? 'normal' : 'boss'; x += xpFuer(l, a); q += punkteFuer(l, a); } p.laeufe.alt = { n: '', k: 'bau', l: alt, p: q, x, z: 0 }; lokal(); }

const xp = () => Object.values(p.laeufe).reduce((a, l) => a + l.x, 0);
const laeufe = () => Object.values(p.laeufe);
const stand = { level: () => Math.max(0, ...laeufe().map(l => l.l)), tage: () => laeufe().filter(l => l.t).length, buch: () => Object.keys(p.buch).length, stufe: () => stufeAus(xp()).stufe, duelle: () => p.duelle, boss: () => Math.max(p.boss, Math.floor(stand.level() / 5)), haerte: () => Math.max(0, ...laeufe().filter(l => l.l >= 30).map(l => l.r || 0)) };
// Wahrzeichen: Boss in Level 20 mit der Klasse besiegt oder zehn Reisen mit ihr gespielt
const reisen = k => laeufe().filter(l => l.k === k).length, gross = k => reisen(k) >= 10 || laeufe().some(l => l.k === k && l.l >= 20 && !l.e);
const siege = () => Object.values(p.laeufe).filter(l => l.l >= LEVELS && !l.e).length;
globalThis.Profil = {
  get klasse() { return this.frei(p.klasse) ? p.klasse : 'bau'; }, set klasse(k) { p.klasse = k; sichern(); },
  get name() { return p.name; },
  xp, siege, stufe: () => stufeAus(xp()),
  // höchste wählbare Härte: eine mehr als die höchste, die schon geschafft ist
  haerte: () => siege() ? Math.min(HAERTE_MAX, 1 + stand.haerte()) : 0,
  kennt: id => !!p.buch[id], entdecke(id) { p.buch[id] = 1; sichern(); }, buch: stand.buch,
  bossSieg(n) { if (n > p.boss) { p.boss = n; sichern(); } },
  duellSieg() { p.duelle++; sichern(); },
  schmuckFrei: (art, id) => { const w = SCHMUCK[art][id].wer; return !w || stand[w[0]]() >= w[1]; },
  get stil() { const s = { ...p.stil }; for (const a in SCHMUCK) if (!this.schmuckFrei(a, s[a])) s[a] = Object.keys(SCHMUCK[a])[0]; return s; }, setStil(art, id) { p.stil = { ...p.stil, [art]: id }; sichern(); },
  frei: k => REIHENFOLGE.indexOf(k) <= siege(),
  reisen, gross,
  hat: t => TYPES[t].gross ? gross(TYPES[t].klasse) : (AB_STUFE[t] || 1) <= stufeAus(xp()).stufe,
  auswahl: k => [wahrzeichen(k), ...SAMMLUNG.filter(t => !KLASSEN[k].start.includes(t))],
  deck(k) { return (p.deck[k] || [...START_DECK, wahrzeichen(k)]).filter(t => this.auswahl(k).includes(t) && this.hat(t)).slice(0, DECK_MAX); },
  setDeck(k, d) { p.deck[k] = [...d]; sichern(); },
  neuerLauf(l) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); p.laeufe[id] = sauber({ ...l, n: p.name, z: Date.now() }); sichern(); return id; },
  // Endlos-Modus: dieselbe Reise fliegt nach dem Drachen weiter, ihr Eintrag wächst mit
  laufWeiter(id, l) { if (!p.laeufe[id]) return this.neuerLauf(l); p.laeufe[id] = { ...p.laeufe[id], l: l.l, p: l.p, x: l.x, z: Date.now() }; sichern(); return id; },
  benenne(id, n) { n = text(n.trim()); p.name = n; if (p.laeufe[id]) p.laeufe[id].n = n; sichern(); },
  rekord: () => Math.max(0, ...Object.values(p.laeufe).map(l => l.l)),
  liste: () => [...Object.entries(p.laeufe).map(([id, l]) => ({ ...l, id, ich: 1 })), ...fremde].sort((a, b) => b.p - a.p).slice(0, 10),
  tagesLauf, tagesliste: t => [...Object.entries(p.laeufe).filter(([, l]) => l.t === t).map(([id, l]) => ({ ...l, id, ich: 1 })), ...fremdeTage.filter(l => l.t === t)].sort((a, b) => b.p - a.p).slice(0, 50),
  verbinde, ladeListe,
};
}
