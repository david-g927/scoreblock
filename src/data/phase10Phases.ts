export interface Phase10PhaseInfo {
  number: number;
  title: string;
  short: string;
}

export const PHASE10_PHASES: Phase10PhaseInfo[] = [
  { number: 1, title: '2 Drillinge', short: '2× Drilling' },
  { number: 2, title: '1 Drilling + 1 Viererfolge', short: 'Drilling + 4er-Folge' },
  { number: 3, title: '1 Vierling + 1 Viererfolge', short: 'Vierling + 4er-Folge' },
  { number: 4, title: '1 Siebenerfolge', short: '7er-Folge' },
  { number: 5, title: '1 Achterfolge', short: '8er-Folge' },
  { number: 6, title: '1 Neunerfolge', short: '9er-Folge' },
  { number: 7, title: '2 Vierlinge', short: '2× Vierling' },
  { number: 8, title: '7 Karten einer Farbe', short: '7× eine Farbe' },
  { number: 9, title: '1 Fünfling + 1 Zwilling', short: '5er + Paar' },
  { number: 10, title: '1 Fünfling + 1 Drilling', short: '5er + Drilling' },
];
