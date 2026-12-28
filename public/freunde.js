// Freunde und Bestenliste mit eigenem Server (netlify/functions/api.mjs).
// Namen für Freunde bleiben auf diesem Gerät, der Server kennt nur Codes und Ergebnisse.
{
const { KLASSEN, LEVELS, LEVEL_MAX, HAERTE_MAX, tagHeute, pruefeBurg, woche, vorwoche, turnierKampf } = Regeln;
const KEY = 'festungs-schlacht-freunde', NAME_MAX = 14;
const STATUS = ['in', 'out', 'ok'];
let d = { id: '', sk: '', code: '', namen: {}, freunde: [], oben: {}, burg: null, gesehen: {}, mein: null, stand: 0, spiele: {}, pokale: [], gewertet: '' };
try { d = { ...d, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* neu anfangen */ }
const merke = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ohne Speicher spielbar */ } };
let zuletzt = 0, laeuft = null, fehler = '', offen = null, meldung = '', schlecht = false, sicher = null, tab = 'beste';

const zahl = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
const reise = e => ({ k: KLASSEN[e?.k] ? e.k : 'bau', l: zahl(e?.l, LEVEL_MAX), p: zahl(e?.p, 1e6), r: zahl(e?.r, HAERTE_MAX), h: zahl(e?.h, 3) });
const duelle = x => ({ n: zahl(x?.n, 1e6), s: zahl(x?.s, 1e6), z: Number(x?.z) || 0 });
const fest = b => { const g = pruefeBurg(b); return g && { ...g, z: Number(b.z) || 0 }; };
const nameVon = f => d.namen[f.id] || f.code;
function nenne(id, n) { n = String(n || '').trim().slice(0, NAME_MAX); if (n) d.namen[id] = n; else delete d.namen[id]; merke(); }
const meine = () => Profil.liste();   // profil.js liefert die eigenen zehn besten Reisen
const freunde = st => d.freunde.filter(f => f.st === st);

// ---------- Server ----------
async function ruf(a, mehr) {
  if (!d.id) { const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join(''); d.id = hex(16); d.sk = hex(32); merke(); }
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, id: d.id, sk: d.sk, ...mehr }) });
    const j = await r.json().catch(() => null);
    if (r.ok && j) return j;
    return { status: r.status, err: j?.err || (r.status === 404 || r.status === 405 ? 'Auf dieser Internetadresse fehlt der Freunde-Server. Bitte die Anleitung (README) ansehen.' : r.status === 429 ? 'Gerade ist viel los. Probiere es gleich noch einmal.' : 'Der Server antwortet gerade nicht. Probiere es gleich noch einmal.') };
  } catch { return { err: 'Du bist gerade nicht mit dem Internet verbunden.' }; }
}
// Erst wer „Freunde“ öffnet, wird beim Server angemeldet. Vorher verlässt nichts das Gerät.
function abgleich(anmelden) {
  if (!d.code && !anmelden) return Promise.resolve();
  return laeuft ||= (async () => {
    zuletzt = Date.now();
    if (!d.code) { const r = await ruf('reg'); if (r.err) { fehler = r.err; return; } d.code = r.code; merke(); }
    const t = tagHeute(), tag = Profil.tagesLauf(t), alles = { top: meine().map(({ k, l, p, z, r, h }) => ({ k, l, p, z, r, h })), tag: tag && { t, k: tag.k, l: tag.l, p: tag.p, r: tag.r }, burg: d.burg };
    const neu = Object.keys(alles).filter(k => alles[k] && JSON.stringify(alles[k]) !== d.oben[k]), stand = Object.fromEntries(neu.map(k => [k, JSON.stringify(alles[k])]));
    let r = await ruf('stand', Object.fromEntries(neu.map(k => [k, alles[k]])));
    if (r.status === 401) { d.code = ''; const n = await ruf('reg'); if (!n.err) { d.code = n.code; r = await ruf('stand', alles); } } // Speicher auf dem Server wurde geleert
    if (r.err) { fehler = r.err; return; }
    fehler = ''; Object.assign(d.oben, stand); d.code = r.code; d.mein = { burg: fest(r.mein?.burg), vor: fest(r.mein?.vor) }; d.stand = Date.now();
    d.freunde = (Array.isArray(r.freunde) ? r.freunde : []).filter(f => f && STATUS.includes(f.st)).map(f => ({ id: String(f.id), code: String(f.code), st: f.st, top: (Array.isArray(f.top) ? f.top : []).slice(0, 10).map(reise),
      tag: f.tag ? { ...reise(f.tag), t: String(f.tag.t) } : null, burg: fest(f.burg), vor: fest(f.vor), ich: duelle(f.ich), er: duelle(f.er) }));
    merke();
  })().finally(() => { laeuft = null; });
}
async function frisch(anmelden) { await abgleich(anmelden); marke(); if (offen) offen(); }

