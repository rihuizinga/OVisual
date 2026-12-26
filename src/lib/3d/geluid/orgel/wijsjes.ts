/** Een stukje van een wijsje. Noten staan er als bij de piano: toon, octaaf en tellen. Per maat hoort er één akkoord bij. */
export interface Deel {
  melodie: string;
  akkoorden: string;
  /** Het klokkenspel speelt mee. */
  klok?: boolean;
  /** Ook de pijpen een octaaf hoger gaan open. */
  hoog?: boolean;
}

export interface Wijsje {
  naam: string;
  /** Wie het schreef, zodat je ziet dat het van iedereen is. */
  bron: string;
  /** Tellen per maat en per minuut. */
  maat: 2 | 3 | 4;
  tempo: number;
  delen: readonly Deel[];
}

const MARS_A: Deel = {
  melodie: 'E5 G5:.5 G5:.5 C6 G5 E5:.5 F5:.5 G5:.5 E5:.5 C5 r D5 G5:.5 G5:.5 B5 G5 D5:.5 E5:.5 F5:.5 D5:.5 B4 r '
    + 'C5:.5 D5:.5 E5:.5 F5:.5 G5 C6 A5:1.5 B5:.5 C6 A5 G5:.5 F5:.5 E5:.5 D5:.5 G5 B4 C5 E5 C5 r',
  akkoorden: 'C C G G C F G C',
};
const MARS_B: Deel = {
  melodie: 'A5:2 C6:2 A5:.5 G5:.5 F5:.5 G5:.5 A5:2 G5:2 E5:2 G5:.5 F5:.5 E5:.5 F5:.5 G5:2 '
    + 'A5 A5 D6:1.5 C6:.5 C6:.5 B5:.5 C6:.5 G5:.5 E5:2 D5:.5 E5:.5 F#5:.5 G5:.5 A5 F#5 G5 B5 D6 r',
  akkoorden: 'F F C C F C D G',
};

const AUGUSTIN_EIND = 'G5:.75 A5:.25 G5 F5 E5 C5 C5 D5:2 G4 C5:3';
const AUGUSTIN_A: Deel = { melodie: `G5:.75 A5:.25 G5 F5 E5 C5 C5 D5 G4 G4 E5 C5 C5 ${AUGUSTIN_EIND}`, akkoorden: 'C C G C C C G C' };
const AUGUSTIN_B: Deel = { melodie: `D5 G4 G4 E5 C5 C5 D5 G4 G4 E5 C5 C5 ${AUGUSTIN_EIND}`, akkoorden: 'G C G C C C G C' };

const GALOP_BEGIN = 'C5:2 D5:.5 F5:.5 E5:.5 D5:.5 G5 G5 G5:.5 A5:.5 E5:.5 F5:.5 D5 D5 D5:.5 F5:.5 E5:.5 D5:.5';
const GALOP_A: Deel = { melodie: `${GALOP_BEGIN} C5:.5 C6:.5 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5`, akkoorden: 'C G C C G G C G' };
const GALOP_SLOT: Deel = { melodie: `${GALOP_BEGIN} C5:.5 G5:.5 D5:.5 E5:.5 C5 C5`, akkoorden: 'C G C C G G G C' };
/** Dit tussenstuk is van onszelf. */
const GALOP_TUSSEN: Deel = {
  melodie: 'B5 B5 B5:.5 C6:.5 D6 C6 C6 C6:.5 B5:.5 A5 A5 A5 A5:.5 B5:.5 C6 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5 G5',
  akkoorden: 'G G C F D D G G',
};

const WALS_A: Deel = {
  melodie: 'A5:2 C6 A5:2 F5 G5:2 A#5 G5:2 E5 C5 E5 G5 A#5:2 G5 A5:3 F5 G5 G#5 '
    + 'A5:2 C6 A5:2 F5 A#5:2 D6 D6 C6 A#5 C6 A#5 G5 E5 G5 A#5 F5 A5 C6 F5:2 r',
  akkoorden: 'F F C C C C F F F F A# A# C C F F',
};
const WALS_B: Deel = {
  melodie: 'D5 F5 A5 D6:2 A5 C#5 E5 A5 G5:2 E5 C#5 E5 G5 A5:2 G5 F5 E5 F5 D5:3 '
    + 'A#5:2 D6 C6:2 A5 G5 A5 A#5 A5:2 F5 D6 C6 A#5 C6 A5 F5 G5 G5 A5 G5:2 C5',
  akkoorden: 'Dm Dm A A A A Dm Dm A# F C F A# F C C',
};

/** Twee wijsjes van onszelf en twee van makers die al meer dan een eeuw dood zijn. De zetting voor orgel is steeds van onszelf. */
export const WIJSJES: readonly Wijsje[] = [
  {
    naam: 'Op naar de Markt', bron: 'Eigen mars, voor OVisual gemaakt', maat: 4, tempo: 124,
    delen: [MARS_A, { ...MARS_A, klok: true }, MARS_B, { ...MARS_A, klok: true, hoog: true }],
  },
  {
    naam: 'Ach, du lieber Augustin', bron: 'Volkswijs uit Wenen, rond 1800 al gedrukt; maker onbekend', maat: 3, tempo: 164,
    delen: [
      AUGUSTIN_A, AUGUSTIN_B, { ...AUGUSTIN_A, klok: true }, AUGUSTIN_B,
      { ...AUGUSTIN_A, klok: true, hoog: true }, { ...AUGUSTIN_B, hoog: true },
    ],
  },
  {
    naam: 'Galop uit Orpheus in de onderwereld', bron: 'Jacques Offenbach (1819-1880), uit 1858', maat: 2, tempo: 148,
    delen: [
      GALOP_A, GALOP_SLOT, GALOP_TUSSEN, { ...GALOP_A, klok: true }, { ...GALOP_SLOT, klok: true }, GALOP_TUSSEN,
      { ...GALOP_A, hoog: true, klok: true }, { ...GALOP_SLOT, hoog: true, klok: true },
    ],
  },
  {
    naam: 'Rondje Nieuwe Kerk', bron: 'Eigen wals, voor OVisual gemaakt', maat: 3, tempo: 168,
    delen: [WALS_A, WALS_B, { ...WALS_A, klok: true, hoog: true }],
  },
];
