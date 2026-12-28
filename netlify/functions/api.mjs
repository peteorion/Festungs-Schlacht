// Festungs-Schlacht: Freunde und Bestenliste
// Netlify Function unter /api, Speicher ist Netlify Blobs.
// Kinderschutz: Namen und freie Texte werden nie angenommen. Ergebnisse bekommt nur zu sehen,
// wer gegenseitig befreundet ist.
//
// Gespeichert wird:
//   geraet/<id>        { h: Prüfwert des Geräte-Schlüssels, code, at }
//   code/<CODE>        { id }
//   freund/<id>/<id2>  { st: 'in' | 'out' | 'ok' | 'blk', code, at }   Sicht von id auf id2
//   auslage/<id>       { top: höchstens zehn Reisen [{ k: Klasse, l: Level, p: Punkte, z: Zeit, r: Härte, h: Optionen }],
//                        tag: Reise des Tages { t: Tag, k, l, p }, burg: Duell-Festung { k, parts, z },
//                        vor: letzte Festung aus einer früheren Woche, für die Wertung des Turniers }
//   duell/<id>/<id2>   { n: Angriffe von id auf id2, s: davon besiegte Festungen, z: zuletzt besiegte Fassung }
//   bremse/<id>        { h: Stunde, req, top, duell }
import { getStore } from '@netlify/blobs';
import { createHash, randomInt } from 'node:crypto';
import '../../public/sim.js'; // dieselben Spielregeln wie im Browser

const { KLASSEN, LEVELS, LEVEL_MAX, HAERTE_MAX, punkteFuer, tagHeute, woche, pruefeBurg } = globalThis.Regeln;

export const config = { path: '/api', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };

const STUNDE = 3600e3, MAX_FREUNDE = 40, GRENZEN = { req: 30, top: 120, duell: 120 };
const FARBEN = ['ROT', 'BLAU', 'GRUEN', 'GELB', 'LILA', 'PINK', 'ORANGE', 'TUERKIS', 'SILBER', 'GOLD', 'BUNT', 'MINT'];
const TIERE = ['TIGER', 'PANDA', 'FUCHS', 'HASE', 'DACHS', 'ADLER', 'KOALA', 'OTTER', 'LOEWE', 'ZEBRA', 'DELFIN', 'EULE', 'IGEL', 'PINGUIN', 'WAL', 'LUCHS', 'BIBER', 'KROKO', 'LAMA', 'RABE'];
const CODE = /^[A-Z]{3,8}-[A-Z]{3,8}-\d{2}$/, ID = /^[a-f0-9]{32}$/, SCHLUESSEL = /^[a-f0-9]{64}$/;

const sha = s => createHash('sha256').update(s).digest('hex');
const ok = o => Response.json(o, { headers: { 'cache-control': 'no-store' } });
const err = (m, status = 400) => Response.json({ err: m }, { status, headers: { 'cache-control': 'no-store' } });

// Mehr Punkte als mit lauter Elite-Gegnern und Bossen sind nicht möglich 
const maxPunkte = l => { let s = 0; for (let i = 1; i <= l; i++) s += punkteFuer(i, i % 5 ? 'elite' : 'boss'); return s; };
const zahl = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
const reise = (e, max = LEVEL_MAX) => { const l = zahl(e.l, max), r = zahl(e.r, HAERTE_MAX); return { k: Object.hasOwn(KLASSEN, e.k) ? e.k : 'bau', l, p: zahl(e.p, Math.ceil(maxPunkte(l) * (1 + .1 * r)) + (r ? 30 : 0)), ...(r ? { r } : {}), ...(zahl(e.h, 3) ? { h: zahl(e.h, 3) } : {}) }; }; // r = Härte, h = Optionen für Kinder (1 unsterblich, 2 wachsende Insel)
const sauber = top => top.slice(0, 10).filter(e => e && typeof e === 'object').map(e => ({ ...reise(e), z: zahl(e.z, Date.now()) })).filter(e => e.p > 0).sort((a, b) => b.p - a.p);
const tagGilt = t => t === tagHeute() || t === tagHeute(Date.now() - 864e5);