// ---------- Oberfläche ----------
const UI = () => Spiel.oberflaeche, $ = id => document.getElementById(id);
const neueAngriffe = f => Math.max(0, f.er.n - (d.gesehen[f.id] || 0));
const anzahl = () => { const n = freunde('in').length + freunde('ok').filter(neueAngriffe).length; return n ? `<b class="marke" aria-label="${n} Neuigkeiten">${n}</b>` : ''; };
const marke = () => { const b = $('freunde'); if (b) b.innerHTML = 'Freunde' + anzahl(); const m = $('modi'); if (m && pokalWartet() && !m.innerHTML.includes('Pokal')) m.insertAdjacentHTML('beforeend', '<b class="marke">Pokal!</b>'); };
// Neu zeichnen, ohne dass Getipptes, Cursor und Blätterstand verloren gehen. Unverändertes bleibt stehen.
let letztes = '';
function zeichne(html, verdrahte) {
  if (html === letztes && $('decke').querySelector('[data-freunde]')) return;
  const decke = $('decke'), da = decke.querySelector('[data-freunde]'), y = decke.scrollTop, alt = {}, fokus = document.activeElement?.id;
  if (da) decke.querySelectorAll('input[id]').forEach(i => { alt[i.id] = [i.value, i.selectionStart, i.selectionEnd]; });
  letztes = html; UI().blatt(`<div data-freunde>${html}</div>`);
  for (const [id, [v, a, b]] of Object.entries(alt)) { const i = $(id); if (i) { i.value = v; if (fokus === id) { i.focus({ preventScroll: true }); i.setSelectionRange(a, b); } } }
  if (da) decke.scrollTop = y;
  verdrahte();
}
function gelesen() { for (const f of freunde('ok')) d.gesehen[f.id] = f.er.n; merke(); }
function zu(danach) { offen = null; letztes = ''; sicher = null; danach(); }
function sage(t, s) { meldung = t; schlecht = !!s; offen?.(); }
const klasseText = e => `${KLASSEN[e.k].name}, ${e.l > LEVELS ? `endlos bis Level ${e.l}` : e.l >= LEVELS ? 'alle 30 Level' : `Level ${e.l} geschafft`}`;

