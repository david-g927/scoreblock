# ScoreBlock

**ScoreBlock** ist eine offline-fähige, mobile-first **PWA** zum Tracken von Punkten für Karten- und Brettspiele am Spieltisch – ohne Login, ohne Zettelwirtschaft.

## Features

- **15 maßgeschneiderte Spiele** mit eigener, spielspezifischer Eingabe-UX (Schnell-Buttons, Modifikatoren & Rechner):
  - **Flip 7** (Zahlenkarten-Rechner 0–12, `+2..+10`, `×2`, `Flip 7 +15`, `Bust`, `Freeze`)
  - **Cabo** (Cabo-Ansage, `Kamikaze`, automatischer `100 → 50 Reset`, Fehlansage-Strafe)
  - **Wizard** (2-Schritt-Eingabe Ansagen → Stiche mit Plus/Minus-Regel-Check & Auto-Wertung)
  - **Kniffel / Yahtzee** (kompletter Block mit 1-Tap-Vielfachen, 63er-Bonus-Soll & Extra-Kniffel)
  - **Qwixx** (interaktiver 4-Farben-Ankreuzblock mit Dreieckszahlen-Auto-Wertung, Reihenschloss & Fehlwürfen)
  - **6 nimmt!** (Hornochsen-Schnellbuttons `+1/+2/+3/+5/+7`, Ziel 66)
  - **7 Wonders** (Endwertungs-Block inkl. automatischem Wissenschafts-Rechner `a²+b²+c²+7×Sets`)
  - **Skyjo** (Minuswerte, Aufdecker-Markierung & `×2`-Warnung/Toggle)
  - **Phase 10** (Phasen-Fortschritt 1–10 mit Phasenbeschreibung & Strafpunkte-Schnellbuttons)
  - **UNO** (Sieger- oder Verlierer-Modus + ausklappbarer Karten-Schnellrechner)
  - **Rommé** (`0`, `+10`, `+20` & Hand-Rommé `×2`)
  - **Doppelkopf** (4/5 Spieler mit Aussetzer, Re/Kontra/Solo, Sonderpunkte & Bockrunden-Zähler)
  - **Skat** (3/4 Spieler, Spielwert-Rechner für Farbe/Grand/Null, Direkteingabe & Ramsch)
  - **Skip-Bo** (`+25` Rundensieg + `+5` pro gegnerischer Stock-Karte)
  - **31 / Blitz (Schwimmen)** (3 Leben + „Schwimmen“, 1-Tap Verlierer & `31/Feuer`-Button)
- **Generelle Rundentabelle & Eigene Vorlagen:** Spieler × Runden Block-Layout mit Rechenausdrücken (z.B. `12+8`), eigenen Schnell-Buttons oder Kategorien-Endwertungen.
- **3 umschaltbare Design-Welten (je Hell & Dunkel):** *Spieltisch & Papier*, *Studio Minimal* und *Spieleabend*.
- **Spieltisch-Werkzeuge & Spickzettel:** Startspieler-Ausloser, Würfel-Roller (W6/W10/W20), Zug-Timer mit Gong, Münzwurf sowie Kurzregeln & Punkte-Spickzettel direkt in jeder Partie.
- **Spielgruppen, Statistiken & Exporte:** 1-Tap-Spielgruppen-Presets, nachträglicher Spieler-Beitritt, WhatsApp-/Text-Ergebnis-Export, CSV-Export, Auswertung pro Spiel & **Head-to-Head-Direktvergleich**.
- **Benutzerkonten & SQLite-Datenbank + Live-Share:** Lokale SQLite-Datenbank (`scoreblock.sqlite`) mit Benutzername, gehashtem Passwort (`scrypt`) und dauerhaftem `HttpOnly`-Login-Cookie für geräteübergreifende Synchronisierung (Spieler, Spielgruppen, Partien, Vorlagen & Design-Einstellungen) sowie schreibgeschützte Live-Zuschauer-Ansicht (`/live/<CODE>`) mit QR-Code & SSE-Echtzeit-Updates.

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
