# KI-Coach – Originalbasis und korrigierte Arbeitsfassung

## Änderung vom 2.12.2026: Projekte, dauerhafte Ablage, Verbrauch in Prozent

Von Josef ausdrücklich gewünscht (Veröffentlichung erst nach seinem Ja):

- **Dauerhafte Ablage** (Server 1.2): Chats, Projekte, Fotos und PDFs werden im Google Drive des Kontos gespeichert, unter dem der Coach läuft (Ordner «Lerncoaching ZH – KI-Coach Ablage», pro Person ein Unterordner mit `index.json`, einer Datei pro Chat und den Originaldateien). Zugriff nur mit dem aktiven Code der Person; niemand sieht die Ablage einer anderen Person. Löschen verschiebt in den Drive-Papierkorb. Neue Aktionen: `ablage_laden`, `chat_laden`, `chat_speichern`, `chat_loeschen`, `projekt_speichern`, `projekt_loeschen`, `datei_speichern`, `datei_laden`. Grenzen pro Person: 300 MB, 1500 Dateien, 1000 Chats, 100 Projekte.
- **Seite**: Projektauswahl in der Seitenleiste, Projekt pro Chat wählbar, Chats erscheinen auf jedem Gerät, Fotos und PDFs lassen sich wieder öffnen, der letzte Anhang eines Chats steht für Folgefragen wieder zur Verfügung. Bisher nur lokal gespeicherte Chats werden beim ersten Login einmalig übernommen. Ohne Server 1.2 bleibt alles wie bisher nur auf dem Gerät. Fotobytes kommen nie in den Browserspeicher.
- **Verbrauch** oben rechts nur noch in Prozent des eigenen Monatsguthabens, für alle Rollen.
- **Transparenz**: Login-Hinweis, Datenschutztext und Tipps sagen klar, dass Inhalte gespeichert und für die Leitung einsehbar sind, auch bei Lehrpersonen.
- **Budget**: Standard für Schüler:innen im Sheet auf 4 USD gesetzt (Code-Standard bleibt 3, gilt nur ohne Sheet-Zeile).
- **Einrichtung**: Der Server braucht neu Zugriff auf Google Drive. Nach dem Einfügen des Codes einmal im Editor eine Funktion ausführen und die Berechtigung bestätigen, dann neue Version bereitstellen.
- Tests: `tests/ablage.test.mjs` (Backend mit nachgebildetem Drive, Seite gegen echten Servercode).
- **Kein Anbietername**: Seite, Manifest, Fehlermeldungen und Systemanweisungen nennen weder Anbieter noch Modell, nur «KI». Der Assistent sagt weiterhin immer, dass er eine KI ist. Datenschutz nennt die Empfängerkategorie «spezialisierter KI-Anbieter in den USA» (Art. 19 DSG). Gesamtbudget 100 USD, Kinder 5 USD, Lehrpersonen 13 USD.

## Änderung vom 29.11.2026: Lehrpersonen-Modus und App

Von Josef ausdrücklich freigegeben und zur Veröffentlichung beauftragt:

- **Lehrpersonen** (Rolle «Lehrperson» im Blatt «Zugänge») erhalten den allgemeinen Claude-Assistenten ohne Coaching, auch für Themen ausserhalb von Lerncoaching ZH. Eigene Systemanweisung mit Datum, längere Texte (30’000 Zeichen pro Nachricht, 120’000 im Verlauf), Tabellen in der Anzeige, keine automatische Markierung. Chatinhalte von Lehrpersonen werden standardmässig nicht protokolliert (neue Einstellung «Chatinhalte Lehrpersonen speichern», Standard «Nein»); Zeitpunkt, Tokens und Kosten weiterhin.
- **Schüler:innen** behalten den Lerncoach unverändert, inklusive Zusatzanweisung, Limits, Markierung und Protokoll.
- **Fehlerbehebung Denken**: Sonnet 5.5 denkt standardmässig vor der Antwort, und diese Tokens zählen zu `max_tokens`. Im Live-Test vom 29.11. verbrauchte das Denken bei einer längeren Aufgabe alle 2000 Tokens, und es kam keine Antwort. Jetzt wird vorgängiges Denken ausgeschaltet, wo das Modell es zulässt (Sonnet 5.5: `thinking: between_tools`, Haiku 5.5: `disabled`; Opus 5.5 lässt sich nicht abschalten). Gilt für beide Rollen.
- **Installierbare App** für Handy, Windows und Mac: `coach.webmanifest`, `coach-sw.js` (nur für `coach.html`, nur eigene GET-Dateien, nie Serveranfragen) und Icons unter `assets/app/`. Link «App installieren» mit Anleitung pro Gerät.
- Tests: `tests/lehrpersonen-app.test.mjs`; die Erhaltungstests prüfen weiterhin, dass alles für Schüler:innen dem Original entspricht.