function freundeSheet() {
  meldung = ''; schlecht = false; letztes = ''; offen = zeigFreunde; zeigFreunde(); frisch(true);
}
function duellText(f) {
  const { esc } = UI(), neu = neueAngriffe(f), mal = n => n === 1 ? 'einmal' : `${n}-mal`;
  if (!f.burg && !f.er.n) return '<p class="duellzeile">Noch keine Duell-Festung</p>';
  return `<p class="duellzeile">${neu ? `<b class="marke">Neu</b> ${esc(nameVon(f))} hat dich ${mal(neu)} angegriffen.<br>` : ''}Besiegte Festungen: du ${f.ich.s}, ${esc(nameVon(f))} ${f.er.s}${f.burg && f.ich.z === f.burg.z ? '<br>Die aktuelle Festung hast du schon besiegt.' : ''}</p>`;
}
function zeigFreunde() {
  const { esc, icon, titel, S, duell } = UI(), an = freunde('in'), ja = freunde('ok'), raus = freunde('out');
  const feld = (f, mehr) => `<input id="n-${esc(f.id)}" maxlength="${NAME_MAX}" autocomplete="off" aria-label="Name für ${esc(f.code)}" placeholder="Name eingeben" ${mehr || ''}>`;
  const knopf = (a, f, t, frage) => `<button data-a="${a}" data-f="${esc(f.id)}">${frage && sicher === a + f.id ? 'Sicher?' : t}</button>`;
  zeichne(`<h2>Freunde</h2>
    <div class="mein-code">Dein Freundescode<b id="code">${esc(d.code || '…')}</b><div class="reihe"><button id="teilen" ${d.code ? '' : 'disabled'}>${navigator.share ? 'Teilen' : 'Kopieren'}</button></div></div>
    <p>Tausche Codes mit deinen Freunden. Dann seht ihr gegenseitig eure Ergebnisse und könnt eure Festungen angreifen.</p>
    <button id="burg" class="breit">${d.burg ? 'Meine Duell-Festung umbauen' : 'Duell-Festung bauen'}</button>
    ${an.length ? `<h3>Neue Anfragen</h3>${an.map(f => `<div class="freund anfrage"><p><b>${esc(f.code)}</b><br>möchte mit dir befreundet sein. Wer ist das?</p>${feld(f)}<div class="reihe">${knopf('acc', f, 'Annehmen')}${knopf('rm', f, 'Ablehnen')}${knopf('blk', f, 'Blockieren', 1)}</div></div>`).join('')}` : ''}
    <h3>Deine Freunde</h3>
    ${ja.map(f => `<div class="freund"><div class="kopf">${f.top[0] ? icon('k:' + KLASSEN[f.top[0].k].hut) : ''}<p><b>${esc(nameVon(f))}</b><br>${f.top[0] ? `${f.top[0].p.toLocaleString('de-DE')} Punkte (${klasseText(f.top[0])})` : 'Noch keine Reise beendet'}</p></div>${duellText(f)}
      ${sicher === 'name' + f.id ? `${feld(f)}<div class="reihe">${knopf('nenne', f, 'Speichern')}</div>` : `<div class="reihe">${f.burg ? knopf('duell', f, 'Angreifen!') : ''}${knopf('name', f, 'Umbenennen')}${knopf('rm', f, 'Entfernen', 1)}${knopf('blk', f, 'Blockieren', 1)}</div>`}</div>`).join('')}
    ${raus.map(f => `<div class="freund"><p><b>${esc(nameVon(f))}</b><br>Wartet auf Antwort (${esc(f.code)})</p><div class="reihe">${knopf('rm', f, 'Zurückziehen', 1)}</div></div>`).join('')}
    ${ja.length + raus.length ? '' : '<p>Noch keine Freunde eingetragen.</p>'}
    <h3>Freund hinzufügen</h3>
    <div class="neu-freund"><label>Code<input id="fcode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BLAU-TIGER-47"></label><label>Name<input id="fname" maxlength="${NAME_MAX}" autocomplete="off" placeholder="Wie heißt er oder sie?"></label><button id="dazu" class="gross">Anfrage schicken</button></div>
    <p class="fmeldung ${schlecht || (!meldung && fehler) ? 'schlecht' : ''}" role="status">${esc(meldung || fehler)}</p>
    <details class="privat"><summary>Was wird gespeichert?</summary>Auf dem Server liegen nur eine zufällige Gerätenummer, dein Freundescode, wer mit wem befreundet ist, deine zehn besten Reisen und die Reise des Tages (Klasse, Level, Punkte, Zeitpunkt, benutzte Optionen), deine Duell-Festung (für das Turnier auch die aus der Vorwoche) und wie deine Duelle ausgingen. Namen bleiben auf diesem Gerät. Das alles sehen nur angenommene Freunde.</details>
    <button class="gross" id="ok">Zurück</button>`, () => {
    $('ok').onclick = () => { gelesen(); zu(titel); };
    $('burg').onclick = () => { gelesen(); zu(() => duell()); };
    $('teilen').onclick = async () => {
      const text = `Spiel mit mir Festungs-Schlacht! Mein Freundescode: ${d.code}`;
      try { if (navigator.share) await navigator.share({ text, url: location.origin }); else { await navigator.clipboard.writeText(d.code); sage('Code kopiert.'); } } catch (e) { if (e.name !== 'AbortError') sage('Schreib den Code bitte ab: ' + d.code); }
    };
    $('fcode').oninput = e => { const v = e.target.value.toUpperCase().replace(/Ü/g, 'UE').replace(/Ö/g, 'OE').replace(/[\s–]+/g, '-').replace(/[^A-Z0-9-]/g, ''); if (v !== e.target.value) e.target.value = v; };
    $('fcode').onkeydown = e => { if (e.key === 'Enter') $('fname').focus(); };
    $('fname').onkeydown = e => { if (e.key === 'Enter') $('dazu').click(); };
    $('dazu').onclick = async () => {
      const code = $('fcode').value.trim(), name = $('fname').value.trim();
      if (!code) { S.nein(); sage('Trage zuerst den Code ein.', 1); return $('fcode').focus(); }
      if (!name) { S.nein(); sage('Gib deinem Freund noch einen Namen.', 1); return $('fname').focus(); }
      sage('Anfrage wird geschickt …'); const r = await ruf('req', { code });
      if (r.err) { S.nein(); return sage(r.err, 1); }
      nenne(r.id, name); if ($('fcode')) $('fcode').value = $('fname').value = ''; S.schatz();
      sage(r.st === 'ok' ? `Du und ${name} seid jetzt Freunde!` : `Anfrage geschickt. Sobald ${name} sie annimmt, seid ihr Freunde.`); await laeuft; frisch();
    };
    $('decke').querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
      const { a, f: id } = b.dataset, f = d.freunde.find(x => x.id === id); if (!f) return;
      if (a === 'duell') { gelesen(); return zu(() => duell({ id, name: nameVon(f), burg: f.burg })); }
      if (a === 'name') { sicher = 'name' + id; zeigFreunde(); const i = $('n-' + id); i.value = d.namen[id] || ''; return i.focus(); }
      if (a === 'nenne') { nenne(id, $('n-' + id).value); sicher = null; return zeigFreunde(); }
      if ((a === 'blk' || (a === 'rm' && f.st !== 'in')) && sicher !== a + id) { sicher = a + id; return zeigFreunde(); }
      const name = $('n-' + id)?.value.trim();
      if (a === 'acc' && !name) { S.nein(); $('n-' + id).focus(); return sage('Gib deinem Freund zuerst einen Namen.', 1); }
      sicher = null; b.disabled = true; const r = await ruf(a, { an: id });
      if (r.err) { S.nein(); sage(r.err, 1); } else if (a === 'acc') { nenne(id, name); S.schatz(); sage(`Du und ${name} seid jetzt Freunde!`); } else { delete d.namen[id]; merke(); sage(a === 'blk' ? 'Blockiert.' : 'Entfernt.'); }
      letztes = ''; await laeuft; frisch();
    });
  });
}

