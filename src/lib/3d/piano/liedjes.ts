import { feestmaand } from './seizoen';

/** Eén toon van een liedje, in seconden vanaf het begin. */
export interface Noot {
  toets: number;
  begin: number;
  duur: number;
  /** De melodie speel je zelf mee; de begeleiding doet de piano er dan bij. */
  hand: 'melodie' | 'begeleiding';
}

export interface Lied {
  id: string;
  naam: string;
  /** Wie het schreef, zodat je ziet dat het van iedereen is. */
  maker: string;
  noten: readonly Noot[];
  duur: number;
}

const TOON: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Leest `C4 D#4:2 r:1`: toon, octaaf en hoeveel tellen; `r` is rust. */
export function leesWijs(wijs: string, tel: number, hand: Noot['hand']): { noten: Noot[]; duur: number } {
  const noten: Noot[] = [];
  let begin = 0;
  for (const stuk of wijs.trim().split(/\s+/)) {
    const [, letter, kruis, octaaf, tellen] = /^(?:([A-G])(#?)(\d)|r)(?::([\d.]+))?$/.exec(stuk) ?? [];
    if (letter === undefined && !stuk.startsWith('r')) throw new Error(`Onbekende toon: ${stuk}`);
    const duur = Number(tellen ?? 1) * tel;
    if (letter) noten.push({ toets: 12 * (Number(octaaf) + 1) + TOON[letter]! + (kruis ? 1 : 0), begin, duur, hand });
    begin += duur;
  }
  return { noten, duur: begin };
}

interface Blad {
  id: string;
  naam: string;
  maker: string;
  /** Seconden per tel. */
  tel: number;
  melodie: string;
  begeleiding: string;
}

function maakLied({ id, naam, maker, tel, melodie, begeleiding }: Blad): Lied {
  const [boven, onder] = [leesWijs(melodie, tel, 'melodie'), leesWijs(begeleiding, tel, 'begeleiding')];
  if (Math.abs(boven.duur - onder.duur) > 1e-6) throw new Error(`${naam}: melodie en begeleiding zijn niet even lang`);
  return { id, naam, maker, noten: [...boven.noten, ...onder.noten].sort((a, b) => a.begin - b.begin), duur: boven.duur };
}

const keer = (aantal: number, stuk: string) => Array.from({ length: aantal }, () => stuk).join(' ');

const ELISE_A = 'E5 D#5 E5 B4 D5 C5 A4:2 r C4 E4 A4 B4:2 r E4 G#4 B4 C5:2 r E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 r C4 E4 A4 B4:2 r E4 C5 B4';
const ELISE_BAS = 'r:6 A2 E3 A3 r:3 E2 E3 G#3 r:3 A2 E3 A3 r:3 r:6 A2 E3 A3 r:3 E2 E3 G#3 r:3';
const ODE = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4';
const KORTJAKJE = 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2';
const KORTJAKJE_BAS = 'C3:4 F3:2 C3:2 F3:2 C3:2 G2:2 C3:2';

/** Liedjes van makers die al heel lang dood zijn, of zo oud dat niemand weet wie ze schreef. De zetting is van onszelf. */
const ALTIJD: readonly Lied[] = [
  {
    id: 'vader-jacob', naam: 'Vader Jacob', maker: 'Heel oud kinderliedje', tel: 0.5,
    melodie: `${keer(2, 'C4 D4 E4 C4')} ${keer(2, 'E4 F4 G4:2')} ${keer(2, 'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4')} ${keer(2, 'C4 G3 C4:2')}`,
    begeleiding: keer(8, 'C3:2 G2:2'),
  },
  {
    id: 'ode', naam: 'Ode an die Freude', maker: 'Ludwig van Beethoven, 1824', tel: 0.48,
    melodie: `${ODE} E4:1.5 D4:0.5 D4:2 ${ODE} D4:1.5 C4:0.5 C4:2 `
      + `D4 D4 E4 C4 D4 E4:0.5 F4:0.5 E4 C4 D4 E4:0.5 F4:0.5 E4 D4 C4 D4 G3:2 ${ODE} D4:1.5 C4:0.5 C4:2`,
    begeleiding: 'C3:4 G2:4 C3:4 G2:4 C3:4 G2:4 C3:4 G2:2 C3:2 G2:4 G2:4 G2:4 D3:2 G2:2 C3:4 G2:4 C3:4 G2:2 C3:2',
  },
  {
    id: 'elise', naam: 'Für Elise', maker: 'Ludwig van Beethoven, 1810', tel: 0.28,
    melodie: `E5 D#5 ${ELISE_A} A4:2 r B4 C5 D5 E5:3 G4 F5 E5 D5:3 F4 E5 D5 C5:3 E4 D5 C5 B4:2 r E4 E5 D#5 ${ELISE_A} A4:6`,
    begeleiding: `r:2 ${ELISE_BAS} A2 E3 A3 r:3 C3 G3 C4 r:3 G2 G3 B3 r:3 A2 E3 A3 r:3 E2 E3 G#3 r:3 ${ELISE_BAS} A2 E3 A3:4`,
  },
  {
    id: 'kortjakje', naam: 'Altijd is Kortjakje ziek', maker: 'Oude Franse wijs, 1761', tel: 0.5,
    melodie: `${KORTJAKJE} ${keer(2, 'G4 G4 F4 F4 E4 E4 D4:2')} ${KORTJAKJE}`,
    begeleiding: `${KORTJAKJE_BAS} ${keer(2, 'C3:2 F3:2 C3:2 G2:2')} ${KORTJAKJE_BAS}`,
  },
].map(maakLied);

const KERST: readonly Lied[] = [
  {
    id: 'stille-nacht', naam: 'Stille nacht', maker: 'Franz Xaver Gruber, 1818', tel: 0.55,
    melodie: `${keer(2, 'G4:1.5 A4:0.5 G4 E4:3')} D5:2 D5 B4:3 C5:2 C5 G4:3 `
      + `${keer(2, 'A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3')} `
      + 'D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5:1.5 G4:0.5 E4 G4:1.5 F4:0.5 D4 C4:6',
    begeleiding: `${keer(4, 'C3:3')} G2:3 G2:3 C3:3 C3:3 ${keer(2, 'F2:3 F2:3 C3:3 C3:3')} G2:3 G2:3 C3:3 C3:3 C3:3 G2:3 C3:6`,
  },
].map(maakLied);

/** Wat er nu op de piano ligt; rond de kerst staat er een kerstlied bovenaan. */
export const liedjesOp = (moment: number): readonly Lied[] => (feestmaand(moment) ? [...KERST, ...ALTIJD] : ALTIJD);
export const ALLE_LIEDJES: readonly Lied[] = [...ALTIJD, ...KERST];

export const zoekLied = (id: string) => ALLE_LIEDJES.find((een) => een.id === id);
/** Wat je zelf speelt. */
export const melodieVan = ({ noten }: Lied) => noten.filter(({ hand }) => hand === 'melodie');