Aktueller Stand: PDF-/Anhangsauftrag auf `codex/ki-coach-pdf-20261117`, ausgehend von veröffentlichtem PR #16. Der vollständige Coach bleibt erhalten. Die nachstehenden älteren Prüfberichte dokumentieren die ursprünglichen Entwurfsphasen; sie sind kein aktueller Veröffentlichungsnachweis. Aktuelle Änderungen und Prüfung: [PDF und Anhänge](review/PDF-ANHAENGE.md).

## Zwei getrennte Fassungen

- `original/`: genau die vier Dateien aus dem gelieferten Claude-ZIP, bytegenau unverändert. `original-sha256.json`, Git-Attribute und fünf Erhaltungsprüfungen sichern den Originalstand.
- `working/`: korrigierte Laufzeitdateien `coach.html` und `Code.gs`. Die veröffentlichten Sitzungs-, Zugangs-, Verbrauchs- und Eingabekorrekturen bleiben erhalten. Root `coach.html` und `working/coach.html` sind identisch. Neu: PDF-Dokumentblöcke, bis fünf Fotos, kostenlose Tokenzählung vor Reservierung und kurzzeitiger Anhangskontext mit Prompt-Caching. Die Originalunterlagen bleiben historische Referenzen.

## Private Vorschau

`node _ki-coach/preview/server.mjs --port 4194` startet ausschliesslich einen lokalen Server. Kein Browser wird geöffnet. `/coach.html` liefert die Arbeitsfassung mit ausschliesslich in dieser privaten Antwort deaktivierter API, `/original/coach.html` das unveränderte Original zum Vergleich. Die Adresse ist nur auf diesem Rechner erreichbar; sie ist keine Cloud-Browser-Sitzung und darf nicht für automatisierte lokale Browserprüfungen verwendet werden.

`DEMO` öffnet den Schüler-, `DEMO-LP` den Lehrpersonenmodus. Beide liefern feste Beispielantworten, keine echte KI. Google Fonts bleiben wie im Original extern. Backend-Aufrufe sind im privaten Server zusätzlich gesperrt. Ausschliesslich erfundene Eingaben verwenden. Budgetreservierung und Sheets-Speicherung werden getrennt mit nachgebildeten Diensten getestet, nicht durch die reine Demo bewiesen.

## Nachweise

- [Aktuelle Zugangskorrekturen und Prüfnachweise](review/ZUGANG-UND-CODEERSATZ.md)
- [Gemeinsame Geräte](review/GEMEINSAME-GERAETE.md)
- [Codeersatz und Verbrauch](review/CODEERSATZ.md)
- [Unabhängiger Schlussreview](review/SCHLUSSREVIEW-ZUGANG.md)
- [Vorbereiteter erster Texttest, noch nicht ausgeführt](review/ERSTER-TEXTTEST.json)
- [Vorherige drei Korrekturen und übrige offene Punkte](review/KORREKTUREN.md)
- [Arbeitsfassung Backend](review/ARBEITSFASSUNG-BACKEND.md)
- [Arbeitsfassung Frontend](review/ARBEITSFASSUNG-FRONTEND.md)
- [Ursprüngliche Bestandsprüfung](review/ERGEBNIS.md) mit getrennten Originalbefunden und Anbieterquellen

Tests mit Node 24: `node --test _ki-coach/tests/*.test.mjs`. Die DOM-Prüfungen verwenden Linkedom; alternativ `COACH_DEPENDENCY_ROOT` auf einen Ordner mit `package.json` und Linkedom setzen. Die notwendige PDF-Normalisierung verwendet lokal vendorte pdf-lib 1.17.1 mit Lizenz und verifizierter Paket-Prüfsumme unter `assets/vendor/`. Kein Laufzeit-CDN und kein Frameworkwechsel.

Die Originaltests mit `FINDING` bzw. `Known defect` reproduzieren weiterhin absichtlich Originalfehler. Die neuen `working-*`-Prüfungen testen die Korrekturen positiv und getrennt. Eine gemeinsame grüne Gesamtausgabe bedeutet keine fehlerfreie Originalversion und keine Google-/Claude-/Browserabnahme.

## Veröffentlichung und Grenzen

Der PDF-/Anhangsauftrag ist ausdrücklich für Merge und Veröffentlichung am bestehenden Coach-Deployment freigegeben. Google-Zuordnung, Sicherungen und Testzugangsdaten bleiben privat ausserhalb des Repositorys. Das Anmeldeformular, Portal und die übrigen Website-/PDF-Inhalte bleiben unberührt. Die vier Originaldateien bleiben bytegleich. Keine Einrichtung und keine neuen Tabellen oder Deployments. Der echte Abnahmetest ist auf zwei erfundene Aufgabenaufrufe und zusammen weniger als 0.10 USD begrenzt. Browserprüfungen laufen ausschliesslich auf kostenlosen isolierten GitHub-Cloud-Runnern mit erfundenen Daten und abgefangenen Backendantworten.