function liste(neu) { offen = () => zeigListe(neu); zeigListe(neu); frisch(); }
function zeigListe(neu) {
  const { esc, titel, rang, hilfeText } = UI(), ja = freunde('ok'), ich = meine().map(e => ({ ...e, ich: 1 }));
  const andere = ja.map(f => f.top.map(e => ({ ...e, n: nameVon(f) })));
  const beste = !!ja.length && tab === 'beste';
  const l = (beste ? [ich[0], ...andere.map(t => t[0])].filter(Boolean) : [...ich, ...andere.flat()]).sort((a, b) => b.p - a.p).slice(0, beste ? 50 : 20);
  const leer = beste ? ja.filter(f => !f.top.length) : [];
  zeichne(`<h2>Bestenliste</h2>
    ${ja.length ? `<div class="wahl2"><button id="tbeste" class="${beste ? 'an' : ''}" aria-pressed="${beste}">Beste Reise von jedem</button><button id="talle" class="${beste ? '' : 'an'}" aria-pressed="${!beste}">Alle Reisen</button></div>` : ''}
    ${l.length ? `<ol class="best">${l.map((e, i) => rang(e, i, neu)).join('')}</ol>${hilfeText(l)}` : '<p>Noch leer. Deine erste Reise landet hier!</p>'}
    ${leer.length ? `<p>Noch ohne Ergebnis: ${leer.map(f => esc(nameVon(f))).join(', ')}</p>` : ''}
    ${fehler && ja.length ? `<p class="fmeldung schlecht">${esc(fehler)} Du siehst den letzten Stand.</p>` : ''}
    ${ja.length ? '' : '<p>Füge Freunde hinzu, dann stehen ihre Ergebnisse auch hier.</p>'}
    <div class="reihe"><button class="gross" id="ok">Zurück</button><button id="zufreunden">Freunde${anzahl()}</button></div>`, () => {
    $('ok').onclick = () => zu(titel); $('zufreunden').onclick = () => { letztes = ''; freundeSheet(); };
    if ($('tbeste')) { $('tbeste').onclick = () => { tab = 'beste'; zeigListe(neu); }; $('talle').onclick = () => { tab = 'alle'; zeigListe(neu); }; }
  });
}

