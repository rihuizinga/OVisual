/** Hoog en laag zijn dezelfde vrije stem, anders ingesproken; zie `scripts/stemmen/banken.ts`. */
export type Bank = 'laag' | 'hoog';

interface Stem {
  bank: Bank;
  /** Sneller afspelen: hoger en vlotter. */
  tempo: number;
}

/**
 * Er is één vrije stem, dus hoogstens drie sprekers die je echt uit elkaar houdt. Ze horen bij niemand in het bijzonder en doen geen
 * bestaand mens na. Alle anderen praten met tekst en zachte, onverstaanbare klanken.
 */
export const STEMMEN = {
  man: { bank: 'laag', tempo: 1.02 }, vrouw: { bank: 'hoog', tempo: 1 }, oudere: { bank: 'laag', tempo: 0.88 },
} as const satisfies Record<string, Stem>;

export type Stemnaam = keyof typeof STEMMEN;

/** Hoe iemand praat; per personage steeds dezelfde. */
export interface Stemkleur {
  /** Rond 1; hoger is een hogere stem. */
  hoogte: number;
  /** Lettergrepen per seconde. */
  tempo: number;
  /** Hoe sterk de toon beweegt, van 0 tot 1. */
  zang: number;
  /** Je botst tegen iemand: dan komt er eerst een korte "oef" of "hé" uit. */
  schrikt?: boolean;
}

export interface Spreker {
  id: string | number;
  /** Alleen voor wie je verstaanbaar wilt laten praten. */
  stem?: Stemnaam;
  /** Hoe iemand mompelt zonder opname; anders volgt dat uit `id`. */
  kleur?: Stemkleur;
  /** Roept door de hal: dan versta je het van veel verder. */
  roept?: boolean;
}

export const stemVan = ({ stem }: Spreker): Stem | null => (stem ? STEMMEN[stem] : null);

/**
 * De gesprekken met een opname, en wie ze zegt. Geef de figuur deze stem als hij erbij past; zonder stem blijven het zachte klanken.
 * Kies vooral wat je op een station vaak tegenkomt: samen onder de 10 MB, want dit staat voor altijd in git.
 */
export const EERSTE_SET: Readonly<Record<string, Stemnaam>> = {
  fluitje: 'man', 'slechte-dag-conducteur': 'vrouw', 'zelfde-vraag': 'vrouw', 'gevonden-spullen': 'man', kauwgom: 'man',
  'natte-vloer': 'vrouw', 'krant-voor-een': 'oudere', 'vaste-klant': 'vrouw', 'naam-op-beker': 'man', 'zelfscan-truus': 'vrouw',
  'duif-op-het-perron': 'oudere', breier: 'vrouw', 'raam-of-gangpad': 'man', 'bang-voor-roltrap': 'vrouw', 'complimenten-ruil': 'man',
};

/** Twee voorbijgangers praten om en om: eerst de lage stem, dan de hoge. */
export const OM_EN_OM = ['man', 'vrouw'] as const satisfies readonly Stemnaam[];

/** Wat een medewerker roept als er iemand zonder inchecken door een poortje gaat; zet dit ook in het spreekwolkje. */
export const ROEP = 'Hé, inchecken!';
/** Eigen bestand met deze ene zin. */
export const ROEPGESPREK = 'poort';
