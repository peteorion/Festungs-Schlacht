// Prüft den Freunde-Server gegen einen lokalen Blobs-Speicher: npm test
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { BlobsServer } from '@netlify/blobs/server';

const dir = mkdtempSync(join(tmpdir(), 'festung-')), server = new BlobsServer({ directory: dir, token: 'test' });
const { port } = await server.start(), url = `http://localhost:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, token: 'test', siteID: 'test' })).toString('base64');
const { default: api } = await import('../netlify/functions/api.mjs');
after(async () => { await server.stop(); rmSync(dir, { recursive: true, force: true }); });

const roh = async body => { const r = await api(new Request('http://x/api', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), {}); return { status: r.status, ...(await r.json()) }; };
async function kind() {
  const id = randomBytes(16).toString('hex'), sk = randomBytes(32).toString('hex'), ruf = (a, m) => roh({ a, id, sk, ...m });
  return { id, sk, ruf, code: (await ruf('reg')).code };
}
const reise = (p, l = 10, k = 'bau') => ({ k, l, p, z: 1 });

test('Anmelden: fester Code, falscher Schlüssel abgewiesen', async () => {
  const a = await kind();
  assert.match(a.code, /^[A-Z]+-[A-Z]+-\d\d$/);
  assert.equal((await a.ruf('reg')).code, a.code);
  assert.equal((await roh({ a: 'stand', id: a.id, sk: 'f'.repeat(64) })).status, 401);
  assert.equal((await roh('kaputt')).status, 400);
  assert.equal((await roh('null')).status, 400);
});
test('Ergebnisse sieht man erst nach dem Annehmen', async () => {
  const a = await kind(), b = await kind();
  await a.ruf('stand', { top: [reise(500)] }); await b.ruf('stand', { top: [reise(900, 12, 'pirat')] });
  assert.equal((await a.ruf('req', { code: b.code.toLowerCase() })).st, 'out');
  let s = await a.ruf('stand'); assert.equal(s.freunde[0].st, 'out'); assert.equal(s.freunde[0].top, undefined);
  assert.equal((await a.ruf('acc', { an: b.id })).status, 400, 'eigene Anfrage nicht selbst annehmen');
  s = await b.ruf('stand'); assert.equal(s.freunde[0].st, 'in'); assert.equal(s.freunde[0].top, undefined);
  assert.equal((await b.ruf('acc', { an: a.id })).st, 'ok');
  assert.equal((await a.ruf('stand')).freunde[0].burg, null);
  assert.deepEqual((await a.ruf('stand')).freunde[0].top, [reise(900, 12, 'pirat')]);
  assert.equal((await b.ruf('stand')).freunde[0].top[0].p, 500);
  await b.ruf('rm', { an: a.id });
  assert.deepEqual((await a.ruf('stand')).freunde, []); assert.deepEqual((await b.ruf('stand')).freunde, []);
});
test('Gegenseitige Anfrage macht sofort Freunde', async () => {
  const a = await kind(), b = await kind();
  await a.ruf('req', { code: b.code }); assert.equal((await b.ruf('req', { code: a.code })).st, 'ok');
});
test('Blockierte kommen nicht mehr durch, Entblocken über den Code', async () => {
  const a = await kind(), b = await kind();
  await a.ruf('req', { code: b.code }); await b.ruf('blk', { an: a.id });
  assert.equal((await a.ruf('req', { code: b.code })).st, 'out');
  assert.deepEqual((await b.ruf('stand')).freunde, []);
  assert.equal((await b.ruf('req', { code: a.code })).st, 'ok');
});
test('Fremde Felder, Namen und unmögliche Punkte werden nicht gespeichert', async () => {
  const a = await kind(), b = await kind();
  await a.ruf('req', { code: b.code }); await b.ruf('acc', { an: a.id });
  await a.ruf('stand', { top: [{ ...reise(1e9, 30, '<b>'), n: 'Geheim' }, reise(1e9, 9999), null, 5, ...Array(30).fill(reise(100))], tag: { ...reise(9000, 60), t: globalThis.Regeln.tagHeute() } });
  const [f] = (await b.ruf('stand')).freunde;
  assert.ok(f.top.length <= 10); assert.deepEqual(Object.keys(f.top[0]).sort(), ['k', 'l', 'p', 'z']);
  assert.equal(f.top[0].l, 200); // Endlos-Modus
  assert.equal(f.top[1].l, 30); assert.equal(f.top[1].k, 'bau'); assert.ok(f.top[1].p < 25000); assert.equal(f.tag.l, 30);
});
test('Falsche Codes und zu viele Versuche', async () => {
  const a = await kind();
  assert.match((await a.ruf('req', { code: a.code })).err, /eigener/);
  assert.match((await a.ruf('req', { code: 'quatsch' })).err, /Freundescode/);
  let r; for (let i = 0; i < 31; i++) r = await a.ruf('req', { code: 'ROT-WAL-1' });
  assert.equal(r.status, 429);
});

const { tagHeute } = globalThis.Regeln, burg = (x = 3) => ({ k: 'bau', parts: [{ type: 'kern', x, d: 4, st: 1 }, { type: 'kanone', x: 1, d: 1, st: 2 }] });
async function paar() { const a = await kind(), b = await kind(); await a.ruf('req', { code: b.code }); await b.ruf('acc', { an: a.id }); return [a, b]; }
test('Reise des Tages: nur aktuelle Tage, der Rest der Auslage bleibt', async () => {
  const [a, b] = await paar();
  await a.ruf('stand', { top: [reise(500)] }); await a.ruf('stand', { tag: { t: tagHeute(), k: 'pirat', l: 5, p: 700 } });
  await a.ruf('stand', { tag: { t: '2020-01-01', k: 'pirat', l: 5, p: 900 } });
  const [f] = (await b.ruf('stand')).freunde;
  assert.deepEqual(f.tag, { t: tagHeute(), k: 'pirat', l: 5, p: 700 }); assert.equal(f.top[0].p, 500);
});
test('Härte hebt die Punktgrenze, Schmuck ist keine neue Fassung', async () => {
  const [a, b] = await paar();
  await a.ruf('stand', { top: [{ ...reise(1e6, 30), r: 3 }, reise(1e6, 30)], burg: burg() });
  const f = (await b.ruf('stand')).freunde[0]; assert.equal(f.top[0].r, 3); assert.ok(Math.abs(f.top[0].p / f.top[1].p - 1.3) < .01);
  await a.ruf('stand', { burg: { ...burg(), stil: { insel: 'eis', farbe: 'blau', symbol: '<b>', tier: ['schaf'], hut: 'eis', x: 1 } } });
  const g = (await b.ruf('stand')).freunde[0].burg; assert.equal(g.z, f.burg.z); assert.deepEqual(g.stil, { insel: 'eis', tier: 'schaf', hut: 'eis', farbe: 'blau', zweit: 'weiss', muster: 'uni', symbol: 'kein' });
});
test('Duelle: Regeln werden geprüft, jede Fassung zählt einmal', async () => {
  const [a, b] = await paar(), c = await kind();
  assert.equal((await b.ruf('stand', { burg: { k: 'bau', parts: Array.from({ length: 49 }, (_, i) => ({ type: i ? 'huhn' : 'kern', x: i % 7, d: Math.floor(i / 7), st: 1 })) } })).status, 400, 'zu teuer');
  assert.equal((await b.ruf('stand', { burg: { k: '__proto__', parts: burg().parts } })).status, 400);
  assert.equal((await a.ruf('duell', { an: b.id, sieg: true, z: 1 })).status, 400, 'noch keine Festung');
  await b.ruf('stand', { burg: burg() });
  let z = (await a.ruf('stand')).freunde[0].burg.z; await b.ruf('stand', { burg: burg() });
  assert.equal((await a.ruf('stand')).freunde[0].burg.z, z, 'unverändert bleibt dieselbe Fassung');
  assert.equal((await a.ruf('duell', { an: b.id, sieg: false, z })).s, 0);
  assert.equal((await a.ruf('duell', { an: b.id, sieg: true, z })).s, 1);
  assert.deepEqual(await a.ruf('duell', { an: b.id, sieg: true, z }), { status: 200, n: 3, s: 1, z });
  await b.ruf('stand', { burg: burg(2) }); z = (await a.ruf('stand')).freunde[0].burg.z;
  assert.equal((await a.ruf('duell', { an: b.id, sieg: true, z })).s, 2);
  assert.deepEqual([(await b.ruf('stand')).freunde[0].er.n, (await b.ruf('stand')).freunde[0].er.s], [4, 2]);
  assert.equal((await c.ruf('duell', { an: b.id, sieg: true, z })).status, 400, 'nur Freunde');
});
test('Wahrzeichen: vier freie Felder, höchstens eins, nur eigene Klasse', () => {
  const { pruefeBurg, Battle, kernHp } = globalThis.Regeln, k = { type: 'kern', x: 3, d: 4, st: 1 }, w = { type: 'kanone', x: 6, d: 1, st: 1 }, kran = (x, d) => ({ type: 'kran', x, d, st: 1 });
  const ok = (...p) => !!pruefeBurg({ k: 'bau', parts: [k, w, ...p] });
  assert.equal(ok(kran(1, 1)), true); assert.equal(ok(kran(2, 3)), false, 'auf dem Kern'); assert.equal(ok(kran(6, 3)), false, 'über den Rand'); assert.equal(ok(kran(0, 0), kran(4, 5)), false, 'zweimal'); assert.equal(ok({ ...kran(1, 1), type: 'mecha' }), false);
  const b = new Battle([k, kran(0, 0), { type: 'huhn', x: 5, d: 5, st: 1 }], { core: kernHp(1), mul: 1, parts: [{ ...k }] }); b.units[0][2].hp = 0;
  for (let i = 0; i < 600; i++) b.step(1 / 60); assert.ok(b.units[0][2].hp > 0, 'Kran stellt Zerstörtes wieder auf');
});

test('Turnier: die Festung der Vorwoche bleibt für die Wertung stehen', async () => {
  const [a, b] = await paar(), echt = Date.now, tag = 864e5, { woche, vorwoche, turnierKampf } = globalThis.Regeln;
  assert.equal(woche(Date.UTC(2026, 11, 27, 22, 30)), '2026-12-21'); assert.equal(woche(Date.UTC(2026, 11, 27, 23, 30)), '2026-12-28', 'Montag beginnt um Mitternacht in Berlin'); assert.equal(vorwoche('2026-12-28'), '2026-12-21');
  try {
    let t = Date.UTC(2027, 5, 9, 12); Date.now = () => t; // ein Mittwoch
    await b.ruf('stand', { burg: burg(1) }); const eins = (await a.ruf('stand')).freunde[0]; assert.equal(eins.vor, null);
    t += tag; await b.ruf('stand', { burg: burg(2) }); const zwei = (await a.ruf('stand')).freunde[0]; assert.equal(zwei.vor, null, 'gleiche Woche, es zählt nur die neue');
    t += 5 * tag; await b.ruf('stand', { burg: burg(3) }); t += 1000; await b.ruf('stand', { burg: burg(4) });
    const drei = await a.ruf('stand'); assert.equal(drei.freunde[0].vor.z, zwei.burg.z); assert.equal(drei.freunde[0].burg.parts[0].x, 4); assert.deepEqual(drei.mein, { burg: null, vor: null });
    assert.equal((await b.ruf('stand')).mein.vor.z, zwei.burg.z);
  } finally { Date.now = echt; }
  const lauf = () => { const k = turnierKampf(burg(1), burg(5), 'x'); while (!k.over) k.step(1 / 60); return [k.over, k.t, k.core(0).hp, k.core(1).hp]; };
  assert.deepEqual(lauf(), lauf());
});

test('Optionen für Kinder werden gekennzeichnet, wachsende Insel gilt nicht im Duell', async () => {
  const [a, b] = await paar();
  await a.ruf('stand', { top: [{ ...reise(500), h: 3 }, { ...reise(400), h: 'x' }] }); const t = (await b.ruf('stand')).freunde[0].top;
  assert.equal(t[0].h, 3); assert.equal(t[1].h, undefined);
  assert.equal(globalThis.Regeln.pruefeBurg({ k: 'bau', parts: [...burg().parts, { type: 'holz', x: 3, d: 7, st: 1 }] }), null);
  const { WUCHS, feldNr } = globalThis.Regeln; assert.equal(new Set(WUCHS.map(f => feldNr(...f))).size, 80); assert.ok(WUCHS.every(([x, d]) => d >= 0 && (x < 0 || x > 6 || d > 6)));
});
