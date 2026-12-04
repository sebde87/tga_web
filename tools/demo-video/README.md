# Demo-Video neu aufnehmen

Das Video `video/demo.mp4` (und `demo.webm`, `poster.webp`, `untertitel.vtt`) ist eine geskriptete
Bildschirmaufnahme des Demo-Zugangs von TechKalk (Playwright). Es zeigt nur Demodaten:
Demo TGA GmbH, Musterstadt, `example.com`, erfundene Ausschreibungen (`assets/neue-ausschreibungen.sql`)
und ein erfundenes Leistungsverzeichnis (`assets/Demo-LV_Kita_Sonnenweg.x83`).
Die Suche in den Vergabeportalen wird bei der Aufnahme auf diese Demodaten umgeleitet,
die Karten mit Großhändler- und KI-Anbieternamen werden ausgeblendet.

1. TGA_Offering lokal starten: PostgreSQL, Backend auf Port 8000, Frontend als Build mit `vite preview --port 5173`.
2. `./reset.sh` legt eine frische Datenbank mit Demo-Firma an (Pfade im Skript ggf. anpassen).
3. `node record.js` nimmt `out/raw.webm` auf und schreibt die Untertitel-Zeiten nach `out/cues.json`.
4. Kodieren:
   ```bash
   ffmpeg -i out/raw.webm -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 26 -tune stillimage -movflags +faststart -an demo.mp4
   ffmpeg -i out/raw.webm -vf fps=30 -c:v libvpx-vp9 -b:v 0 -crf 40 -row-mt 1 -an demo.webm
   ffmpeg -ss 2.5 -i out/raw.webm -frames:v 1 -c:v libwebp -quality 82 poster.webp
   ```

Die Untertitel sind ins Bild eingebrannt (laufen also auch stumm im Autoplay). `untertitel.vtt` enthält denselben
Text als Spur für Screenreader und Suchmaschinen; die Spur sollte nicht als `default` eingeschaltet sein, sonst steht der Text doppelt da.
