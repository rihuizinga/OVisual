import type { Noot } from './liedjes';

/** Zoveel mag je ernaast zitten; een telefoon en een vinger zijn samen al gauw een tiende te laat. */
const MARGE_S = 0.25;
/** Wie de goede toets zo ver vooruit indrukt, hoort dat het te vroeg was. */
const VROEG_S = 0.7;

/** Zit je hooguit zoveel halve tonen naast de noot die nu moet, dan bedoelde je die: zwarte toetsen zijn op een telefoon smal. */
const NAAST = 2;
/** Zoveel seconden telt een halve toon ernaast mee, als er twee noten kunnen zijn die je bedoelde. */
const NAAST_S = 0.07;
/** Zijn er van de laatste zoveel noten zoveel fout, dan is het niet meer om aan te horen. */
const [LAATSTE, TE_VEEL] = [8, 5];

const toonverschil = (a: number, b: number) => {
  const over = (((a - b) % 12) + 12) % 12;
  return Math.min(over, 12 - over);
};

export type Woord = 'raak' | 'vroeg' | 'gemist';

/** Houdt bij of je de melodie op tijd speelt. De tijd staat stil tot je de noot speelt die op de lijn ligt. */
export function maakTempo(melodie: readonly Noot[]) {
  /** Per noot: `.` moet nog, `r` was raak, `g` is gemist. */
  const uitslag = melodie.map(() => '.');
  let [nu, loopt, woord]: [number, boolean, Woord | null] = [melodie[0]!.begin, false, null];
  const open = () => uitslag.indexOf('.');
  let laatste: boolean[] = [];
  const tel = (goed: boolean) => void (laatste = [...laatste, goed].slice(-LAATSTE));
  /** De noot die je bedoelde: dichtbij in de tijd en op het toetsenbord. */
  function bedoeld(toets: number): number {
    let [beste, laagste] = [-1, Infinity];
    melodie.forEach(({ toets: doel, begin }, i) => {
      const [naast, ver] = [toonverschil(toets, doel), Math.abs(begin - nu)];
      if (uitslag[i] !== '.' || naast > NAAST || begin - nu > MARGE_S || (!loopt && i !== open())) return;
      if (ver + naast * NAAST_S < laagste) [beste, laagste] = [i, ver + naast * NAAST_S];
    });
    return beste;
  }
  return {
    nu: () => nu,
    loopt: () => loopt,
    woord: () => woord,
    uitslag: () => uitslag.join(''),
    raak: () => uitslag.filter((een) => een === 'r').length,
    /** De eerste noot die nog moet. */
    volgende: (): Noot | null => melodie[open()] ?? null,
    /** Gaat het de laatste noten vooral mis? */
    slecht: () => laatste.filter((goed) => !goed).length >= TE_VEEL,
    /** Geeft terug welke toets er klinkt. Een ander octaaf is ook goed, en net ernaast wordt de noot die je bedoelde. */
    druk(toets: number): number {
      const i = bedoeld(toets);
      if (i >= 0) {
        uitslag[i] = 'r';
        [loopt, woord] = [true, 'raak'];
        tel(true);
        const doel = melodie[i]!.toets;
        return toonverschil(toets, doel) === 0 ? toets : doel;
      }
      if (!loopt) return toets;
      const teVroeg = melodie.some((een, k) => uitslag[k] === '.' && toonverschil(een.toets, toets) === 0 && een.begin - nu <= VROEG_S);
      if (teVroeg) woord = 'vroeg';
      else tel(false);
      return toets;
    },
    ververs(sec: number) {
      if (!loopt) return;
      nu += sec;
      melodie.forEach(({ begin }, i) => {
        if (uitslag[i] !== '.' || begin >= nu - MARGE_S) return;
        [uitslag[i], woord] = ['g', 'gemist'];
        tel(false);
      });
    },
    /** De app ging even weg: wacht op de eerstvolgende noot. */
    wacht() {
      const noot = melodie[open()];
      if (loopt && noot) [nu, loopt] = [noot.begin, false];
    },
  };
}
