// Holt den Stand des Spiels aus dem Prototyp und bindet in index.html Freunde, Schriften und App-Symbol ein.
// Aufruf: node werkzeug/uebernehmen.mjs <Ordner mit sim.js, art.js, profil.js, game.js, index.html>
// Bricht ab, wenn eine Stelle im Prototyp nicht mehr passt, statt etwas Halbes zu schreiben.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const von = process.argv[2], nach = new URL('../public/', import.meta.url).pathname;
if (!von) { console.error('Bitte den Ordner des Prototyps angeben.'); process.exit(1); }
const lies = f => readFileSync(join(von, f), 'utf8');
const ersetze = (s, alt, neu) => { const n = s.split(alt).length - 1; if (n !== 1) throw new Error(`Stelle ${n}-mal statt einmal gefunden: ${alt.slice(0, 80)}`); return s.replace(alt, () => neu); };

let html = lies('index.html');
html = html.replace(/<meta name="claude:search"[^>]*>\n/, '');
html = html.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, '<meta name="description" content="Baue deine Festung auf einer fliegenden Insel und besiege den Drachen in Level 30!">\n<meta name="theme-color" content="#46b9ee">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-180.png">');
if (/https?:\/\//.test(html)) throw new Error('index.html lädt noch etwas von fremden Seiten');
html = ersetze(html, '</style>', '</style>\n<link rel="stylesheet" href="freunde.css">');
html = ersetze(html, '<script src="game.js"></script>', '<script src="freunde.js"></script>\n<script src="game.js"></script>');

for (const f of ['sim.js', 'art.js', 'profil.js', 'game.js']) writeFileSync(nach + f, lies(f));
writeFileSync(nach + 'index.html', html);
console.log('Übernommen nach', nach);
