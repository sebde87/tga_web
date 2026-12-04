# TechKalk – Projekt-Website

Statische Präsentationsseite für TechKalk, die Angebotskalkulation für Gebäudetechnik.
Live: https://sebde87.github.io/tga_web/

- Statische Seiten ohne Build-Schritt: `index.html` (Startseite), `mission.html`, `kontakt.html`, `impressum.html`, `datenschutz.html`, gemeinsames Design in `styles.css`.
- `screenshots/` enthält die Bildschirmfotos, `video/` das Demo-Video (`demo.mp4`/`demo.webm`, `poster.webp`, `untertitel.vtt`). Die Startseite blendet das Video automatisch ein, sobald es dort liegt.
- `kontakt.html#termin` ist die Demo-Terminbuchung: Die nächsten Werktage, Uhrzeit und Format sind vorausgewählt, die Anfrage geht als fertige E-Mail raus. Für Vertriebs-Mails lassen sich Kontaktdaten per Link vorausfüllen, z. B. `kontakt.html?name=Max%20Muster&firma=Muster%20GmbH&email=max@example.com&tel=0123&ort=Musterstadt&gewerk=Elektro&format=online#termin` (weitere Parameter: `team`, `lvs`, `nachricht`, `paket` = start, profi oder business).
- Gelb markierte Platzhalter (Klasse `todo`) in Kontakt, Impressum und Datenschutz müssen vor dem Livegang mit echten Firmendaten ersetzt werden.
- Die Website setzt keine Cookies und lädt nichts von Drittanbietern. Deshalb gibt es keinen Cookie-Banner. Wer Analyse-Tools, externe Schriften oder eingebettete Videos ergänzt, braucht vorher eine Einwilligungslösung.
- `.github/workflows/pages.yml` veröffentlicht jede Änderung auf `main` über GitHub Pages.

Alle Screenshots stammen aus dem Demo-Zugang mit erfundenen Beispieldaten (Musterfirmen, `example.com`).
Es sind keine echten Kunden-, Großhändler-, Preis- oder Zugangsdaten zu sehen. Neue Screenshots bitte ebenfalls nur mit Demodaten erstellen.