async function neuerCode(st, id) {
  for (let i = 0; i < 40; i++) {
    const code = `${FARBEN[randomInt(FARBEN.length)]}-${TIERE[randomInt(TIERE.length)]}-${randomInt(10, 100)}`;
    if ((await st.setJSON('code/' + code, { id }, { onlyIfNew: true })).modified) return code;
  }
  throw new Error('kein Code frei');
}

export default async (req, context) => {
  if (req.method !== 'POST') return err('Bitte POST verwenden.', 405);
  let b; try { b = await req.json(); } catch { return err('Anfrage unlesbar.'); }
  if (!b || typeof b !== 'object') return err('Anfrage unlesbar.');
  const id = String(b.id || ''), sk = String(b.sk || '');
  if (!ID.test(id) || !SCHLUESSEL.test(sk)) return err('Gerät unbekannt.', 401);
  // Vorschau-Versionen (Deploy Previews) bekommen einen eigenen Speicher, damit sie echte Daten nicht verändern
  const art = context?.deploy?.context;
  const st = getStore({ name: !art || art === 'production' ? 'festungs-schlacht' : 'festungs-schlacht-test', consistency: 'strong' });
  const lies = k => st.get(k, { type: 'json' });

  let ich = await lies('geraet/' + id);
  if (!ich) {
    if (b.a !== 'reg') return err('Gerät unbekannt.', 401);
    const neu = { h: sha(sk), code: await neuerCode(st, id), at: Date.now() };
    if ((await st.setJSON('geraet/' + id, neu, { onlyIfNew: true })).modified) ich = neu;
    else { await st.delete('code/' + neu.code); ich = await lies('geraet/' + id); } // gleichzeitig zweimal angemeldet
  }
  if (!ich || ich.h !== sha(sk)) return err('Gerät unbekannt.', 401);

  const bremse = async art => {
    const h = Math.floor(Date.now() / STUNDE); let r = await lies('bremse/' + id); if (r?.h !== h) r = { h };
    r[art] = (r[art] || 0) + 1; if (r[art] > GRENZEN[art]) return true;
    await st.setJSON('bremse/' + id, r); return false;
  };
  const ZU_OFT = () => err('Das waren zu viele Versuche. Probiere es in einer Stunde noch einmal.', 429);
  const sicht = (a, o) => lies(`freund/${a}/${o}`);
  const setze = (a, o, st_, code) => st.setJSON(`freund/${a}/${o}`, { st: st_, code, at: Date.now() });
  const loesche = (a, o) => st.delete(`freund/${a}/${o}`);
  const an = String(b.an || ''), anOk = ID.test(an) && an !== id;

  switch (b.a) {
    case 'reg': return ok({ code: ich.code });

    case 'stand': { // eigene Auslage erneuern (nur was mitgeschickt wird) und den Stand der Freunde holen
      if (b.top || b.tag || b.burg) {
        if (await bremse('top')) return ZU_OFT();
        const a = await lies('auslage/' + id) || {}, burg = b.burg && pruefeBurg(b.burg);
        if (b.burg && !burg) return err('Diese Festung passt nicht zu den Regeln.');
        if (Array.isArray(b.top)) a.top = sauber(b.top);
        if (b.tag && tagGilt(b.tag.t)) a.tag = { t: b.tag.t, ...reise(b.tag, LEVELS) };
        if (burg && JSON.stringify([burg.k, burg.parts]) !== JSON.stringify([a.burg?.k, a.burg?.parts])) {
          if (a.burg && woche(a.burg.z) < woche()) a.vor = a.burg; // damit trat sie zuletzt im Turnier an
          a.burg = { ...burg, z: Date.now() }; // z = Fassung
        }
        else if (burg) a.burg.stil = burg.stil; // neuer Schmuck ist keine neue Fassung
        await st.setJSON('auslage/' + id, a);
      }
      const { blobs } = await st.list({ prefix: `freund/${id}/` });
      const freunde = (await Promise.all(blobs.map(async x => {
        const fid = x.key.split('/')[2], v = await lies(x.key);
        if (!v || v.st === 'blk') return null;
        const f = { id: fid, code: v.code, st: v.st };
        if (v.st !== 'ok') return f;
        const [g, a, ich_, er] = await Promise.all([sicht(fid, id), lies('auslage/' + fid), lies(`duell/${id}/${fid}`), lies(`duell/${fid}/${id}`)]);
        return g?.st === 'ok' ? { ...f, top: a?.top || [], tag: a?.tag || null, burg: a?.burg || null, vor: a?.vor || null, ich: ich_ || null, er: er || null } : { ...f, top: [] };
      }))).filter(Boolean);
      const mein = await lies('auslage/' + id);
      return ok({ code: ich.code, freunde, mein: { burg: mein?.burg || null, vor: mein?.vor || null } });
    }

    case 'duell': { // Ergebnis eines Angriffs; jede Fassung einer Festung zählt nur einmal als besiegt
      if (!anOk) return err('Unbekannt.');
      if (await bremse('duell')) return ZU_OFT();
      const [meine, seine, a, d] = await Promise.all([sicht(id, an), sicht(an, id), lies('auslage/' + an), lies(`duell/${id}/${an}`)]);
      if (meine?.st !== 'ok' || seine?.st !== 'ok' || !a?.burg) return err('Dieses Duell geht gerade nicht.');
      const n = d || { n: 0, s: 0, z: 0 }; n.n++;
      if (b.sieg === true && b.z === a.burg.z && n.z !== b.z) { n.s++; n.z = b.z; }
      await st.setJSON(`duell/${id}/${an}`, n);
      return ok(n);
    }

    case 'req': { // Freund über seinen Code anfragen
      if (await bremse('req')) return ZU_OFT();
      const code = String(b.code || '').toUpperCase().trim();
      if (!CODE.test(code)) return err('So sieht kein Freundescode aus. Beispiel: BLAU-TIGER-47');
      const z = await lies('code/' + code);
      if (!z) return err('Diesen Code gibt es nicht. Schau noch einmal genau hin.');
      if (z.id === id) return err('Das ist dein eigener Code.');
      const [meine, seine] = await Promise.all([sicht(id, z.id), sicht(z.id, id)]);
      if (meine?.st === 'ok' && seine?.st === 'ok') return ok({ st: 'ok', id: z.id });
      if (!meine && (await st.list({ prefix: `freund/${id}/` })).blobs.length >= MAX_FREUNDE) return err('Deine Freundesliste ist voll.');
      if (seine?.st === 'out') { await setze(id, z.id, 'ok', code); await setze(z.id, id, 'ok', ich.code); return ok({ st: 'ok', id: z.id }); }
      if (!seine && (await st.list({ prefix: `freund/${z.id}/` })).blobs.length >= MAX_FREUNDE) return err('Die Freundesliste dort ist schon voll.');
      await setze(id, z.id, 'out', code);
      if (seine?.st !== 'blk') await setze(z.id, id, 'in', ich.code); // Blockierte merken nichts davon
      return ok({ st: 'out', id: z.id });
    }

    case 'acc': { // Anfrage annehmen
      if (!anOk) return err('Unbekannt.');
      const [meine, seine] = await Promise.all([sicht(id, an), sicht(an, id)]);
      if (meine?.st !== 'in' || seine?.st !== 'out') return err('Diese Anfrage gibt es nicht mehr.');
      await setze(id, an, 'ok', meine.code); await setze(an, id, 'ok', ich.code);
      return ok({ st: 'ok' });
    }

    case 'rm': // ablehnen, zurückziehen oder entfernen
    case 'blk': { // zusätzlich keine neuen Anfragen mehr
      if (!anOk) return err('Unbekannt.');
      const [meine, seine] = await Promise.all([sicht(id, an), sicht(an, id)]);
      if (!meine) return ok({});
      if (b.a === 'blk') await setze(id, an, 'blk', meine.code); else await loesche(id, an);
      if (seine && seine.st !== 'blk') await loesche(an, id);
      await Promise.all([st.delete(`duell/${id}/${an}`), st.delete(`duell/${an}/${id}`)]);
      return ok({});
    }
  }
  return err('Unbekannte Anfrage.');
};
