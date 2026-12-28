export interface GameRuleSheet {
  title: string;
  goal: string;
  scoring: string[];
  specials?: { label: string; detail: string }[];
  tip?: string;
}

export const GAME_RULES: Record<string, GameRuleSheet> = {
  general: {
    title: 'Freie Rundentabelle',
    goal: 'Flexibler Wertungsblock für jedes beliebige Spiel – höchste oder niedrigste Punktzahl gewinnt.',
    scoring: [
      'Jede Zeile entspricht einer Runde, jede Spalte einem Spieler.',
      'Du kannst direkt Rechenausdrücke eintippen, z.B. 12+8+5 oder 15×2.',
      'Tippe auf eine beliebige vergangene Runde, um sie nachträglich zu korrigieren.',
    ],
  },
  flip7: {
    title: 'Flip 7 – Kurzregeln',
    goal: 'Erreiche als Erste:r 200 Punkte (höchste Punktzahl am Rundenende gewinnt).',
    scoring: [
      'Zahlenkarten 0–12 zählen ihren aufgedruckten Wert.',
      '×2 verdoppelt zuerst die Summe deiner Zahlenkarten.',
      'Modifikatoren (+2, +4, +6, +8, +10) werden danach addiert.',
      'Flip 7: Bei 7 verschiedenen Zahlenkarten endet die Runde sofort mit +15 Bonus.',
      'Bust: Zieht man eine Zahl doppelt (ohne Second Chance), gibt es 0 Punkte für die Runde.',
    ],
    specials: [
      { label: 'Second Chance', detail: 'Schützt einmalig vor einer doppelten Zahlenkarte.' },
      { label: 'Freeze', detail: 'Der betroffene Spieler sichert sofort seine Punkte und steigt aus der Runde aus.' },
      { label: 'Flip Three', detail: 'Der gewählte Spieler muss 3 Karten hintereinander aufdecken.' },
    ],
  },
  cabo: {
    title: 'Cabo – Kurzregeln',
    goal: 'Sammle möglichst wenige Punkte. Das Spiel endet, sobald jemand über 100 Punkte kommt.',
    scoring: [
      'Cabo angesagt & niedrigste Punktzahl: 0 Punkte für den Ansager.',
      'Cabo angesagt & jemand hat weniger: eigene Punkte + Strafpunkte (Standard +10).',
      '100 → 50 Reset: Landet man exakt auf 100 Punkten, fällt man zurück auf 50.',
      'Kamikaze (2× 12 und 2× 13 = 50): Ansager 0 Punkte, alle anderen +50 Punkte!',
    ],
    specials: [
      { label: '7 oder 8 (Peek)', detail: 'Eine eigene verdeckte Karte anschauen.' },
      { label: '9 oder 10 (Spy)', detail: 'Eine gegnerische verdeckte Karte anschauen.' },
      { label: '11 oder 12 (Swap)', detail: 'Eine eigene Karte blind mit einer gegnerischen tauschen.' },
    ],
  },
  wizard: {
    title: 'Wizard – Kurzregeln',
    goal: 'Sage jede Runde genau voraus, wie viele Stiche du machst. Meiste Punkte nach 60 / Spieler Runden gewinnen.',
    scoring: [
      'Ansage exakt getroffen: +20 Punkte plus +10 Punkte pro gemachtem Stich.',
      'Ansage verfehlt: −10 Punkte pro Stich Abweichung (egal ob zu viel oder zu wenig).',
      'Plus/Minus-Regel: Die Summe aller Ansagen darf nicht der Kartenanzahl entsprechen.',
    ],
    specials: [
      { label: 'Zauberer (Z)', detail: 'Sticht immer – bei mehreren Zauberern gewinnt der zuerst gespielte.' },
      { label: 'Narr (N)', detail: 'Verliert immer (außer es liegen ausschließlich Narren).' },
    ],
  },
  kniffel: {
    title: 'Kniffel / Yahtzee – Wertung',
    goal: 'Fülle alle 13 Felder mit maximaler Punktzahl.',
    scoring: [
      'Oberer Teil (1er–6er): Ab 63 Punkten gibt es +35 Bonus (entspricht je 3× jeder Zahl).',
      'Dreier- / Viererpasch & Chance: Summe aller 5 Würfel.',
      'Full House: 25 Punkte · Kl. Straße: 30 Punkte · Gr. Straße: 40 Punkte · Kniffel: 50 Punkte.',
      'Jeder weitere Kniffel (nachdem Kniffel mit 50 belegt ist): +100 Bonus (anpassbar).',
    ],
  },
  skyjo: {
    title: 'Skyjo – Kurzregeln',
    goal: 'Möglichst wenige Punkte! Spiel endet, sobald jemand 100 Punkte erreicht.',
    scoring: [
      'Kartenwerte reichen von −2 bis +12.',
      '3 identische Karten in einer Spalte werden komplett abgeräumt (0 Punkte).',
      'Aufdecker-Regel: Wer zuerst alle 12 Karten aufdeckt, muss die alleinige niedrigste Punktzahl haben – sonst werden seine positiven Rundenpunkte verdoppelt (×2)!',
    ],
  },
  phase10: {
    title: 'Phase 10 – Phasen & Kartenwerte',
    goal: 'Schaffe als Erste:r alle 10 Phasen. Bei Gleichstand zählen die wenigsten Strafpunkte.',
    scoring: [
      'Karten 1–9: je 5 Strafpunkte · Karten 10–12: je 10 Strafpunkte.',
      'Aussetzen-Karte: 15 Strafpunkte · Joker: 25 Strafpunkte.',
    ],
    specials: [
      { label: 'Phase 1–5', detail: '1: 2 Drillinge · 2: Drilling + 4er-Folge · 3: Vierling + 4er-Folge · 4: 7er-Folge · 5: 8er-Folge' },
      { label: 'Phase 6–10', detail: '6: 9er-Folge · 7: 2 Vierlinge · 8: 7× eine Farbe · 9: 5er + Paar · 10: 5er + Drilling' },
    ],
  },
  uno: {
    title: 'UNO – Kartenwerte',
    goal: 'Im Klassikmodus sammelt der Rundensieger die Handkarten der Gegner bis 500 Punkte (oder Verlierer sammeln Minuspunkte).',
    scoring: [
      'Zahlenkarten 0–9: aufgedruckter Wert.',
      'Aktionskarten (+2, Aussetzen, Richtungswechsel): je 20 Punkte.',
      'Farbwahl & +4 Farbwahl: je 50 Punkte.',
    ],
  },
  romme: {
    title: 'Rommé – Kartenwerte',
    goal: 'Lege alle Handkarten ab (0 Punkte). Verlierer notieren ihre restlichen Handkarten als Minuspunkte.',
    scoring: [
      'Zahlenkarten 2–10: aufgedruckter Wert.',
      'Bube, Dame, König: je 10 Punkte · Ass: 11 (bzw. 10) Punkte.',
      'Joker auf der Hand: 20 Punkte.',
      'Hand-Rommé (alle Karten in einem Zug abgelegt): Punkte aller Gegner werden verdoppelt (×2)!',
    ],
  },
  doppelkopf: {
    title: 'Doppelkopf – Wertung',
    goal: 'Re (Kreuz-Damen) gegen Kontra – 121 Augen zum Sieg (Kontra gewinnt auch bei 120:120 gegen die Alten).',
    scoring: [
      'Gewonnen: 1 Punkt · Keine 90 / 60 / 30 / Schwarz: je +1 Punkt.',
      'Ansagen (Re/Kontra): +2 Punkte · Absagen (Keine 90/60/30/Schwarz): je +1 Punkt.',
      'Sonderpunkte: Gegen die Alten (+1), Doppelkopf ≥40 Augen (+1), Fuchs gefangen (+1), Karlchen (+1).',
      'Solo: Solist erhält 3× Spielwert, Gegner je −1× (bzw. umgekehrt bei Verlust).',
    ],
    tip: 'Bockrunden verdoppeln (×2) den gesamten Spielwert der Runde!',
  },
  skat: {
    title: 'Skat – Reizwert & Berechnung',
    goal: 'Alleinspieler benötigt mindestens 61 von 120 Augen (Schneider ab 90, Schwarz bei allen Stichen).',
    scoring: [
      'Grundwerte: ♦ Karo 9 · ♥ Herz 10 · ♠ Pik 11 · ♣ Kreuz 12 · Grand 24.',
      'Faktor = Spitzen (Mit/Ohne) + 1 (Spiel) + Hand/Schneider/Schwarz/Angesagt/Ouvert.',
      'Nullspiele: Null 23 · Null Hand 35 · Null Ouvert 46 · Null Ouvert Hand 59.',
      'Verlorenes Spiel zählt doppelt negativ (× −2).',
    ],
  },
  skipbo: {
    title: 'Skip-Bo – Punktevariante',
    goal: 'Leere deinen Spielerstapel zuerst. Meiste Punkte bis 500 gewinnen.',
    scoring: [
      'Rundensieger erhält +25 Punkte Grundbonus.',
      'Zusätzlich +5 Punkte für jede noch auf den gegnerischen Spielerstapeln verbliebene Karte.',
    ],
  },
  blitz31: {
    title: '31 / Blitz (Schwimmen)',
    goal: 'Überlebe als Letzte:r mit deinen 3 Leben (+ „Schwimmen“ als letzte Chance).',
    scoring: [
      'Höchste Summe einer Farbe zählt (Ass = 11, Bild = 10, Zahlen = Wert).',
      'Drei Gleiche (z.B. 3× 8) zählen 30,5 Punkte.',
      '31 (Feuer) beendet die Runde sofort – alle anderen verlieren 1 Leben!',
      'Nach Verlust des letzten Lebens „schwimmt“ man (0 Leben); noch eine Niederlage = ausgeschieden.',
    ],
  },
  qwixx: {
    title: 'Qwixx – Wertungstabelle',
    goal: 'Kreuze von links nach rechts möglichst viele Zahlen an. Spiel endet bei 2 abgeschlossenen Reihen oder 4 Fehlwürfen.',
    scoring: [
      'Kreuze pro Farbreihe zählen als Dreieckszahlen: 1→1 · 2→3 · 3→6 · 4→10 · 5→15 · 6→21 · 7→28 · 8→36 · 9→45 · 10→55 · 11→66 · 12→78.',
      'Ab 5 Kreuzen in einer Reihe darf die letzte Zahl (12 bzw. 2) inkl. Schloss (+1 Zusatzkreuz) angekreuzt werden.',
      'Jeder Fehlwurf gibt −5 Punkte (max. 4 Fehlwürfe = −20).',
    ],
  },
  sechsnimmt: {
    title: '6 nimmt! – Kurzregeln',
    goal: 'Sammle möglichst wenige Hornochsen! Das Spiel endet, sobald jemand 66 Hornochsen erreicht.',
    scoring: [
      'Jede Karte zeigt 1–7 Hornochsen (Standard: 1 · Endziffer 5: 2 · Zehner: 3 · Schnapszahl: 5 · Karte 55: 7).',
      'Wer die 6. Karte an eine Reihe legt, muss die ersten 5 Karten als Strafpunkte nehmen.',
      'Wer eine niedrigere Karte als alle Reihen spielt, wählt eine Reihe und nimmt deren Hornochsen.',
    ],
  },
  sevenwonders: {
    title: '7 Wonders – Endwertung',
    goal: 'Meiste Siegpunkte über 7 Wertungskategorien gewinnen.',
    scoring: [
      'Militär: Summe aus Konfliktmarkern (+1/+3/+5 bzw. −1).',
      'Schatzkammer: 1 Punkt pro 3 volle Münzen.',
      'Wunder, Zivil (blau), Handel (gelb) & Gilden (lila): direkt aufgedruckte Siegpunkte.',
      'Wissenschaft (grün) wird automatisch berechnet: a² + b² + c² + 7 × komplette 3er-Sets!',
    ],
  },
};
