import { feestmaand } from '../../piano/seizoen';

/** Hoe de rechterhand een akkoord uitstrooit over de maat. */
export type Tokkel = 'golf' | 'wals' | 'rustig';

/** Een deel van een stuk. Noten staan er als bij de piano: toon, octaaf en tellen. Per maat hoort er één akkoord bij. */
export interface Gitaardeel {
  melodie: string;
  akkoorden: string;
}

export interface Gitaarstuk {
  id: string;
  naam: string;
  /** Wie het schreef, zodat je ziet dat het van iedereen is. */
  maker: string;
  /** Tellen per maat en per minuut. */
  maat: 3 | 4;
  tempo: number;
  tokkel: Tokkel;
  delen: readonly Gitaardeel[];
  /** Alleen rond de kerst. */
  kerst?: true;
}

const CANON_RUSTIG: Gitaardeel = {
  melodie: 'E5:2 D5:2 C5:2 B4:2 A4:2 G4:2 A4:2 B4:2 C5:2 B4:2 A4:2 G4:2 F4:2 E4:2 F4:2 D4:2',
  akkoorden: 'C G Am Em F C F G',
};
const CANON_VLOT: Gitaardeel = {
  melodie: 'C5 E5 G5 F5 E5 C5 E5 D5 C5 A4 C5 G4 F4 A4 G4 B4 C5 G4 C5 E5 D5 B4 D5 G5 C5 A4 C5 E5 D5 C5 B4 D5 ',
  akkoorden: 'C C Am C G G Am G',
};
const CANON_SLOT: Gitaardeel = {
  melodie: 'E5:1.5 C5:.5 D5 E5 D5:1.5 B4:.5 C5 D5 C5:1.5 A4:.5 B4 C5 B4:1.5 G4:.5 A4 B4 '
    + 'A4:1.5 F4:.5 G4 A4 G4:1.5 E4:.5 G4 C5 A4 C5 B4 A4 G4 A4 B4 D5',
  akkoorden: 'C G Am Em F C F G',
};

const MOUWEN_A = 'A4 C5:2 D5 E5:1.5 F5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4';
const MOUWEN_B = 'G5:3 G5:1.5 F#5:.5 E5 D5:2 B4 G4:1.5 A4:.5 B4';
/** De wijs begint een tel voor de maat; die tel staat bij de maat ervoor. */
const MOUWEN: readonly Gitaardeel[] = [
  {
    melodie: `r:2 ${MOUWEN_A} C5:2 A4 A4:1.5 G#4:.5 A4 B4:2 G#4 E4:2 ${MOUWEN_A} C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3 A4:3`,
    akkoorden: 'Am Am C G G Am Am E E Am C G G Am E Am Am',
  },
  {
    melodie: `${MOUWEN_B} C5:2 A4 A4:1.5 G#4:.5 A4 B4:2 G#4 E4:3 ${MOUWEN_B} C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 A4:3 A4:3`,
    akkoorden: 'C C G G Am Am E E C C G G Am E Am Am',
  },
];

/** Deze twee zijn van onszelf. */
const GRACHT_A: Gitaardeel = {
  melodie: 'G4 B4 D5:2 E5:1.5 D5:.5 B4:2 C5 E5 D5 C5 B4:3 r G4 B4 D5:2 G5:1.5 E5:.5 D5:2 C5 B4 A4 F#4 G4:3 r',
  akkoorden: 'G Em C G G Em D G',
};
const GRACHT_B: Gitaardeel = {
  melodie: 'E5:2 G5 E5 D5:2 B4:2 C5 D5 E5 C5 D5:3 r E5:2 G5 E5 D5 B4 G4:2 A4 C5 B4 A4 G4:3 r',
  akkoorden: 'Em G Am D Em G D G',
};
const REGEN_A: Gitaardeel = {
  melodie: 'A4 C5 E5 D5:2 C5 B4 D5 G5 E5:3 F5 E5 D5 C5:2 A4 B4 C5 B4 A4:3',
  akkoorden: 'Am Dm G C Dm Am E Am',
};
const REGEN_B: Gitaardeel = {
  melodie: 'G5:2 E5 C5 D5 E5 F5:2 D5 B4:3 E5:2 C5 A4 B4 C5 B4 A4 G#4 A4:3',
  akkoorden: 'C C Dm G Am F E Am',
};

const STILLE: readonly Gitaardeel[] = [
  { melodie: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3', akkoorden: 'C C C C G G C C' },
  { melodie: 'A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3', akkoorden: 'F F C C F F C C' },
  { melodie: 'D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:3 C4:3', akkoorden: 'G G C C C G C C' },
];
/** Alleen het refrein. */
const BELLEN: Gitaardeel = {
  melodie: 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2',
  akkoorden: 'C C C C F C D G',
};
const BELLEN_SLOT: Gitaardeel = {
  melodie: 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4',
  akkoorden: 'C C C C F C G C',
};

/** Alle makers zijn meer dan zeventig jaar dood of onbekend, en de zettingen zijn van onszelf: iedereen mag dit spelen. */
export const GITAARSTUKKEN: readonly Gitaarstuk[] = [
  {
    id: 'canon', naam: 'Canon', maker: 'Johann Pachelbel, rond 1690', maat: 4, tempo: 92, tokkel: 'golf',
    delen: [CANON_RUSTIG, CANON_SLOT, CANON_VLOT, CANON_RUSTIG],
  },
  {
    id: 'greensleeves', naam: 'Greensleeves', maker: 'Oude Engelse wijs, 1580', maat: 3, tempo: 112, tokkel: 'wals', delen: MOUWEN,
  },
  {
    id: 'gracht', naam: 'Langs de gracht', maker: 'Voor OVisual gemaakt, 2026', maat: 4, tempo: 100, tokkel: 'golf',
    delen: [GRACHT_A, GRACHT_B, GRACHT_A],
  },
  {
    id: 'regen', naam: 'Na de regen', maker: 'Voor OVisual gemaakt, 2026', maat: 3, tempo: 104, tokkel: 'rustig',
    delen: [REGEN_A, REGEN_B, REGEN_A, REGEN_B],
  },
  {
    id: 'stille-nacht', naam: 'Stille nacht', maker: 'Franz Xaver Gruber, 1818', maat: 3, tempo: 96, tokkel: 'wals',
    delen: STILLE, kerst: true,
  },
  {
    id: 'jingle-bells', naam: 'Jingle Bells', maker: 'James Lord Pierpont, 1857', maat: 4, tempo: 152, tokkel: 'golf',
    delen: [BELLEN, BELLEN_SLOT], kerst: true,
  },
];

/** Wat er nu op het programma staat: rond de kerst om en om een kerstlied. */
export function gitaarstukkenOp(moment: number): readonly Gitaarstuk[] {
  const gewoon = GITAARSTUKKEN.filter(({ kerst }) => !kerst);
  if (!feestmaand(moment)) return gewoon;
  const kerst = GITAARSTUKKEN.filter((stuk) => stuk.kerst);
  return gewoon.flatMap((stuk, i) => (i < kerst.length ? [kerst[i]!, stuk] : [stuk]));
}