// ---------- Turnier ----------
// Jede Woche jeder gegen jeden, einmal vorn und einmal hinten. Jedes Gerät rechnet die Kämpfe selbst aus:
// Gleiche Festungen und gleiche Woche ergeben überall denselben Kampf, deshalb muss der Server nichts rechnen.
const PLAETZE = 12, POKAL = ['', 'Goldpokal', 'Silberpokal', 'Bronzepokal'];
const imFeld = (x, w) => [x?.burg, x?.vor].find(b => b && woche(b.z) <= w); // die Festung, die in dieser Woche zuletzt galt
const teilnehmer = w => [{ id: d.id, name: 'Du', burg: imFeld(d.mein, w) }, ...freunde('ok').map(f => ({ id: f.id, name: nameVon(f), burg: imFeld(f, w) }))].filter(t => t.burg).slice(0, PLAETZE);
const kampfText = (w, a, b) => `${w}/${a.id}.${a.burg.z}/${b.id}.${b.burg.z}`;
const paarungen = T => T.flatMap(a => T.filter(b => b !== a).map(b => [a, b]));
const dabei = T => T.length > 1 && T[0].id === d.id;
const pokalWartet = () => { const w = woche(); return !!d.code && woche(d.stand) === w && d.gewertet !== vorwoche(w) && dabei(teilnehmer(vorwoche(w))); };
let rechnung = 0;
async function rechne(w, T, sage) { // in kleinen Häppchen, damit nichts ruckelt; Ergebnis = Restleben des Kerns, minus heißt b gewinnt
  const nr = ++rechnung, offenK = paarungen(T).filter(([a, b]) => !(kampfText(w, a, b) in d.spiele)); let n = offenK.length;
  for (const [a, b] of offenK) {
    const text = kampfText(w, a, b), k = turnierKampf(a.burg, b.burg, text); sage(n--);
    while (!k.over) { const t = performance.now(); while (!k.over && performance.now() - t < 14) k.step(1 / 60); await new Promise(r => setTimeout(r)); if (nr !== rechnung) return false; }
    const i = k.over === 'sieg' ? 0 : 1; d.spiele[text] = (i ? -1 : 1) * Math.max(.001, Math.round(1000 * k.core(i).hp / k.core(i).max) / 1000);
  }
  if (offenK.length) { const da = woche(); for (const t in d.spiele) if (!t.startsWith(da) && !t.startsWith(vorwoche(da))) delete d.spiele[t]; merke(); }
  return true;
}
function tabelle(w, T) {
  const Z = new Map(T.map(t => [t, { t, s: 0, n: 0, rest: 0 }]));
  for (const [a, b] of paarungen(T)) { const e = d.spiele[kampfText(w, a, b)]; if (e === undefined) continue; Z.get(a).n++; Z.get(b).n++; const g = Z.get(e > 0 ? a : b); g.s++; g.rest += Math.abs(e); }
  return [...Z.values()].sort((a, b) => b.s - a.s || b.rest - a.rest || (a.t.id < b.t.id ? -1 : 1));
}
const zeilen = (L, knopf) => { const { esc, icon } = UI(); return `<ol class="best turnier">${L.map((z, i) => `<li class="${z.t.id === d.id ? 'ich' : ''}"><${knopf ? `button data-n="${esc(z.t.id)}"` : 'div'}><span>${i + 1}</span>${icon(i < 3 ? 'pokal:' + (i + 1) : 'k:' + KLASSEN[z.t.burg.k].hut)}<p><b>${esc(z.t.name)}</b><br>${KLASSEN[z.t.burg.k].name}</p><strong>${z.s} ${z.s === 1 ? 'Sieg' : 'Siege'}</strong></${knopf ? 'button' : 'div'}></li>`).join('')}</ol>`; };
function turnier() { meldung = ''; letztes = ''; sieger = null; offen = zeigTurnier; zeigTurnier(); frisch(); }
let laeuftT = false, sieger = null; // sieger = Wertung der letzten Woche, die gerade gefeiert wird
async function zeigTurnier() {
  const { titel, duell, modiSheet, S, esc, icon } = UI(), w = woche(), alt = vorwoche(w), T = teilnehmer(w), voll = !paarungen(T).some(([a, b]) => !(kampfText(w, a, b) in d.spiele));
  const zurueck = '<button id="ok" class="gross">Zurück</button>', wartet = pokalWartet();
  const heim = () => { rechnung++; zu(modiSheet); }, bauen = () => { rechnung++; zu(() => duell()); };
  if (sieger) return;
  if (!d.code || !d.mein?.burg && !d.burg || T.length < 2) {
    const ohne = !freunde('ok').length, grund = ohne ? 'Für das Turnier brauchst du mindestens einen Freund im Spiel. Tauscht zuerst eure Freundescodes.' : !d.burg ? 'Baue zuerst deine Duell-Festung. Dann bist du automatisch dabei.' : 'Sobald ein Freund auch eine Duell-Festung gebaut hat, geht es los!';
    return zeichne(`<h2>Turnier</h2>${icon('pokal:1')}<p>Jede Woche kämpfen eure Duell-Festungen gegeneinander. Wer die meisten Kämpfe gewinnt, bekommt den Goldpokal.</p><p><b>${grund}</b></p>${fehler ? `<p class="fmeldung schlecht">${esc(fehler)}</p>` : ''}${pokale()}<div class="reihe">${ohne ? '<button class="gross" id="zuf">Zu den Freunden</button>' : d.burg ? '' : '<button class="gross" id="burg">Festung bauen</button>'}<button id="ok">Zurück</button></div>`, () => {
      $('ok').onclick = heim; if ($('zuf')) $('zuf').onclick = () => { letztes = ''; freundeSheet(); }; if ($('burg')) $('burg').onclick = bauen;
    });
  }
  const L = tabelle(w, T);
  zeichne(`<h2>Turnier</h2><p>Jeder kämpft zweimal gegen jeden. Bis Sonntagabend kannst du deine Festung noch verbessern, am Montag gibt es Pokale.</p>
    ${voll && !wartet ? `${zeilen(L, 1)}<p>Tippe auf einen Namen, dann kannst du die Kämpfe anschauen.</p>` : '<p class="rechnet" role="status"><b>Die Festungen kämpfen gerade …</b><br><span id="rest"></span></p>'}
    ${fehler ? `<p class="fmeldung schlecht">${esc(fehler)} Du siehst den letzten Stand.</p>` : ''}${pokale()}<button id="burg" class="breit">Meine Duell-Festung umbauen</button><br>${zurueck}`, () => {
    $('ok').onclick = heim; $('burg').onclick = bauen; $('decke').querySelectorAll('[data-n]').forEach(b => b.onclick = () => zeigKaempfe(w, T, b.dataset.n));
  });
  if (laeuftT) return; laeuftT = true;
  try {
    const rest = n => { if ($('rest')) $('rest').textContent = `Noch ${n} ${n === 1 ? 'Kampf' : 'Kämpfe'}`; };
    if (wartet) { // zuerst die letzte Woche werten
      const A = teilnehmer(alt); if (await rechne(alt, A, rest)) {
      const E = tabelle(alt, A), p = E.findIndex(z => z.t.id === d.id) + 1; d.gewertet = alt; if (p < 4) d.pokale.push({ w: alt, p, n: E.length }); merke();
      sieger = E; letztes = ''; S.sieg();
      zeichne(`<h2>${p === 1 ? 'Du hast gewonnen!' : 'Das Turnier ist vorbei!'}</h2>${p < 4 ? `<div class="preis">${icon('pokal:' + p)}</div><p>Platz ${p} von ${E.length}. Du bekommst den <b>${POKAL[p]}</b>!</p>` : `<p>Du bist auf Platz ${p} von ${E.length}. Diese Woche geht es weiter!</p>`}${zeilen(E)}<button class="gross" id="ok">Zum neuen Turnier</button>`, () => { $('ok').onclick = turnier; });
      }
    } else if (!voll) await rechne(w, T, rest);
  } finally { laeuftT = false; }
  if ((wartet || !voll) && !sieger && offen === zeigTurnier) { letztes = ''; zeigTurnier(); }
}
function pokale() { const { icon } = UI(), n = [1, 2, 3].map(p => d.pokale.filter(x => x.p === p).length); return d.pokale.length ? `<div class="pokale" aria-label="Deine Pokale">${n.map((x, i) => x ? `<span>${icon('pokal:' + (i + 1))}<b>${x}×</b></span>` : '').join('')}</div>` : ''; }
function zeigKaempfe(w, T, id) {
  const { esc, schau } = UI(), ich = T.find(t => t.id === id); if (!ich) return;
  const L = paarungen(T).filter(p => p.includes(ich)).sort(([a, b], [e, f]) => T.indexOf(a === ich ? b : a) - T.indexOf(e === ich ? f : e));
  offen = () => {}; letztes = ''; // ein Abgleich im Hintergrund wirft hier niemanden hinaus
  zeichne(`<h2>${ich.id === d.id ? 'Deine Kämpfe' : `Kämpfe von ${esc(ich.name)}`}</h2><p>Der grüne Name hat gewonnen.</p>${L.map(([a, b], i) => { const e = d.spiele[kampfText(w, a, b)]; return `<div class="freund kampfzeile"><p><b class="${e > 0 ? 'sieg' : ''}">${esc(a.name)}</b> gegen <b class="${e > 0 ? '' : 'sieg'}">${esc(b.name)}</b></p><button data-i="${i}">Anschauen</button></div>`; }).join('')}<button class="gross" id="ok">Zurück</button>`, () => {
    $('ok').onclick = turnier;
    $('decke').querySelectorAll('[data-i]').forEach(k => k.onclick = () => { const [a, b] = L[k.dataset.i], ruf = t => ({ name: t.name, burg: t.burg }); zu(() => schau(ruf(a), ruf(b), kampfText(w, a, b), () => { letztes = ''; zeigKaempfe(w, T, id); })); });
  });
}

