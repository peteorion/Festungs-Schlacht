// Spielregeln und Kampfsimulation, ohne Grafik. Läuft auch in Node (für die Balance-Tests).
// Koordinaten: x = Bahn 0..N-1, d = Tiefe 0..N-1 (0 = vorderste Reihe, dem Gegner zugewandt).
(() => {
const N = 7;            // Felder je Inselseite
const LEVELS = 30;      // 6 Welten mit je 4 Stationen und einem Boss
const LEVEL_MAX = 200;  // Obergrenze für gespeicherte Ergebnisse aus dem Endlos-Modus
const TYPES = {
  kern:    { name: 'Kristallkern', hp: 360, mat: 'kristall', text: 'Ist er kaputt, ist der Kampf verloren. Schütze ihn!' },
  holz:    { name: 'Holzmauer', cost: 10, hp: 70, mat: 'holz', wall: 1, text: 'Billig, hält Schüsse in ihrer Bahn auf. Brennt leicht.' },
  stein:   { name: 'Steinmauer', cost: 22, hp: 130, mat: 'stein', wall: 1, text: 'Sehr stabil. Feuer macht ihr kaum etwas aus.' },
  kanone:  { name: 'Kartoffel-Kanone', cost: 30, hp: 60, mat: 'metall', dmg: 16, cd: 2.2, fly: .65, aim: 'bahn', text: 'Schießt geradeaus und trifft das Vorderste in ihrer Bahn.' },
  chili:   { name: 'Chili-Spucker', cost: 35, hp: 50, mat: 'pflanze', dmg: 9, cd: 2, fly: .7, aim: 'bahn', fire: 1, text: 'Spuckt Feuer geradeaus. Doppelter Schaden an Holz, halber an Stein.' },
  wasser:  { name: 'Wasser-Schleuder', cost: 32, hp: 60, mat: 'holz', dmg: 10, cd: 2.6, fly: 1, aim: 'wasser', text: 'Zielt auf Chili-Spucker und setzt sie außer Gefecht. Löscht Brände auf deiner Insel.' },
  windrad: { name: 'Turbo-Windrad', cost: 25, hp: 50, mat: 'holz', near: 1, text: 'Waffen direkt daneben schießen 35 % schneller.' },
  blase:   { name: 'Blasen-Maschine', cost: 30, hp: 55, mat: 'metall', near: 1, text: 'Hüllt sich und alles direkt daneben alle 7 Sekunden in Schutzblasen.' },
  huhn:    { name: 'Hühner-Katapult', cost: 45, hp: 60, mat: 'holz', dmg: 15, cd: 3.4, fly: 1.25, aim: 'bogen', splash: .5, text: 'Hühner fliegen über Mauern und treffen auch die Nachbarfelder.' },
  bienen:  { name: 'Bienenkorb', cost: 40, hp: 55, mat: 'holz', dmg: 6, cd: 3, fly: 1.3, aim: 'schwarm', text: 'Schickt drei Bienen los. Sie fliegen über Mauern und durch Schutzblasen.' },
  schnee:  { name: 'Schneeball-Werfer', cost: 34, hp: 70, mat: 'stein', dmg: 11, cd: 2.4, fly: .75, aim: 'bahn', frost: 3, text: 'Schießt geradeaus. Getroffene Waffen schießen 3 Sekunden nur halb so schnell.' },
  torte:   { name: 'Torten-Mörser', cost: 42, hp: 60, mat: 'metall', dmg: 17, cd: 3.2, fly: 1.2, aim: 'mauer', splash: .4, text: 'Wirft Torten auf Mauern. Doppelter Schaden an Mauern.' },
  robo:    { name: 'Reparatur-Roboter', cost: 38, hp: 70, mat: 'metall', near: 1, text: 'Repariert sich und alles direkt daneben alle 3 Sekunden.' },
  magnet:  { name: 'Magnet-Turm', cost: 34, hp: 135, mat: 'metall', text: 'Zieht gerade Schüsse aus seiner und den beiden Nachbarbahnen auf sich.' },
  stachel: { name: 'Kaktus-Igel', cost: 26, hp: 95, mat: 'pflanze', wall: 1, text: 'Mauer mit Stacheln. Wer sie gerade beschießt, bekommt ein Drittel des Schadens zurück.' },
  trampolin: { name: 'Trampolin', cost: 30, hp: 75, mat: 'holz', near: 1, text: 'Schleudert alle 4 Sekunden ein fliegendes Geschoss zurück, das auf ihm oder direkt daneben landet.' },
  esel:    { name: 'Goldesel', cost: 40, hp: 60, mat: 'holz', text: 'Überlebt er einen gewonnenen Kampf, bringt er dir 12 Gold, verbessert noch mehr.' },
  // Bauwerke der Klassen
  dreier:  { name: 'Drillings-Kanone', cost: 46, hp: 65, mat: 'metall', klasse: 'pirat', dmg: 11.5, cd: 2.5, fly: .7, aim: 'bahn', text: 'Schießt geradeaus in drei Bahnen zugleich.' },
  papagei: { name: 'Papageien-Nest', cost: 38, hp: 55, mat: 'holz', klasse: 'pirat', dmg: 9, cd: 2.8, fly: 1.1, aim: 'waffe', text: 'Papageien fliegen auf Waffen und lenken sie anderthalb Sekunden ab.' },
  zauber:  { name: 'Zauberturm', cost: 46, hp: 55, mat: 'stein', klasse: 'zauber', dmg: 11, cd: 2.5, fly: .4, aim: 'bahn', text: 'Funken treffen das Vorderste in der Bahn und springen auf zwei Bauteile daneben über.' },
  kugel:   { name: 'Kristallkugel', cost: 32, hp: 50, mat: 'kristall', klasse: 'zauber', near: 1, text: 'Waffen direkt daneben machen 30 % mehr Schaden.' },
  laser:   { name: 'Laser-Lupe', cost: 50, hp: 55, mat: 'metall', klasse: 'erfinder', dmg: 9, cd: 2.8, fly: .2, aim: 'bahn', text: 'Der Strahl geht durch die ganze Bahn und trifft alles darin.' },
  drohne:  { name: 'Drohnen-Hangar', cost: 42, hp: 60, mat: 'metall', klasse: 'erfinder', dmg: 9, cd: 2.6, fly: 1.1, aim: 'schwach', text: 'Zwei Drohnen fliegen über Mauern zum schwächsten Bauteil.' },
  // Wahrzeichen: eins je Klasse, belegt 2 mal 2 Felder (x und d sind die kleinste Bahn und Tiefe) und steht nur einmal auf der Insel
  kran:    { name: 'Mega-Kran', cost: 170, hp: 300, mat: 'metall', klasse: 'bau', gross: 1, text: 'Repariert alle 3 Sekunden die drei kaputtesten Gebäude. Alle 9 Sekunden stellt er ein zerstörtes wieder auf.' },
  galeone: { name: 'Piratenschiff', cost: 170, hp: 270, mat: 'holz', klasse: 'pirat', gross: 1, dmg: 19, cd: 3.6, fly: .8, aim: 'bahn', text: 'Feuert Breitseiten geradeaus in vier Bahnen, jedes Mal zwei Salven.' },
  sternwarte: { name: 'Sternenturm', cost: 170, hp: 260, mat: 'stein', klasse: 'zauber', gross: 1, dmg: 74, cd: 4.6, fly: 1.2, aim: 'stark', text: 'Lädt sich auf und lässt drei Sterne auf die stärksten Gebäude stürzen.' },
  mecha:   { name: 'Riesenroboter', cost: 170, hp: 320, mat: 'metall', klasse: 'erfinder', gross: 1, dmg: 70, cd: 3.2, fly: .7, aim: 'bahn', text: 'Schlägt mit zwei Raketenfäusten zu. Wird er zerstört, steht er einmal wieder auf.' },
};
const GROSS_LEVEL = 10; // ab dem Sieg in diesem Level tauchen Wahrzeichen als Karte auf
const wahrzeichen = klasse => PARTS.find(t => TYPES[t].gross && TYPES[t].klasse === klasse);
// Felder eines Bauteils, seine Mitte und ob es ein Feld bedeckt
const breite = p => TYPES[p.type]?.gross ? 2 : 1;
const mitte = p => ({ x: p.x + (breite(p) - 1) / 2, d: p.d + (breite(p) - 1) / 2 });
const felder = p => breite(p) === 1 ? [[p.x, p.d]] : [[p.x, p.d], [p.x + 1, p.d], [p.x, p.d + 1], [p.x + 1, p.d + 1]];
const bahnAbstand = (p, x) => Math.max(0, p.x - x, x - p.x - breite(p) + 1);
// Wachsende Insel: neue Felder legen sich in Ringen hinten und an den Seiten an, vorn bleibt die Kante zum Gegner.
// Felder neben den Bahnen (x < 0 oder x >= N) gehören im Kampf zur äußersten Bahn.
const WUCHS = [1, 2, 3].flatMap(r => { // je Ring erst die hintere Reihe von der Mitte aus, dann abwechselnd beide Seiten nach vorn
  const h = N - 1 + r, L = [[3, h]]; for (let i = 1; i <= 3 + r; i++) L.push([3 - i, h], [3 + i, h]);
  for (let d = h - 1; d >= 0; d--) L.push([-r, d], [N - 1 + r, d]); return L;
}).slice(0, 80);
const feldNr = (x, d) => x >= 0 && x < N ? x + d * N : 1000 * (x + 50) + d;
const grenzen = (n = 0) => WUCHS.slice(0, n).reduce((g, [x, d]) => ({ x0: Math.min(g.x0, x), x1: Math.max(g.x1, x), d1: Math.max(g.d1, d) }), { x0: 0, x1: N - 1, d1: N - 1 });
const spur = x => Math.max(0, Math.min(N - 1, x));
const PARTS = Object.keys(TYPES).filter(k => k !== 'kern');
// Erfahrungsstufe, ab der ein Bauteil ins Deck darf. Alles andere ist von Anfang an da.
const AB_STUFE = { bienen: 2, schnee: 3, magnet: 4, torte: 5, stachel: 6, robo: 7, trampolin: 8, esel: 9 };
const SAMMLUNG = PARTS.filter(t => !TYPES[t].klasse);
const DECK_MAX = 6, DECK_MIN = 4; // frei gewählte Karten, zusätzlich zu den festen der Klasse
const KLASSEN = {
  bau:      { name: 'Baumeister', hut: 'helm', start: ['holz', 'kanone', 'chili'], fest: [], off: 'riese', def: 'schild', bonus: 'Verbessern kostet 15 % weniger.' },
  pirat:    { name: 'Pirat', hut: 'schiff', start: ['holz', 'kanone', 'dreier'], fest: ['papagei'], off: 'salve', def: 'nebel', bonus: 'Startet mit 40 Gold mehr und bekommt 12 Gold extra je Sieg.' },
  zauber:   { name: 'Zauberer', hut: 'zauber', start: ['holz', 'chili', 'zauber'], fest: ['kugel'], off: 'sterne', def: 'spiegel', bonus: 'Beide Fähigkeiten wirken 15 % stärker.' },
  erfinder: { name: 'Erfinder', hut: 'brille', start: ['holz', 'kanone', 'laser'], fest: ['drohne'], off: 'satellit', def: 'notstrom', bonus: 'Alle Bauteile halten 10 % mehr aus.' },
};
const REIHENFOLGE = ['bau', 'pirat', 'zauber', 'erfinder']; // jede geschaffte Reise schaltet die nächste Klasse frei
const START_DECK = ['stein', 'huhn', 'wasser', 'windrad', 'blase'];
// Erfahrung: Stufe n -> n+1 kostet 60 * n
const stufeAus = xp => { let n = 1, rest = xp; while (rest >= 60 * n) { rest -= 60 * n; n++; } return { stufe: n, rest, bis: 60 * n }; };
const xpFuer = (level, art) => Math.round((10 + 2 * level) * (art === 'boss' ? 3 : art === 'elite' ? 1.5 : art === 'schatz' || art === 'ereignis' ? .5 : 1));
const punkteFuer = (level, art) => Math.round(100 * (1 + level / 10) * (art === 'boss' ? 4 : art === 'elite' ? 2 : art === 'schatz' || art === 'ereignis' ? .5 : 1));
const STUFEN = 3, STUFE = .4; // je Ausbaustufe +40 % Leben und Wirkung
const upCost = (type, st) => Math.round(TYPES[type].cost * (st === 1 ? 1.2 : 2));
const worth = (p, rabatt = 1) => p.type === 'kern' ? 0 : (p.gratis ? 0 : TYPES[p.type].cost) + ((p.st || 1) > 1 ? Math.round(upCost(p.type, 1) * rabatt) : 0) + ((p.st || 1) > 2 ? Math.round(upCost(p.type, 2) * rabatt) : 0);
const FAEHIG = {
  riese:     { art: 'off', name: 'Riesenhuhn', ziel: 'Wo soll das Huhn landen?', text: 'Plumpst auf dein Zielfeld. Halb kaputte Gebäude trifft es doppelt so hart.' },
  hagel:     { art: 'off', name: 'Kartoffelhagel', ziel: 'Wo sollen die Kartoffeln landen?', text: 'Acht Kartoffeln prasseln auf dein Zielfeld.' },
  wirbel:    { art: 'off', name: 'Wirbelsturm', ziel: 'Wo soll der Wirbelsturm toben?', text: 'Bringt alle Waffen im Zielfeld für vier Sekunden durcheinander.' },
  schwarm:   { art: 'off', name: 'Bienenschwarm', ziel: 'Wohin sollen die Bienen fliegen?', text: 'Neun Bienen stechen in deinem Zielfeld, auch durch Schutzblasen hindurch.' },
  feuerwerk: { art: 'off', name: 'Feuerwerk', ziel: 'Wo soll das Feuerwerk einschlagen?', text: 'Fünf Raketen setzen Bauteile in deinem Zielfeld in Brand.' },
  turbo:     { art: 'off', name: 'Turbo-Trank', text: 'Deine Waffen schießen eine Zeit lang 70 % schneller.' },
  schild:    { art: 'def', name: 'Schutzschild', ziel: 'Was soll der Schild schützen?', text: 'Extra dicke Blase für dein Zielfeld. Repariert, löscht Brände und hält 10 Sekunden.' },
  heilen:    { art: 'def', name: 'Reparatur-Trupp', ziel: 'Wo soll repariert werden?', text: 'Repariert alle Bauteile im Zielfeld und löscht Brände.' },
  zeitlupe:  { art: 'def', name: 'Zeitlupe', text: 'Der Gegner schießt eine Zeit lang nur halb so schnell.' },
  aufbau:    { art: 'def', name: 'Wiederaufbau', ziel: 'Was soll wieder aufgebaut werden?', text: 'Stellt zerstörte Bauteile im Zielfeld halb repariert wieder auf.' },
  salve:     { art: 'off', name: 'Volle Breitseite', klasse: 'pirat', text: 'Zwei Salven Kanonenkugeln auf alle Bahnen.' },
  nebel:     { art: 'def', name: 'Nebelbank', klasse: 'pirat', text: 'Eine Zeit lang geht mehr als die Hälfte aller Schüsse auf dich daneben.' },
  sterne:    { art: 'off', name: 'Sternenregen', klasse: 'zauber', ziel: 'Wo sollen die Sterne landen?', text: 'Drei Sterne stürzen auf die stärksten Bauteile in deinem Zielfeld.' },
  spiegel:   { art: 'def', name: 'Zauberspiegel', klasse: 'zauber', text: 'Wirft Schüsse eine Zeit lang auf den Schützen zurück.' },
  satellit:  { art: 'off', name: 'Satelliten-Strahl', klasse: 'erfinder', ziel: 'Welche Bahn soll der Strahl treffen?', bahn: 1, text: 'Brennt eine Bahn, die du aussuchst, von vorn bis hinten ab.' },
  notstrom:  { art: 'def', name: 'Notstrom', klasse: 'erfinder', text: 'Repariert ein wenig und legt Schutzblasen um alles.' },
};
// Fähigkeiten mit Zielwahl gehen zweimal je Kampf. Werte je Einsatz; stark wächst mit Welt und Stufe.
const KRAFT = { riese: 36, hagel: [8, 24], schwarm: [9, 17], feuerwerk: [5, 18], sterne: [3, 48], satellit: 40, wirbel: [4, 12], schild: 300, schildZeit: 10, schildHeil: .4, heilen: .6, aufbau: 4 };
const imFeld = (u, z) => bahnAbstand(u, z.x) < 2 && Math.max(0, u.d - z.d, z.d - u.d - breite(u) + 1) < 2; // 3 mal 3 Felder um z
const feldMitte = (z, g = grenzen()) => ({ x: Math.max(g.x0 + 1, Math.min(g.x1 - 1, z.x)), d: Math.max(1, Math.min(g.d1 - 1, z.d)) });
const FSTUFE = .3; // je Stufe einer Fähigkeit +30 %
const CH = { H: 'holz', S: 'stein', K: 'kanone', C: 'chili', W: 'wasser', R: 'windrad', B: 'blase', G: 'huhn', M: 'magnet', P: 'stachel', J: 'trampolin', I: 'bienen', E: 'schnee', T: 'torte', O: 'robo', X: 'kern' };

// Schätze gelten für die ganze Reise, Flüche bis zum nächsten besiegten Boss
const SCHATZ = {
  kartoffel: { name: 'Goldene Kartoffel', text: 'Kartoffel-Kanonen machen 30 % mehr Schaden.' },
  sosse:     { name: 'Superscharfe Soße', text: 'Brände auf der Gegner-Insel dauern doppelt so lange.' },
  kleber:    { name: 'Superkleber', text: 'Deine Mauern halten 35 % mehr aus.' },
  ei:        { name: 'Turbo-Ei', text: 'Hühner-Katapulte schießen 30 % schneller.' },
  herz:      { name: 'Kristallherz', text: 'Dein Kern bekommt 90 Leben mehr.' },
  schwein:   { name: 'Sparschwein', text: '25 Gold extra nach jedem Sieg.' },
  schaum:    { name: 'Zauberschaum', text: 'Jeder Kampf beginnt mit Schutzblasen für alle deine Bauteile.' },
  trommel:   { name: 'Donnertrommel', text: 'Du kannst jede Fähigkeit einmal öfter pro Kampf auslösen.' },
  fluegel:   { name: 'Drachenflügel', text: 'Windräder beschleunigen um 60 statt 35 %.' },
  klee:      { name: 'Glücksklee', text: 'Du siehst eine Karte mehr zur Auswahl.' },
  pflaster:  { name: 'Riesenpflaster', text: 'Deine Bauteile heilen im Kampf langsam von selbst.' },
  kessel:    { name: 'Dampfkessel', text: 'Alle deine Waffen machen 12 % mehr Schaden.' },
};
const FLUCH = {
  rost:   { name: 'Rostige Schrauben', text: 'Deine Waffen schießen 12 % langsamer.' },
  tasche: { name: 'Loch in der Tasche', text: '20 Gold weniger nach jedem Sieg.' },
  riss:   { name: 'Riss im Kristall', text: 'Dein Kern hat 60 Leben weniger.' },
  wurm:   { name: 'Holzwürmer', text: 'Deine Mauern halten 25 % weniger aus.' },
  pech:   { name: 'Pechsträhne', text: 'Du siehst eine Karte weniger zur Auswahl.' },
};
function mods(schatz = [], fluch = [], klasse = 'bau') {
  const s = k => schatz.includes(k), f = k => fluch.includes(k);
  return {
    kanone: s('kartoffel') ? 1.3 : 1, brand: s('sosse') ? 2 : 1, mauer: (s('kleber') ? 1.35 : 1) * (f('wurm') ? .75 : 1), huhn: s('ei') ? 1.3 : 1,
    kern: (s('herz') ? 90 : 0) - (f('riss') ? 60 : 0), gold: (klasse === 'pirat' ? 12 : 0) + (s('schwein') ? 25 : 0) - (f('tasche') ? 20 : 0), schaum: s('schaum') ? 22 : 0,
    eingriffe: s('trommel') ? 2 : 1, wind: s('fluegel') ? .6 : .35, karten: 3 + (s('klee') ? 1 : 0) - (f('pech') ? 1 : 0), heilen: s('pflaster') ? 1.2 : 0,
    schaden: s('kessel') ? 1.12 : 1, tempo: f('rost') ? .88 : 1, rabatt: klasse === 'bau' ? .85 : 1, magie: klasse === 'zauber' ? 1.15 : 1, zaeh: klasse === 'erfinder' ? 1.1 : 1,
  };
}

// ---------- Geheime Kombinationen ----------
// Steht b direkt neben a, bekommt a eine neue Wirkung. Entdeckte Kombinationen stehen im Sammelbuch.
const KOMBI = {
  feuerhuhn:  { name: 'Feuerhuhn', a: 'huhn', b: 'chili', text: 'Die Hühner setzen ihr Ziel in Brand.', rat: 'Was passiert, wenn ein Federvieh zu scharf isst?' },
  dampf:      { name: 'Dampfspritze', a: 'wasser', b: 'chili', text: 'Heißer Dampf macht 60 % mehr Schaden.', rat: 'Nasses wird stärker, wenn man ihm richtig einheizt.' },
  honig:      { name: 'Honigkanone', a: 'kanone', b: 'bienen', text: 'Klebrige Kartoffeln halten getroffene Waffen kurz an.', rat: 'Kartoffeln mit etwas Süßem aus dem Korb kleben fürchterlich.' },
  eistorte:   { name: 'Eistorte', a: 'torte', b: 'schnee', text: 'Torten bremsen getroffene Waffen für 3 Sekunden.', rat: 'Ein Nachtisch, der erst gut gekühlt richtig gemein wird.' },
  seifenwall: { name: 'Seifenwall', a: 'stein', b: 'blase', text: 'Die Mauer hält 40 % mehr aus.', rat: 'Frisch geputzte Steine sind besonders zäh.' },
  wirbel:     { name: 'Bienenwirbel', a: 'bienen', b: 'windrad', text: 'Es fliegt eine Biene mehr los.', rat: 'Mit Rückenwind summt es gleich viel mehr.' },
  werkstatt:  { name: 'Turbo-Werkstatt', a: 'robo', b: 'windrad', text: 'Repariert doppelt so schnell.', rat: 'Wer schraubt, freut sich über frischen Wind.' },
  schleuder:  { name: 'Igelschleuder', a: 'trampolin', b: 'stachel', text: 'Zurückgeschleuderte Geschosse machen doppelten Schaden.', rat: 'Hüpfen neben etwas Stacheligem? Autsch!' },
  schatz:     { name: 'Schatzmagnet', a: 'esel', b: 'magnet', text: 'Der Goldesel bringt doppelt so viel Gold.', rat: 'Ein Grautier findet mehr, wenn Metall von selbst angeflogen kommt.' },
  enter:      { name: 'Enterkommando', a: 'dreier', b: 'papagei', klasse: 'pirat', text: 'Die Kugeln machen 25 % mehr Schaden.', rat: 'Piraten zielen besser, wenn ein bunter Vogel ansagt.' },
  sternturm:  { name: 'Funkenturm', a: 'zauber', b: 'kugel', klasse: 'zauber', text: 'Funken springen auf vier statt zwei Bauteile über.', rat: 'Wer in die Zukunft sieht, zaubert weiter.' },
  brennglas:  { name: 'Brennglas', a: 'laser', b: 'drohne', klasse: 'erfinder', text: 'Der Strahl macht 35 % mehr Schaden.', rat: 'Fliegende Helfer richten die Lupe genau aus.' },
};
function kombisIn(parts) { // alle Paare [Kombination, verwandeltes Bauteil, Partner]
  const out = []; for (const id in KOMBI) for (const a of parts) if (a.type === KOMBI[id].a) { const b = parts.find(q => q.type === KOMBI[id].b && near(a, q)); if (b) out.push([id, a, b]); }
  return out;
}

// ---------- Wetter und Inselformen ----------
const WETTER = {
  wind:   { name: 'Wind', text: 'Jedes vierte fliegende Geschoss wird abgetrieben und landet daneben.' },
  regen:  { name: 'Regen', text: 'Feuer macht nur halb so viel Schaden und geht schnell aus.' },
  hitze:  { name: 'Hitzewelle', text: 'Brände dauern doppelt so lange.' },
  schnee: { name: 'Schneetreiben', text: 'Alle Waffen schießen 15 % langsamer.' },
};
function wetterFuer(level, art, seed) { // gilt für beide Inseln; am Anfang und bei Bossen ist es immer ruhig
  if (level < 4 || (art !== 'normal' && art !== 'elite')) return null;
  const r = rng(seed ^ 0x5bd1e995); return r() < .4 ? Object.keys(WETTER)[Math.floor(r() * 4)] : null;
}
// Löcher kann man nicht bebauen, Waffen auf Hügeln machen mehr Schaden. Feld = x + d * N.
const HUEGEL = 1.2;
function inselform(r, tabu = []) {
  const f = mix([...Array(N * N).keys()].filter(k => k >= N && k < N * 5 && !tabu.includes(k)), r); return { loch: f.slice(0, 2), huegel: f.slice(2, 5) };
}

// ---------- Härtestufen ----------
// Jede ganz geschaffte Reise öffnet die nächste. Die Regeln addieren sich, je Stufe gibt es 10 % mehr Punkte.
const HAERTE = [null, 'Gegner halten 10 % mehr aus.', 'Du startest mit 40 Gold weniger.', 'Elite-Gegner und Bosse machen 15 % mehr Schaden.', 'Nach einer Niederlage gibt es kein Trostgold.', 'Truhen sind doppelt so oft verflucht.', 'Verbessern kostet 15 % mehr.', 'Bosse setzen ihre Kraft schneller ein.', 'Du hast nur zwei Leben.'];
const HAERTE_MAX = HAERTE.length - 1;

// ---------- Welten ----------
// w = Gewichte der Bauteile, plan = bevorzugte Baupläne, gut = hilfreiche Bauteile für den Spieler
const WELTEN = [
  { name: 'Wieseninseln', look: 'wiese', w: { kanone: 5, huhn: 1.5, windrad: 1.5 }, mauer: { holz: 5, stein: 1 }, gut: ['chili', 'huhn', 'stein'],
    namen: ['Die Holzköpfe', 'Die Kartoffel-Kerle', 'Die Zaungäste', 'Die Grashüpfer', 'Die Knallfrösche'],
    boss: { name: 'Kapitän Knallbart', look: 'schiff', kraft: 'breitseite', core: 360, mul: 1, tip: 'Alle 10 Sekunden feuert er eine Breitseite auf alle Bahnen.',
      map: ['SHSHSHS', '.K.K.K.', '.CRKRC.', '..GBG..', '...X...'] } },
  { name: 'Chili-Wüste', look: 'wueste', w: { chili: 6, kanone: 2, windrad: 2, huhn: 1 }, mauer: { holz: 2, stein: 3 }, gut: ['wasser', 'stein', 'huhn'],
    namen: ['Die Chili-Bande', 'Die Feuerfüße', 'Die Scharfmacher', 'Die Wüstenflitzer', 'Die Hitzköpfe'],
    boss: { name: 'König Pfefferonius', look: 'wueste', figur: 'chili', kraft: 'feuerregen', core: 560, mul: 1.1, tip: 'Alle 10 Sekunden lässt er Feuer regnen. Wasser löscht Brände.',
      map: ['SSSSSSS', 'C.CRC.C', 'KCB.BCK', '.RG.GR.', '..SXS..', '...W...'] } },
  { name: 'Hühnerwald', look: 'herbst', w: { huhn: 4, bienen: 3.5, trampolin: 1, blase: 1.5, windrad: 1.5, kanone: 1 }, mauer: { holz: 4, stein: 1 }, gut: ['blase', 'chili', 'huhn'],
    namen: ['Der Hühnerhof', 'Die Bienenritter', 'Die Federfuchser', 'Die Eierdiebe', 'Die Waldwichtel'],
    boss: { name: 'Königin Gackerina', look: 'herbst', figur: 'huhn', kraft: 'eier', core: 720, mul: 1.25, tip: 'Alle 10 Sekunden regnet es Eier. Baue nicht zu eng.',
      map: ['HSHSHSH', 'K.IRI.K', '.GRGRG.', 'IB.B.BI', '.GRXRG.', '..I.I..'] } },
  { name: 'Eisgipfel', look: 'eis', w: { schnee: 5, kanone: 2, magnet: 1, blase: 2, huhn: 1.5, windrad: 1.5 }, mauer: { stein: 6, stachel: 1 }, gut: ['torte', 'huhn', 'bienen'],
    namen: ['Die Schneeballer', 'Die Frostbeulen', 'Die Eiszapfen', 'Die Pinguin-Garde', 'Die Bibber-Bande'],
    boss: { name: 'Kaiser Schlotterbein', look: 'eis', figur: 'schnee', kraft: 'frost', core: 900, mul: 1.4, tip: 'Alle 10 Sekunden friert er fünf deiner Waffen ein. Viele Waffen helfen.',
      map: ['SSSSSSS', 'ESERESE', 'KRBKBRK', 'GEB.BEG', '.RGXGR.', '..SBS..'] } },
  { name: 'Zuckerland', look: 'zucker', w: { torte: 4, blase: 2.5, huhn: 2, kanone: 1.5, wasser: 1, windrad: 1.5, bienen: 1, trampolin: 1.5 }, mauer: { stein: 4, stachel: 3 }, gut: ['bienen', 'windrad', 'robo'],
    namen: ['Die Naschkatzen', 'Die Tortenwerfer', 'Die Lolli-Lümmel', 'Die Krümelmonster-Jäger', 'Die Bonbon-Bande'],
    boss: { name: 'Baron von Sahne', look: 'zucker', figur: 'torte', kraft: 'zucker', core: 1050, mul: 1.55, tip: 'Alle 10 Sekunden heilt er seine Festung mit Zuckerguss. Bienen fliegen durch Blasen.',
      map: ['SHSSSHS', 'TKTRTKT', 'KRBGBRK', 'GTB.BTG', 'IRGXGRI', '.WBSBW.'] } },
  { name: 'Donnerburg', look: 'sturm', w: { kanone: 2, chili: 2, schnee: 2, torte: 1.5, huhn: 2, bienen: 1.5, robo: 2, windrad: 2, blase: 1.5, magnet: 1, trampolin: 1 }, mauer: { stein: 5, stachel: 3 }, gut: ['robo', 'torte', 'wasser', 'blase'],
    namen: ['Die Donnerwichte', 'Die Blitzableiter', 'Die Nachteulen', 'Die Schraubenritter', 'Die Schattenschützen'],
    boss: { name: 'Drache Donnerschreck', look: 'sturm', figur: 'drache', kraft: 'drache', ende: 1, core: 1350, mul: 1.7, tip: 'Der Endboss! Er speit Feuer über drei Bahnen. Unter halbem Leben wird er wütend.',
      map: ['SSSSSSS', 'KECRCEK', 'CROKORC', 'GTBEBTG', 'IRGXGRI', 'WOBSBOW', '.S.R.S.'] } },
];
WELTEN[4].namen[3] = 'Die Krümelritter';
const weltBild = level => Math.floor((level - 1) / 5) % 6; // im Endlos-Modus wiederholen sich die Welten, die Stärke bleibt die der letzten
const schub = level => level > LEVELS ? KURVE.endlos ** (level - LEVELS) : 1;
const weltOf = level => Math.min(5, Math.floor((level - 1) / 5));

function rng(seed) { // Mulberry32: gleicher Startwert, gleiche Festung
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function streu(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; }
const zufallAus = text => rng(streu(text)); // gleicher Text, gleiche Zufallsfolge
const mix = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function weighted(w, r) { const k = Object.keys(w); let q = r() * k.reduce((a, b) => a + w[b], 0); for (const t of k) if ((q -= w[t]) <= 0) return t; return k[0]; }

const START = 150;
const reward = (level, art = 'normal') => Math.round((55 + 9 * level) * (art === 'elite' ? 1.6 : 1)) + (art === 'boss' ? 80 : 0);
const goldBis = level => { let g = START; for (let l = 1; l < level; l++) g += reward(l, l % 5 ? 'normal' : 'boss'); return g; };
const kernHp = level => 360 + 80 * weltOf(level);
// Goldbudget des Gegners im Verhältnis zu dem, was der Spieler bis dahin verdienen konnte
// boss = Stärke der sechs Bosse, kern = Leben des gegnerischen Kerns, zaeh = Leben aller Bauteile
const KURVE = { start: .75, ende: 1.5, elite: [1.3, 1.35, 1.3, 1.25, 1.15, 1.1], boss: [.95, 1.6, 1.55, 1.85, 1.7, 2.1], kern: 1.5, zaeh: 1.25, welt: [1, 1.15, 1, 1.05, .93, .87],
  endlos: 1.03, runde: [1.1, 1.25, 1.1, 1.2, 1, 1.2], rundeBoss: [.84, .82, .75, .78, .57, .85], wucht: [1, 1.05, 1.15, 1.28, 1.4, 1.48, 1.55] }; // Leben und Schaden je Welt, dazwischen gleitend
const wucht = level => { if (level > LEVELS) return KURVE.wucht[6] * schub(level); const q = (level - 1) / 5, i = Math.floor(q); return KURVE.wucht[i] + (KURVE.wucht[i + 1] - KURVE.wucht[i]) * (q - i); };
const budgetFor = level => level > LEVELS ? budgetFor(LEVELS) : goldBis(level) * (KURVE.start + (KURVE.ende - KURVE.start) * Math.min(1, (level - 1) / 28)) * KURVE.welt[weltOf(level)];

const PLAENE = {
  wand:   { mauer: .34, reihen: 1, tiefe: [1, 4] },             // geschlossene Mauer vorn
  doppel: { mauer: .45, reihen: 2, tiefe: [2, 5] },             // zwei Mauerreihen
  tuerme: { mauer: .28, reihen: 1, tiefe: [1, 4], seiten: 1 },  // zwei Waffennester links und rechts
  igel:   { mauer: .32, ring: 1, tiefe: [0, 4] },               // Mauern rund um den Kern, Waffen vorn
  sturm:  { mauer: .14, reihen: 1, tiefe: [1, 4] },             // fast nur Waffen
};
function zufallsGegner(level, art, seed) {
  const r = rng(seed), wi = weltOf(level), W = WELTEN[weltBild(level)], ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const planName = level < 3 ? 'wand' : Object.keys(PLAENE)[ri(0, 4)], P = PLAENE[planName];
  let gold = budgetFor(level) * (art === 'elite' ? KURVE.elite[wi] : 1);
  const map = new Map(), key = (x, d) => x + d * N, put = (type, x, d) => { if (x < 0 || x >= N || d < 0 || d >= N || map.has(key(x, d)) || form?.loch.includes(key(x, d)) || TYPES[type].cost > gold) return false; gold -= TYPES[type].cost; const p = { type, x, d, st: 1 }; map.set(key(x, d), p); return p; };
  const kx = ri(1, N - 2), kd = ri(3, level < 6 ? 4 : 5), kern = { type: 'kern', x: kx, d: kd, st: 1 }; map.set(key(kx, kd), kern);
  const form = level > 3 && r() < .5 ? inselform(r, [key(kx, kd)]) : null;
  // 1. Mauern
  let wallGold = gold * P.mauer; const cells = [];
  if (P.ring) for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1], [0, 1], [0, -2], [-1, 1], [1, 1]]) cells.push([kx + a, kd + b]);
  for (let row = 0; row < (P.reihen || 1); row++) { const xs = [...Array(N).keys()].sort((a, b) => Math.abs(a - kx) - Math.abs(b - kx) + (r() - .5) * 2); for (const x of xs) cells.push([x, row]); }
  for (const [x, d] of cells) { const t = weighted(W.mauer, r); if (TYPES[t].cost > wallGold) continue; if (put(t, x, d)) wallGold -= TYPES[t].cost; }
  // 2. Waffen und Helfer. Helfer kommen neben vorhandene Waffen.
  const min = level < 3 ? 2 : 3; let arms = 0;
  for (let i = 0; i < 160 && map.size < 44; i++) {
    let t = weighted(W.w, r); if (TYPES[t].near && arms < min) continue; if (level < 3 && t === 'huhn') t = 'kanone';
    if (TYPES[t].near) {
      const host = [...map.values()].filter(p => TYPES[p.type].dmg || p.type === 'kern'), h = host[ri(0, host.length - 1)], [a, b] = [[0, 1], [1, 0], [-1, 0], [0, -1]][ri(0, 3)];
      if (map.size < 9 && [...map.values()].some(p => TYPES[p.type].near)) continue;
      put(t, h.x + a, h.d + b);
    } else {
      let x = ri(0, N - 1); if (P.seiten && x > 1 && x < N - 2 && r() < .75) x = r() < .5 ? ri(0, 1) : ri(N - 2, N - 1);
      if (put(t, x, ri(...P.tiefe))) arms++;
    }
  }
  // 3. Restgold in Ausbaustufen
  const all = [...map.values()].filter(p => p !== kern);
  for (let i = 0; i < 300 && all.length; i++) { const p = all[ri(0, all.length - 1)]; if (p.st >= STUFEN) continue; const k = upCost(p.type, p.st); if (k <= gold) { gold -= k; p.st++; } }
  const parts = [...map.values()], n = t => parts.filter(p => p.type === t).length, walls = n('holz') + n('stein') + n('stachel');
  // 4. Tipp aus dem, was wirklich dasteht
  const T = [
    [n('chili') * 1.2, 'Viele Chilis! Steinmauern und Wasser-Schleudern helfen.'],
    [(n('huhn') + n('bienen')) * 1.1, 'Vieles fliegt über Mauern. Baue nicht zu eng und nutze Blasen.'],
    [n('schnee') * 1.1, 'Schneebälle bremsen deine Waffen. Stelle Mauern davor.'],
    [n('torte') * 1.2, 'Torten zerbröseln Mauern. Setze lieber auf viele Waffen.'],
    [n('blase') * 1.6, 'Viele Schutzblasen. Schnelle Waffen lassen sie platzen.'],
    [n('magnet') * 2.2, 'Magnet-Türme ziehen gerade Schüsse an. Hühner und Bienen fliegen daran vorbei.'],
    [n('trampolin') * 2, 'Trampoline schleudern Fliegendes zurück. Gerade Schüsse helfen.'],
    [n('stachel') * 1.1, 'Kaktus-Igel stechen zurück. Fliegende Waffen umgehen sie.'],
    [n('robo') * 2, 'Roboter reparieren alles. Schieß schneller, als sie schrauben.'],
    [n('holz') * .8, 'Viel Holz! Feuer brennt es schnell nieder.'],
    [n('stein') * .7, 'Dicke Steinmauern. Hühner fliegen einfach darüber.'],
    [n('kanone') * .8, 'Viele Kanonen. Mauern in ihren Bahnen halten sie auf.'],
    [walls < 4 ? 4 : 0, 'Kaum Mauern! Kanonen kommen hier gut durch.'],
  ].sort((a, b) => b[0] - a[0])[0][1];
  // Endlos: gleiches Budget für alle Welten, runde gleicht aus, dass manche Welten mehr aus ihrem Gold machen
  const e = level > LEVELS && KURVE.runde[weltBild(level)] * wucht(level);
  return { name: W.namen[ri(0, W.namen.length - 1)], look: W.look, art, plan: planName, core: Math.round((150 + 17 * Math.min(LEVELS, level)) * KURVE.kern * wucht(level) * (art === 'elite' ? 1.25 : 1)), mul: e || wucht(level) * (1 + Math.max(0, gold - 150) / 3500), parts, form, gut: W.gut, tip: T };
}
function bossFor(welt) {
  const W = WELTEN[welt], b = W.boss, parts = [];
  b.map.forEach((row, d) => [...row].forEach((ch, x) => CH[ch] && parts.push({ type: CH[ch], x, d, st: 1 })));
  return { ...b, art: 'boss', boss: 1, mul: b.mul * KURVE.boss[welt], core: Math.round(b.core * KURVE.kern * Math.sqrt(KURVE.boss[welt])), parts, gut: W.gut };
}
function endlosBoss(level) { // Bosse der ersten Runde, so stark wie der Drache und stärker
  const i = weltBild(level), b = bossFor(i), D = WELTEN[5].boss, st = i < 2 ? 3 : i < 5 ? 2 : 1;
  return { ...b, ende: 0, mul: D.mul * KURVE.boss[5] * KURVE.rundeBoss[i] * schub(level), core: Math.round(D.core * KURVE.kern * Math.sqrt(KURVE.boss[5]) * schub(level)), parts: b.parts.map(p => ({ ...p, st: p.type === 'kern' ? 1 : st })) };
}
const enemyFor = (level, art, seed) => art === 'boss' ? level > LEVELS ? endlosBoss(level) : bossFor(weltOf(level)) : zufallsGegner(level, art, seed);

