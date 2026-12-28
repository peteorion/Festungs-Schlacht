# Festungs-Schlacht

Browserspiel für Handy, Tablet und Computer, mit Freundescodes und gemeinsamer Bestenliste.
Das Spiel liegt in `public`, der kleine Freunde-Server in `netlify/functions`.

## Ins Internet bringen (GitHub und Netlify)

1. Auf github.com ein Repository anlegen, zum Beispiel `Festungs-Schlacht`. Es darf privat sein.
2. Den **Inhalt** dieses Ordners hochladen („Add file“, dann „Upload files“), nicht den Ordner selbst.
   Im Repository müssen `netlify.toml`, `package.json`, `public` und `netlify` sofort zu sehen sein.
3. Bei app.netlify.com ein neues Projekt hinzufügen, „Import an existing project“ wählen, dann GitHub und das Repository.
4. Alle Einstellungen so lassen, wie Netlify sie aus `netlify.toml` übernimmt, und veröffentlichen.

Danach veröffentlicht Netlify jede Änderung im Repository von selbst. Schlüssel oder Datenbanken müssen nicht eingerichtet werden.

**Wichtig:** Den Ordner bei Netlify nur hineinzuziehen (Netlify Drop) reicht nicht. Dann fehlt der Freunde-Server.

## Freunde ausprobieren

1. Das Spiel auf zwei Geräten öffnen und auf beiden im Startbild auf „Freunde“ tippen. Jedes Gerät hat einen eigenen Code, etwa `BLAU-TIGER-47`.
2. Auf dem ersten Gerät den Code des zweiten eintragen, einen Namen vergeben und die Anfrage schicken.
3. Auf dem zweiten Gerät einen Namen vergeben und annehmen.
4. In der Bestenliste stehen jetzt die Ergebnisse von beiden, unter den Namen, die ihr euch gegeben habt.

Gut zu wissen:

- Code, Freunde und Spielstand gehören zum Browser auf dem jeweiligen Gerät. Wer die Browserdaten löscht, fängt neu an.
- Auf iPhone und iPad hat die Fassung auf dem Home-Bildschirm einen eigenen Speicher. Am besten zuerst zum Home-Bildschirm hinzufügen und dann nur noch von dort spielen.
- Punkte werden auf dem Gerät gezählt. Der Server lehnt nur unmögliche Werte ab, Schummeln unter Freunden kann er nicht ganz verhindern.

## Reise des Tages und Duelle

- **Reise des Tages:** Alle bekommen am selben Tag (deutsche Zeit) dieselbe Karte, dieselben Gegner und dieselben Kartenangebote. Jeder hat einen Versuch.
- **Sammelbuch, Schmuck, Härtestufen:** Kombinationen, freigeschalteter Schmuck und Härte gehören wie der Spielstand zum Gerät.
- **Duelle:** Unter „Freunde“ eine Duell-Festung bauen, alle haben dafür 1000 Gold. Freunde greifen sie an, auch wenn du nicht spielst. Jede Fassung einer Festung zählt nur einmal als besiegt.

## Was auf dem Server liegt

Netlify Blobs, Bereich `festungs-schlacht`:

- zufällige Gerätenummer und ein Prüfwert des Geräteschlüssels
- Freundescode und wer mit wem befreundet ist
- die zehn besten Reisen (Klasse, Level, Punkte, Zeitpunkt, Härte, benutzte Optionen)
- die Duell-Festung, dazu die letzte aus einer früheren Woche für die Wertung des Turniers
- Ergebnis der Reise des Tages und Ausgang der Duelle
- ein Zähler gegen zu viele Anfragen

Keine Namen, keine E-Mail-Adressen, keine freien Texte. Das Spiel meldet ein Gerät erst an, wenn jemand „Freunde“ öffnet.
Netlify selbst verarbeitet wie jeder Webhoster IP-Adressen. Wer die Seite betreibt, ist für den Datenschutz verantwortlich.

## Weiterentwickeln

- `npm install`, dann `npm start`: Spiel und Server auf dem eigenen Computer
- `npm test`: prüft den Freunde-Server
- `node werkzeug/uebernehmen.mjs <Ordner>`: übernimmt einen neuen Stand des Prototyps. Danach nichts in `sim.js`, `art.js`, `profil.js`, `game.js` und `index.html` von Hand ändern, denn das würde beim nächsten Übernehmen überschrieben. Die Freunde stecken in `freunde.js` und `freunde.css`.

Schriften: Baloo 2 und Lilita One, freie Lizenz (SIL OFL), Texte in `public/schrift`.

## Das ist neu

Nach einem Update zeigt das Spiel einmal, was sich geändert hat. Die Liste heißt `NEUES` und steht in `game.js`. Bei jedem Update kommt oben ein Eintrag mit der nächsten Nummer `v` dazu.
