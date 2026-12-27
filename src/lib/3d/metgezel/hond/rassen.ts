/** Vier soorten honden, van klein tot groot. Maten in meters; geen echte rasstandaard, wel herkenbaar. */
export const HONDEN = ['teckel', 'terrier', 'retriever', 'herder'] as const;
export type Hondsoort = (typeof HONDEN)[number];

export interface Hondmaat {
  /** Van de grond tot de schouder, en van de schouder tot de heup. */
  hoog: number;
  lang: number;
  borst: number;
  /** Dikte van een poot, en hoe ver de poten uit elkaar staan. */
  poot: number;
  spoor: number;
  nek: number;
  kop: number;
  snuit: number;
  oren: 'hangt' | 'staat' | 'tipt';
  staart: { lang: number; op: number; dik: number };
  /** Hoeveel langer het haar onder de buik en aan de staart is. */
  ruig: number;
  vachten: readonly [vacht: string, buik: string][];
}

export const HONDMAAT: Record<Hondsoort, Hondmaat> = {
  teckel: {
    hoog: 0.235, lang: 0.37, borst: 0.084, poot: 0.024, spoor: 0.055, nek: 0.13, kop: 0.056, snuit: 0.085, oren: 'hangt',
    staart: { lang: 0.2, op: 0.05, dik: 0.014 }, ruig: 0,
    vachten: [['#6b3a1f', '#8a5430'], ['#2a2421', '#8a5430'], ['#94633a', '#a97a4e']],
  },
  terrier: {
    hoog: 0.33, lang: 0.27, borst: 0.09, poot: 0.026, spoor: 0.058, nek: 0.13, kop: 0.062, snuit: 0.065, oren: 'tipt',
    staart: { lang: 0.13, op: 1.1, dik: 0.014 }, ruig: 0.35,
    vachten: [['#e6ddcb', '#efe8da'], ['#a8794a', '#d9c4a0'], ['#4d4a48', '#8c8780']],
  },
  retriever: {
    hoog: 0.56, lang: 0.46, borst: 0.152, poot: 0.04, spoor: 0.098, nek: 0.2, kop: 0.09, snuit: 0.115, oren: 'hangt',
    staart: { lang: 0.38, op: 0.15, dik: 0.026 }, ruig: 0.5,
    vachten: [['#c9a06a', '#dcc197'], ['#242120', '#2f2b29'], ['#5b3a25', '#6d4a32']],
  },
  herder: {
    hoog: 0.61, lang: 0.49, borst: 0.15, poot: 0.037, spoor: 0.092, nek: 0.21, kop: 0.088, snuit: 0.13, oren: 'staat',
    staart: { lang: 0.4, op: -0.6, dik: 0.034 }, ruig: 0.7,
    vachten: [['#4a3b2e', '#b08a5a'], ['#9a7244', '#c7a576'], ['#d8d2c4', '#e8e4da']],
  },
};

/** Waar de poten aan het lijf zitten, en hoe hoog. */
export const heuphoogte = ({ hoog, borst }: Hondmaat) => hoog - borst * 0.55;