// ---------- Weltkarte ----------
// Vier Reihen mit bis zu drei Stationen, danach der Boss. next = erreichbare Spalten der nächsten Reihe.
function weltkarte(rnd = Math.random) {
  const ri = n => Math.floor(rnd() * n), seed = () => Math.floor(rnd() * 2 ** 31), rows = [];
  const weg = ri(4); // in der ersten Reihe fehlt oft eine Station
  rows.push([0, 1, 2].map(c => c === weg ? null : { art: 'normal', seed: seed(), next: [] }));
  const ohne = 1 + ri(3); // in einer Reihe gibt es statt der Truhe ein Ereignis
  for (let r = 1; r < 4; r++) {
    const a = ['normal', r === ohne ? 'ereignis' : 'schatz', rnd() < .85 ? 'elite' : 'normal'];
    for (let i = 2; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    rows.push(a.map(art => ({ art, seed: seed(), next: [] })));
  }
  rows.push([null, { art: 'boss', seed: 0, next: [] }, null]);
  for (let r = 0; r < 3; r++) {
    const R = rows[r]; R.forEach((k, c) => k && k.next.push(c));
    for (let c = 0; c < 2; c++) { // je Lücke höchstens eine Schräge, damit sich Wege nicht kreuzen
      if (!R[c]) R[c + 1].next.push(c); else if (!R[c + 1]) R[c].next.push(c + 1);
      else if (rnd() < .85) { const q = rnd() < .5; R[q ? c : c + 1].next.push(q ? c + 1 : c); }
    }
  }
  rows[3].forEach(k => k.next.push(1));
  return rows;
}

const near = (a, b) => Math.max(0, b.x - a.x - breite(a) + 1, a.x - b.x - breite(b) + 1) + Math.max(0, b.d - a.d - breite(a) + 1, a.d - b.d - breite(b) + 1) === 1;
// Vorderstes Ziel in der Bahn; ist die Bahn leer, die nächstgelegene Bahn
function laneTarget(x, foes) {
  let best = null, score = 1e9; x = spur(x);
  for (const f of foes) {
    if (f.hp <= 0) continue;
    const s = Math.max(0, spur(f.x) - x, x - spur(f.x + breite(f) - 1)) * 10 + f.d - (f.type === 'magnet' && Math.abs(spur(f.x) - x) < 2 ? 100 : 0); // Magnet zieht an
    if (s < score) { score = s; best = f; }
  }
  return best;
}

// ---------- Reise des Tages ----------
// Der Tag nach deutscher Zeit bestimmt Klasse, Deck, Karte, Gegner und Kartenangebote.
const TAG = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
const tagHeute = (t = Date.now()) => { const q = Object.fromEntries(TAG.formatToParts(t).map(x => [x.type, x.value])); return `${q.year}-${q.month}-${q.day}`; };
function tagesPlan(tag) {
  const r = zufallAus('tag/' + tag), klasse = REIHENFOLGE[Math.floor(Date.parse(tag) / 864e5) % REIHENFOLGE.length];
  const frei = SAMMLUNG.filter(t => t !== 'stein' && !KLASSEN[klasse].start.includes(t));
  return { klasse, deck: ['stein', ...mix(frei, r).slice(0, DECK_MAX - 1)] };
}

// ---------- Schmuck ----------
// Sieht nur gut aus. wer = Bedingung zum Freischalten, geprüft mit dem Stand aus profil.js
const FARBEN = erste => Object.fromEntries([[erste], ...Object.entries({ rot: 'Rot', orange: 'Orange', gelb: 'Gelb', gruen: 'Grün', blau: 'Blau', lila: 'Lila', rosa: 'Rosa', weiss: 'Weiß', nacht: 'Nachtblau' })].map(([k, name], i, L) => [k, { name: name || L.find(q => q[0] === k && q[1])[1] }]));
const SCHMUCK = {
  insel: {
    meine:  { name: 'Grüne Wiese' },
    herbst: { name: 'Herbstwald', wer: ['level', 10], text: 'Schaffe Level 10.' },
    wueste: { name: 'Goldene Wüste', wer: ['tage', 3], text: 'Spiele drei Reisen des Tages.' },
    zucker: { name: 'Zuckerinsel', wer: ['buch', 5], text: 'Entdecke 5 Kombinationen.' },
    eis:    { name: 'Eisinsel', wer: ['level', 20], text: 'Schaffe Level 20.' },
    sturm:  { name: 'Nachtinsel', wer: ['level', 30], text: 'Besiege den Drachen.' },
  },
  tier: {
    schaf:   { name: 'Schaf' },
    pinguin: { name: 'Pinguin' },
    hund:    { name: 'Roboterhund', wer: ['stufe', 4], text: 'Erreiche Erfahrungsstufe 4.' },
    drache:  { name: 'Babydrache', wer: ['level', 15], text: 'Schaffe Level 15.' },
    kein:    { name: 'Kein Tier' },
  },
  hut: { // Kostüm für den Kristallkern; boss = Andenken an den so vielten Boss
    klasse:  { name: 'Klassenhut' },
    sonne:   { name: 'Sonnenbrille' },
    party:   { name: 'Partyhut', wer: ['tage', 1], text: 'Spiele eine Reise des Tages.' },
    zauber:  { name: 'Zaubererhut', wer: ['buch', 3], text: 'Entdecke 3 Kombinationen.' },
    krone:   { name: 'Goldkrone', wer: ['stufe', 8], text: 'Erreiche Erfahrungsstufe 8.' },
    schiff:  { name: 'Piratenhut', wer: ['boss', 1], text: 'Andenken an Kapitän Knallbart. Besiege ihn in Level 5.' },
    chili:   { name: 'Chilikrone', wer: ['boss', 2], text: 'Andenken an König Pfefferonius. Besiege ihn in Level 10.' },
    huhn:    { name: 'Hühnerhut', wer: ['boss', 3], text: 'Andenken an Königin Gackerina. Besiege sie in Level 15.' },
    eis:     { name: 'Eiskrone', wer: ['boss', 4], text: 'Andenken an Kaiser Schlotterbein. Besiege ihn in Level 20.' },
    torte:   { name: 'Tortenhut', wer: ['boss', 5], text: 'Andenken an Baron von Sahne. Besiege ihn in Level 25.' },
    hoerner: { name: 'Drachenhörner', wer: ['boss', 6], text: 'Andenken an Drache Donnerschreck. Besiege ihn in Level 30.' },
  },
  // Die Flagge besteht aus vier Teilen
  farbe: FARBEN('rot'), zweit: FARBEN('weiss'),
  muster: {
    uni:      { name: 'Einfarbig' },
    streifen: { name: 'Streifen' },
    halb:     { name: 'Halb und halb' },
    kreuz:    { name: 'Kreuz' },
    karo:     { name: 'Karos' },
    punkte:   { name: 'Punkte' },
    bunt:     { name: 'Regenbogen', wer: ['buch', 9], text: 'Entdecke 9 Kombinationen.' },
  },
  symbol: {
    kein:    { name: 'Kein Symbol' },
    herz:    { name: 'Herz' },
    blitz:   { name: 'Blitz' },
    lachen:  { name: 'Lachgesicht' },
    huhn:    { name: 'Huhn', wer: ['buch', 2], text: 'Entdecke 2 Kombinationen.' },
    stern:   { name: 'Stern', wer: ['stufe', 5], text: 'Erreiche Erfahrungsstufe 5.' },
    schwert: { name: 'Schwerter', wer: ['duelle', 1], text: 'Besiege die Festung eines Freundes.' },
    krone:   { name: 'Krone', wer: ['haerte', 1], text: 'Gewinne eine Reise mit Härte 1.' },
    schaedel:{ name: 'Totenkopf', wer: ['boss', 1], text: 'Besiege Kapitän Knallbart in Level 5.' },
  },
};
const ALTE_FLAGGE = { blau: { farbe: 'blau' }, huhn: { farbe: 'gruen', symbol: 'huhn' }, stern: { farbe: 'nacht', symbol: 'stern' }, schwert: { farbe: 'orange', symbol: 'schwert' }, krone: { farbe: 'lila', symbol: 'krone' }, bunt: { muster: 'bunt' } }; // aus der Zeit der fertigen Flaggen
function pruefeStil(s) {
  const alt = typeof s?.flagge === 'string' && Object.hasOwn(ALTE_FLAGGE, s.flagge) ? ALTE_FLAGGE[s.flagge] : {}, q = { ...alt, ...s };
  return Object.fromEntries(Object.entries(SCHMUCK).map(([a, L]) => [a, typeof q[a] === 'string' && Object.hasOwn(L, q[a]) ? q[a] : Object.keys(L)[0]]));
}

// ---------- Duell-Festungen ----------
// Alle bauen mit demselben Gold auf demselben Level, damit Duelle unter Freunden gerecht sind.
const DUELL = { level: 11, gold: 1000, faeh: 2 };
const duellTeile = klasse => PARTS.filter(t => t !== 'esel' && (!TYPES[t].klasse || TYPES[t].klasse === klasse));
const rabattFuer = klasse => klasse === 'bau' ? .85 : 1;
const burgKosten = (parts, klasse) => parts.reduce((a, p) => a + worth(p, rabattFuer(klasse)), 0);
function pruefeBurg(b) { // nimmt nur Festungen an, die man wirklich so bauen kann
  if (!b || !Object.hasOwn(KLASSEN, b.k) || !Array.isArray(b.parts) || b.parts.length < 2 || b.parts.length > N * N) return null;
  const erlaubt = ['kern', ...duellTeile(b.k)], da = new Set(), ganz = (v, a, z) => Number.isInteger(v) && v >= a && v <= z, parts = [];
  for (const p of b.parts) {
    if (!p || !erlaubt.includes(p.type) || !ganz(p.x, 0, N - 1) || !ganz(p.d, 0, N - 1) || !ganz(p.st, 1, p.type === 'kern' ? 1 : STUFEN) || felder(p).some(([x, d]) => x >= N || d >= N || da.has(x + d * N)) || (TYPES[p.type].gross && parts.some(q => q.type === p.type))) return null;
    for (const [x, d] of felder(p)) da.add(x + d * N); parts.push({ type: p.type, x: p.x, d: p.d, st: p.st });
  }
  if (parts.filter(p => p.type === 'kern').length !== 1 || !parts.some(p => TYPES[p.type].dmg) || burgKosten(parts, b.k) > DUELL.gold) return null;
  return { k: b.k, parts, stil: pruefeStil(b.stil) };
}
const hutVon = (stil, klasse) => stil.hut === 'klasse' ? KLASSEN[klasse].hut : stil.hut;
const burgAlsGegner = (b, name, stil = pruefeStil(b.stil)) => ({ name, look: stil.insel, stil, art: 'duell', hut: hutVon(stil, b.k), core: kernHp(DUELL.level), mul: 1, parts: b.parts.map(p => ({ ...p })), gut: [], tip: 'Beide Festungen haben gleich viel Gold gekostet. Finde ihre Schwachstelle!' });

// Fertige Festung für den Direktstart in den Endlos-Modus. A = Waffen reihum, R und B = Helfer, wenn das Deck sie hat
const VORLAGE = ['SSSSSSS', 'AAAAAAA', 'ARABARA', 'AAAAAAA', 'RABABAR', '.AAXAA.', '..B.R..'];
function festungBauen(typen, gold, rabatt = 1) {
  const waffen = typen.filter(t => TYPES[t].dmg && !TYPES[t].gross), helfer = typen.filter(t => TYPES[t].near && t !== 'trampolin'), parts = []; let i = 0;
  VORLAGE.forEach((reihe, d) => [...reihe].forEach((ch, x) => {
    if (ch === '.') return;
    const t = ch === 'X' ? 'kern' : ch === 'S' ? (typen.includes('stein') ? 'stein' : 'holz') : ch !== 'A' && helfer.length ? helfer.includes(CH[ch]) ? CH[ch] : helfer[(x + d) % helfer.length] : waffen[i++ % waffen.length];
    parts.push({ type: t, x, d, st: 1 }); if (t !== 'kern') gold -= TYPES[t].cost;
  }));
  for (const st of [1, 2]) for (const p of parts) if (p.type !== 'kern' && p.st === st) { const k = Math.round(upCost(p.type, st) * rabatt); if (k <= gold) { gold -= k; p.st++; } }
  return { parts, gold };
}

class Battle {
  constructor(mine, foe, opt = {}) {
    this.rnd = opt.rnd || Math.random;
    this.t = 0; this.shots = []; this.felder = []; this.events = []; this.over = null;
    const m = this.mod = opt.mod || mods();
    const F = opt.faeh || { off: { id: 'riese', st: 1 }, def: { id: 'schild', st: 1 } };
    const mal = f => ({ ...f, n: m.eingriffe + (FAEHIG[f.id].ziel ? 1 : 0) });
    this.faeh = { off: mal(F.off), def: mal(F.def) };
    this.grenzen = [grenzen(opt.wuchs), grenzen()];
    this.dauer = { turbo: 0, zeitlupe: 0, nebel: 0, spiegel: 0 };
    this.wetter = opt.wetter || null; this.haerte = opt.haerte || 0; this.hart = this.haerte > 2 && (foe.art === 'boss' || foe.art === 'elite') ? 1.15 : 1; this.bossTakt = this.haerte > 6 ? .8 : 1;
    this.level = opt.level || 1; this.kraft = foe.kraft; this.bossIn = 6 * this.bossTakt; this.bossN = 0; this.stormIn = 50;
    this.dmg = [{}, {}]; this.coreDmg = [{}, {}];
    const star = opt.star || {}; this.paar = !!opt.mod2; this.erst = this.paar && this.rnd() < .5 ? 1 : 0;
    let id = 0;
    const mk = (side, p, mul, core) => {
      const T = TYPES[p.type]; mul *= 1 + STUFE * ((p.st || 1) - 1);
      let hp = p.type === 'kern' ? core   : T.hp * mul * KURVE.zaeh; if (!side) hp *= (T.wall ? m.mauer : 1) * m.zaeh; else { if (this.haerte > 0) hp *= 1.1; hp *= opt.mod2?.zaeh || 1; } // mod2 = Klasse der Gegenseite, wenn dort auch ein Mensch gebaut hat
      hp = Math.max(1, Math.round(hp));
      return { id: id++, side, type: p.type, x: p.x, d: p.d, st: p.st || 1, hp, max: hp, mul, burn: 0, stun: 0, frost: 0, bub: side ? 0 : m.schaum, dick: 0, cd: (T.cd || 3) * (.35 + .65 * this.rnd()), kick: 9 };
    };
    this.units = [
      mine.map(p => mk(0, p, 1 + .25 * (star[p.type] || 0), kernHp(opt.level || 1) + m.kern)),
      foe.parts.map(p => mk(1, p, foe.mul, foe.core)),
    ];
    for (const l of this.units) for (const u of l) { u.nb = l.filter(v => near(u, v)); u.kugeln = u.nb.filter(v => v.type === 'kugel').slice(0, 4 / breite(u)); // ein Wahrzeichen hat acht Nachbarn, nutzt aber höchstens zwei Helfer gleicher Art
      u.kombi = {}; u.oben = breite(u) === 1 && !!(u.side ? foe.form : opt.form)?.huegel.includes(feldNr(u.x, u.d)); }
    for (const s of foe.art === 'duell' ? [0, 1] : [0]) for (const id in KOMBI) for (const u of this.units[s]) if (u.type === KOMBI[id].a) { // nur Spieler kennen Kombinationen
      const da = u.nb.filter(v => v.type === KOMBI[id].b); if (!da.length) continue; u.kombi[id] = da; if (id === 'seifenwall') u.hp = u.max = Math.round(u.max * 1.4);
    }
    this.kerne = this.units.map(l => l.find(u => u.type === 'kern'));
    this.bossMul = foe.mul;
  }
  hat(u, id) { return !!u.kombi?.[id]?.some(v => v.hp > 0); }
  core(s) { return this.kerne[s]; }
  alive(s) { return this.units[s].filter(u => u.hp > 0); }
  emit(k, o) { this.events.push({ k, ...o }); }
  some(list, n) { const a = [...list], out = []; while (a.length && out.length < n) out.push(a.splice(Math.floor(this.rnd() * a.length), 1)[0]); return out; }
  heal(u, n) { if (u.hp > 0 && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + n); return true; } return false; }
  hurt(u, n, src, fire, durch) {
    if (u.hp <= 0 || this.over) return;
    if (u.bub > 0 && !durch) {
      const a = Math.min(u.bub, n); u.bub -= a; n -= a;
      this.emit(u.bub > 0 ? 'blaseHaelt' : 'blasePlatzt', { u });
      if (n <= 0) return;
    }
    n = Math.min(n, u.hp); u.hp -= n;
    const by = 1 - u.side;
    this.dmg[by][src] = (this.dmg[by][src] || 0) + n;
    if (u.type === 'kern') this.coreDmg[u.side][src] = (this.coreDmg[u.side][src] || 0) + n;
    this.emit('treffer', { u, n, src, fire });
    if (u.hp <= .001 && u.type === 'mecha' && !u.stand) { // steht einmal wieder auf
      u.stand = 1; u.hp = u.max * .5; u.burn = u.frost = 0; u.stun = 1.5; this.emit('steht', { u }); return;
    }
    if (u.hp <= .001) {
      u.hp = 0; this.emit('kaputt', { u });
      if (u.type === 'kern') { this.over = u.side ? 'sieg' : 'niederlage'; this.emit('ende', {}); }
    }
  }
  land(s) {
    const u = s.to, foes = this.units[u.side], T = TYPES[s.type] || {}, M = TYPES[u.type];
    if (u.type === 'boden' && s.type !== 'riese') return this.emit('einschlag', { s });
    if (!u.side && s.from.side === 1) {
      if (this.dauer.nebel > 0 && this.rnd() < .6) return this.emit('daneben', { u });
      if (this.dauer.spiegel > 0) { const f = this.units[1].find(v => v.id === s.from.id); this.emit('zurueck', { u }); if (f) this.hurt(f, s.dmg, 'spiegel'); return; }
    }
    if (this.wetter === 'wind' && T.aim && T.aim !== 'bahn' && this.rnd() < .25) return this.emit('verweht', { u });
    if (T.aim && T.aim !== 'bahn') { // Trampolin wirft Fliegendes zurück
      const j = [u, ...u.nb].find(v => v.type === 'trampolin' && v.hp > 0 && v.cd <= 0), f = this.units[1 - u.side].find(v => v.id === s.from.id);
      if (j) { j.cd = 4; j.kick = 0; this.emit('sprung', { u: j }); if (f && f.hp > 0) this.shots.push({ type: s.type, from: j, to: f, dmg: s.dmg * j.mul * (this.hat(j, 'schleuder') ? 2 : 1), t: 0, fly: s.fly, zurueck: 1 }); return; }
    }
    this.emit('einschlag', { s });
    if (s.type === 'riese') {
      for (const f of foes) if (imFeld(f, u)) this.hurt(f, s.dmg * (f.hp < f.max / 2 ? 2 : 1), 'riese');
      return;
    }
    const fire = T.fire || ['feuerregen', 'atem', 'feuerwerk', 'satellit'].includes(s.type);
    let n = s.dmg;
    if (fire) n *= (M.mat === 'holz' ? 2 : M.mat === 'stein' ? .5 : 1) * (this.wetter === 'regen' ? .5 : 1);
    if (s.type === 'torte' && M.wall) n *= 2;
    if (s.type === 'wasser' && u.type === 'chili') { n *= 2.5; u.stun = 3; }
    if (s.type === 'wasser') u.burn = 0;
    if (T.frost && u.bub <= 0) u.frost = T.frost;
    const shielded = u.bub > 0;
    this.hurt(u, n, s.type, 0, s.type === 'bienen' || s.type === 'schwarm');
    if (s.type === 'torte' && !shielded && M.dmg && this.hat(s.from, 'eistorte')) u.frost = 3;
    if (s.type === 'kanone' && !shielded && M.dmg && this.hat(s.from, 'honig')) u.stun = Math.max(u.stun, .6);
    if (s.type === 'papagei' && !shielded) u.stun = Math.max(u.stun, 1.5);
    if (u.type === 'stachel' && T.aim === 'bahn') { const f = this.units[1 - u.side].find(v => v.id === s.from.id); if (f) this.hurt(f, n * .35 * u.mul, 'stachel'); if (this.over) return; }
    if (s.type === 'zauber') for (const f of foes.filter(v => v !== u && v.hp > 0).sort((a, b) => Math.hypot(a.x - u.x, a.d - u.d) - Math.hypot(b.x - u.x, b.d - u.d)).slice(0, this.hat(s.from, 'sternturm') ? 4 : 2)) { this.emit('funke', { u, v: f }); this.hurt(f, n * .7, 'zauber'); }
    if (s.type === 'laser') for (const f of foes) if (f !== u && bahnAbstand(f, bahnAbstand(u, s.from.x) ? u.x : s.from.x) === 0) this.hurt(f, n, 'laser');
    if ((fire || (s.type === 'huhn' && this.hat(s.from, 'feuerhuhn'))) && !shielded && u.hp > 0 && M.mat !== 'stein') { u.burn = 4 * (u.side ? this.mod.brand : 1) * (this.wetter === 'regen' ? .3 : this.wetter === 'hitze' ? 2 : 1); u.glut = s.kraft || 1; }
    if (T.splash) for (const f of u.nb) this.hurt(f, n * T.splash, s.type);
  }
  aim(u) {
    const foes = this.alive(1 - u.side), a = TYPES[u.type].aim;
    if (a === 'bahn') return laneTarget(u.x, foes);
    let pool = a === 'wasser' ? foes.filter(f => f.type === 'chili') : a === 'mauer' ? foes.filter(f => TYPES[f.type].wall) : a === 'waffe' ? foes.filter(f => TYPES[f.type].dmg) : a === 'schwach' ? [foes.reduce((p, f) => f.hp < p.hp ? f : p, foes[0])] : [];
    if (!pool.length) pool = foes.filter(f => !TYPES[f.type].wall);
    return pool[Math.floor(this.rnd() * pool.length)];
  }
  fire(type, from, to, dmg, fly, kraft, feld) {
    const s = { type, from, to, dmg, t: 0, fly, kraft, feld }; this.shots.push(s); this.emit('schuss', { s });
  }
  dichtestes(side, bahn) { // Feld oder Bahn mit den meisten Bauteilen, falls niemand zielt
    let best, top = -1; const L = this.alive(side), a = bahn ? 0 : 1, G = this.grenzen[side];
    for (let x = G.x0 + a; x <= G.x1 - a; x++) for (let d = 1; d < (bahn ? 2 : G.d1); d++) { const n = L.reduce((q, g) => q + ((bahn ? !bahnAbstand(g, x) : imFeld(g, { x, d })) ? g.type === 'kern' ? 2.5 : 1 : 0), 0); if (n > top) { top = n; best = { x, d }; } }
    return best;
  }
  power(slot, ziel) { // slot: 'off' oder 'def', ziel: Mitte des Zielfelds { x, d } oder Bahn { x }
    const F = this.faeh[slot]; if (F.n <= 0 || this.over) return false;
    F.n--;
    const id = F.id, st = (1 + FSTUFE * (F.st - 1)) * this.mod.magie, stark = (1.2 + .4 * weltOf(this.level)) * st; // wächst mit jeder Welt
    const k = this.core(0), foes = this.alive(1), mine = this.alive(0);
    const K = KRAFT[id], side = slot === 'off' ? 1 : 0, bahn = FAEHIG[id].bahn;
    const z = FAEHIG[id].ziel && (ziel ? bahn ? ziel : feldMitte(ziel, this.grenzen[side]) : this.dichtestes(side, bahn)), drin = u => bahn ? !bahnAbstand(u, z.x) : imFeld(u, z);
    const im = z ? this.alive(side).filter(drin) : [], boden = { side, hp: 1, type: 'boden', nb: [], ...z };
    // verteilt n Geschosse gleichmäßig auf das Zielfeld; ohne Gebäude landen sie auf dem Boden
    const regen = (type, [n, dmg], fly) => { const L = this.some(im, 9); for (let i = 0; i < n; i++) this.fire(type, k, L.length ? L[i % L.length] : { ...boden, x: z.x - 1 + i % 3, d: z.d - 1 + Math.floor(i / 3) % 3 }, dmg * stark, fly + i * .09, stark, z); };
    this.emit('faehig', { id, slot, z });
    if (id === 'riese') this.fire('riese', k, boden, K * stark, 1.5);
    if (id === 'hagel') regen(id, K, .8);
    if (id === 'schwarm') regen(id, K, 1.1);
    if (id === 'feuerwerk') regen(id, K, 1);
    if (id === 'sterne') { im.sort((a, b) => b.hp - a.hp); for (let i = 0; i < K[0]; i++) this.fire(id, k, im.length ? im[i % im.length] : boden, K[1] * stark, 1 + i * .15, 1, z); }
    if (id === 'wirbel') { this.felder.push({ ...z, side, id, t: K[0] * st }); for (const f of im) { if (TYPES[f.type].dmg) f.stun = Math.max(f.stun, K[0] * st); this.emit('wirbel', { u: f }); this.hurt(f, K[1] * stark, 'wirbel'); } }
    if (id === 'turbo') this.dauer.turbo = 8 * st;
    if (id === 'salve') for (let i = 0; i < 2; i++) for (let x = 0; x < N; x++) { const to = laneTarget(x, foes); if (to) this.fire('salve', { ...k, x, d: 0 }, to, 24 * stark, .8 + i * .5); }
    if (id === 'satellit') for (const f of im) this.fire('satellit', k, f, K * stark, .5 + f.d * .08, stark);
    const heil = (p, L = mine) => { for (const u of L) { u.burn = 0; if (this.heal(u, u.max * Math.min(.9, p))) this.emit('heilt', { u }); } };
    if (id === 'schild') { heil(KRAFT.schildHeil * st, im); this.felder.push({ ...z, side, id, t: KRAFT.schildZeit }); for (const u of im) { if (u.dick <= 0) u.rest = u.bub; u.bub = Math.max(u.bub, K * stark); u.dick = KRAFT.schildZeit; } }
    if (id === 'heilen') heil(K * st, im);
    if (id === 'notstrom') { heil(.18 * st); for (const u of mine) u.bub = Math.max(u.bub, 22 * stark); }
    if (id === 'zeitlupe' || id === 'nebel') this.dauer[id] = 7 * st;
    if (id === 'spiegel') this.dauer.spiegel = 4 * st;
    if (id === 'aufbau') for (const u of this.some(this.units[0].filter(u => u.hp <= 0 && drin(u)), Math.round(K * st))) { u.hp = u.max * .5; u.burn = u.stun = u.frost = 0; this.emit('heilt', { u }); }
    return true;
  }
  bossKraft() {
    const k = this.core(1), m = this.bossMul * this.hart, mine = this.alive(0); let kind = this.kraft; this.bossIn = 10 * this.bossTakt;
    if (kind === 'drache') { kind = this.bossN % 2 ? 'feuerregen' : 'atem'; if (k.hp < k.max / 2) { this.bossIn = 6; if (!this.wut) { this.wut = true; this.emit('wut', {}); } } }
    this.bossN++; this.emit('kraft', { kind });
    if (kind === 'breitseite') for (let x = 0; x < N; x++) { const to = laneTarget(x, mine); if (to) this.fire(kind, { ...k, x, d: 0 }, to, 17 * m, .9); }
    if (kind === 'feuerregen') for (const to of this.some(mine, 6)) this.fire(kind, k, to, 11 * m, 1.2, m);
    if (kind === 'eier') for (const to of this.some(mine.filter(u => !TYPES[u.type].wall), 7)) this.fire('eier', k, to, 17 * m, 1.3);
    if (kind === 'frost') for (const to of this.some(mine.filter(u => TYPES[u.type].dmg), 5)) { to.stun = 4; to.eis = 4; this.emit('eis', { u: to }); }
    if (kind === 'zucker') for (const u of this.alive(1)) { this.heal(u, u.max * (u.type === 'kern' ? .04 : .18)); u.bub = Math.max(u.bub, 15 * m); this.emit('heilt', { u }); }
    if (kind === 'atem') { const x0 = Math.floor(this.rnd() * (N - 2)); for (const u of mine) if (felder(u).some(([x]) => spur(x) >= x0 && spur(x) < x0 + 3)) this.fire('atem', k, u, (TYPES[u.type].wall ? 26 : 12) * m, .7 + u.d * .06, m); }
  }
  step(dt) {
    if (this.over) return;
    this.t += dt; const D = this.dauer; for (const k in D) if (D[k] > 0) D[k] -= dt;
    for (const z of this.felder) z.t -= dt; this.felder = this.felder.filter(z => z.t > 0);
    if (this.paar) this.erst ^= 1; // zwischen zwei Menschen fängt abwechselnd die eine und die andere Seite an
    for (const s of this.erst ? [1, 0] : [0, 1]) for (const u of this.units[s]) {
      u.kick += dt;
      if (u.hp <= 0) continue;
      const T = TYPES[u.type];
      if (u.dick > 0 && (u.dick -= dt) <= 0) u.bub = Math.min(u.bub, u.rest); // die dicke Blase ist abgelaufen, eine normale bleibt
      if (u.burn > 0) {
        u.burn -= dt; u.tick = (u.tick || 0) + dt;
        if (u.tick >= 1) { u.tick -= 1; this.hurt(u, (T.mat === 'holz' ? 5 : 2) * (u.glut || 1), s ? 'chili' : 'feuer', 1); if (this.over) return; if (u.hp <= 0) continue; }
      }
      if (!s && this.mod.heilen && u.type !== 'kern') this.heal(u, this.mod.heilen * dt);
      if (u.eis > 0) u.eis -= dt;
      if (u.stun > 0) { u.stun -= dt; continue; }
      let sp = s ? (this.wut ? 1.25 : 1) * (D.zeitlupe > 0 ? .5 : 1) : this.mod.tempo;
      if (u.frost > 0) { u.frost -= dt; sp *= .5; }
      if (this.wetter === 'schnee' && T.dmg) sp *= .85;
      if (u.type === 'trampolin') u.cd -= dt * sp;
      else if (u.type === 'blase') {
        u.cd -= dt * sp;
        if (u.cd <= 0) { u.cd = 7; u.kick = 0; for (const v of [u, ...u.nb]) if (v.hp > 0) v.bub = Math.max(v.bub, 22 * u.mul); this.emit('blasen', { u }); }
      } else if (u.type === 'robo') {
        u.cd -= dt * sp;
        if (u.cd <= 0) { u.cd = this.hat(u, 'werkstatt') ? 1.5 : 3; u.kick = 0; for (const v of [u, ...u.nb]) if (this.heal(v, 9 * u.mul)) this.emit('heilt', { u: v }); }
      } else if (u.type === 'kran') {
        u.cd -= dt * sp; u.bauCd = (u.bauCd ?? 9) - dt * sp;
        if (u.cd <= 0) { u.cd = 3; u.kick = 0; for (const v of this.alive(s).filter(v => v.hp < v.max).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 3)) { this.heal(v, 18 * u.mul); this.emit('heilt', { u: v }); } }
        if (u.bauCd <= 0) { // stellt das teuerste zerstörte Gebäude halb repariert wieder auf
          const v = this.units[s].filter(v => v.hp <= 0 && v.type !== 'kern').sort((a, b) => TYPES[b.type].cost * b.mul - TYPES[a.type].cost * a.mul)[0];
          if (v) { u.bauCd = 9; u.kick = 0; v.hp = v.max * Math.min(.9, .5 * u.mul); v.burn = v.stun = v.frost = 0; this.emit('steht', { u: v }); }
        }
      } else if (T.dmg) {
        if (!s && u.type === 'huhn') sp *= this.mod.huhn;
        let wind = 1; for (const v of u.nb.filter(v => v.type === 'windrad' && v.hp > 0).slice(0, 4 / breite(u))) wind += (s ? .35 : this.mod.wind) * v.mul;
        if (!s && D.turbo > 0) sp *= 1.7;
        u.cd -= dt * sp * wind;
        if (u.cd <= 0) {
          let dmg = T.dmg * u.mul; for (const v of u.kugeln) if (v.hp > 0) dmg *= 1 + .3 * v.mul; if (!s) dmg *= this.mod.schaden * (u.type === 'kanone' ? this.mod.kanone : 1); else dmg *= this.hart;
          if (u.oben) dmg *= HUEGEL; dmg *= this.hat(u, 'dampf') ? 1.6 : this.hat(u, 'brennglas') ? 1.35 : this.hat(u, 'enter') ? 1.25 : 1;
          const n = u.type === 'bienen' ? 3 + this.hat(u, 'wirbel') : u.type === 'drohne' ? 2 : 1; let shot = 0;
          if (u.type === 'dreier') { const foes = this.alive(1 - s), b = spur(u.x); for (const x of [b - 1, b, b + 1]) if (x >= 0 && x < N) { const to = laneTarget(x, foes); if (to) { this.fire('dreier', { ...u, x }, to, dmg, T.fly); shot = 1; } } }
          else if (T.gross) {
            const foes = this.alive(1 - s);
            if (u.type === 'sternwarte') { const L = [...foes].sort((a, b) => b.hp - a.hp).slice(0, 3); for (let i = 0; i < 3 && L.length; i++) { this.fire(u.type, u, L[i % L.length], dmg, T.fly + i * .15); shot = 1; } }
            else for (let i = 0; i < (u.type === 'galeone' ? 2 : 1); i++) for (const x of (u.type === 'galeone' ? [-1, 0, 1, 2] : [0, 1]).map(q => q + Math.min(N - 2, spur(u.x)))) { const to = x >= 0 && x < N && laneTarget(x, foes); if (to) { this.fire(u.type, { ...u, x, bahn: x }, to, dmg, T.fly + i * .35); shot = 1; } }
          }
          else
          for (let i = 0; i < n; i++) { const to = this.aim(u); if (to) { this.fire(u.type, u, to, dmg, T.fly + i * .15, u.mul); shot = 1; } }
          if (!shot) continue;
          u.cd = T.cd * (.92 + .16 * this.rnd()); u.kick = 0;
          if (u.type === 'wasser') for (const v of this.alive(s)) if (v.burn > 0) { v.burn = 0; this.emit('geloescht', { u: v }); }
        }
      }
    }
    if (this.kraft && (this.bossIn -= dt) <= 0) this.bossKraft();
    if ((this.stormIn -= dt) <= 0) {
      this.stormIn = 2; this.emit('blitz', {});
      // Das Gewitter nimmt beiden Kernen denselben Anteil. Der Kern mit mehr Restleben (in Prozent) gewinnt.
      const a = this.core(0), b = this.core(1), p = this.stormP = (this.stormP || .03) + .02;
      const [f, g] = a.hp / a.max < b.hp / b.max ? [a, b] : [b, a];
      this.hurt(f, f.max * p, 'blitz', 0, 1); this.hurt(g, g.max * p, 'blitz', 0, 1);
      if (this.over) return;
    }
    for (const s of this.shots) {
      s.t += dt;
      if (s.t < s.fly) continue;
      s.done = true;
      // Ist das Ziel schon weg, trifft ein gerader Schuss das nächste in der Bahn
      if (s.to.hp <= 0 && TYPES[s.type]?.aim === 'bahn') { const n = laneTarget(s.from.bahn ?? s.to.x, this.alive(s.to.side)); if (n) s.to = n; }
      // Ein gezieltes Geschoss sucht sich ein anderes Gebäude im Zielfeld
      if (s.feld && s.to.hp <= 0) { const n = this.alive(s.to.side).filter(u => imFeld(u, s.feld)); if (n.length) s.to = n[Math.floor(this.rnd() * n.length)]; }
      this.land(s);
      if (this.over) break;
    }
    this.shots = this.shots.filter(s => !s.done);
  }
}
// Turnier: eine Woche geht von Montag bis Sonntag und heißt nach ihrem Montag. Gleicher Text, gleicher Kampf auf jedem Gerät
const tagVor = (tag, n) => { const d = new Date(tag + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const woche = t => { const tag = tagHeute(t); return tagVor(tag, (new Date(tag + 'T12:00:00Z').getUTCDay() + 6) % 7); };
const vorwoche = w => tagVor(w, 7);
const turnierKampf = (a, b, text, name = '') => new Battle(a.parts, burgAlsGegner(b, name), { level: DUELL.level, mod: mods([], [], a.k), mod2: mods([], [], b.k), rnd: zufallAus(text) });

globalThis.Regeln = { WUCHS, feldNr, grenzen, woche, vorwoche, turnierKampf, KOMBI, kombisIn, WETTER, wetterFuer, inselform, HAERTE, HAERTE_MAX, SCHMUCK, pruefeStil, hutVon, GROSS_LEVEL, wahrzeichen, breite, mitte, felder, bahnAbstand, rng, N, LEVELS, LEVEL_MAX, weltBild, festungBauen, START, KURVE, TYPES, PARTS, STUFEN, upCost, worth, SCHATZ, FLUCH, mods, WELTEN, weltOf, FAEHIG, FSTUFE, KRAFT, KLASSEN, REIHENFOLGE, AB_STUFE, SAMMLUNG, START_DECK, DECK_MAX, DECK_MIN, stufeAus, xpFuer, punkteFuer, enemyFor, budgetFor, goldBis, kernHp, reward, weltkarte, zufallAus, mix, tagHeute, tagesPlan, DUELL, duellTeile, burgKosten, pruefeBurg, burgAlsGegner, near, laneTarget, imFeld, feldMitte, Battle };
})();