// Reise des Tages: Ergebnisse der Freunde kommen in dieselbe Liste
const eigeneTage = Profil.tagesliste;
Profil.tagesliste = t => [...eigeneTage.call(Profil, t), ...freunde('ok').filter(f => f.tag?.t === t).map(f => ({ ...f.tag, n: nameVon(f) }))].sort((a, b) => b.p - a.p);
Profil.ladeListe = async () => { await abgleich(); };
// Duelle: Festung ablegen und Ergebnis melden. Ohne Netz geht das Ergebnis verloren, die Festung nicht.
function burg(b) { if (JSON.stringify(b) !== JSON.stringify(d.burg)) { d.burg = b; merke(); setTimeout(async () => { await laeuft; frisch(true); }); } }
const stil = s => { if (d.burg) burg({ ...d.burg, stil: s }); };
async function melde(f, sieg) {
  const r = await ruf('duell', { an: f.id, z: f.burg.z, sieg }), da = d.freunde.find(x => x.id === f.id); if (!r.err && da) { da.ich = duelle(r); merke(); if (offen) offen(); }
}

// Fertige Reisen gehen gleich an die Freunde; sonst wird nur nachgesehen, solange niemand baut oder kämpft.
const eintragen = Profil.neuerLauf;
Profil.neuerLauf = function (l) { const id = eintragen.call(this, l); setTimeout(async () => { await laeuft; frisch(); }); return id; };
setInterval(() => { if (!document.hidden && (offen || Spiel.phase === 'start') && Date.now() - zuletzt > (offen ? 15e3 : 90e3)) frisch(); }, 5e3);
addEventListener('online', () => frisch());
addEventListener('load', () => { frisch(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* spielt auch ohne */ }); });
globalThis.Freunde = { turnier, pokalWartet, anzahl, sheet: freundeSheet, liste, burg, melde, stil };
}
