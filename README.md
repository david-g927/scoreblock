# ScoreBlock

**ScoreBlock** ist eine offline-fähige, mobile-first **PWA** zum Tracken von Punkten für Karten- und Brettspiele am Spieltisch – ohne Login, ohne Zettelwirtschaft.

## Features

- **12 maßgeschneiderte Spiele** mit eigener, spielspezifischer Eingabe-UX (Schnell-Buttons, Modifikatoren & Rechner):
  - **Flip 7** (Zahlenkarten-Rechner 0–12, `+2..+10`, `×2`, `Flip 7 +15`, `Bust`, `Freeze`)
  - **Cabo** (Cabo-Ansage, `Kamikaze`, automatischer `100 → 50 Reset`, Fehlansage-Strafe)
  - **Wizard** (2-Schritt-Eingabe Ansagen → Stiche mit Plus/Minus-Regel-Check & Auto-Wertung)
  - **Kniffel / Yahtzee** (kompletter Block mit 1-Tap-Vielfachen, 63er-Bonus-Soll & Extra-Kniffel)
  - **Skyjo** (Minuswerte, Aufdecker-Markierung & `×2`-Warnung/Toggle)
  - **Phase 10** (Phasen-Fortschritt 1–10 mit Phasenbeschreibung & Strafpunkte-Schnellbuttons)
  - **UNO** (Sieger- oder Verlierer-Modus + ausklappbarer Karten-Schnellrechner)
  - **Rommé** (`0`, `+10`, `+20` & Hand-Rommé `×2`)
  - **Doppelkopf** (4/5 Spieler mit Aussetzer, Re/Kontra/Solo, Sonderpunkte & Bockrunden-Zähler)
  - **Skat** (3/4 Spieler, Spielwert-Rechner für Farbe/Grand/Null, Direkteingabe & Ramsch)
  - **Skip-Bo** (`+25` Rundensieg + `+5` pro gegnerischer Stock-Karte)
  - **31 / Blitz (Schwimmen)** (3 Leben + „Schwimmen“, 1-Tap Verlierer & `31/Feuer`-Button)
- **Generelle Rundentabelle (Freier Modus):** Spieler × Runden Block-Layout mit fixierter Summenzeile, Ranking, Geber-Anzeige, Schnell-Buttons & Rechenausdrücken (z.B. `12+8`).
- **Eigene Spielvorlagen:** Rundenbasiert (eigene Schnell-Buttons & Zielpunktzahl) oder als **Kategorien-Block** (für Brettspiel-Endwertungen).
- **Spieltisch-Komfort:** Offline-PWA, Dark & Light Mode, **Screen Wake Lock**, Undo & Runden-Bearbeitung, gespeicherte Spieler, mehrere laufende Partien, Verlauf, Statistiken, SVG-Rundenverlaufsdiagramm sowie JSON Export/Import.
- **Multi-User per Browser-Session-ID:** Jeder Browser erhält eine eigene persistente Session-ID (`X-Session-Id`), sodass mehrere Gruppen gleichzeitig spielen können, ohne sich Namen oder Partien zu überschreiben.
- **Live-Ansicht teilen (URL, 6-stelliger Code & QR-Code):** Jede Partie kann live als schreibgeschützte Zuschauer-Ansicht geteilt werden (`/live/<CODE>`) – inkl. Echtzeit-Updates per Server-Sent Events (SSE).

## Entwicklung

```bash
npm install
npm run dev       # Frontend (Vite, /api Proxy -> :3000)
node server/index.mjs # Backend-Server (Sessions & Live-Share)
npm test          # Frontend- & Backend-Tests
npm run build
```

## Live-App & Deployment

- **Oracle Server / Coolify (vollständig mit Session-Sync & Live-Teilen):** `https://scoreblock.132.226.202.117.sslip.io`
- **1-Klick-Redeploy auf Oracle Server:** `.\scripts\deploy-oracle.ps1`
- **GitHub Pages (statische Offline-PWA):** `https://david-g927.github.io/scoreblock/`
