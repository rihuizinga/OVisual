import type { Noot } from './liedjes';

/** Zoveel mag je ernaast zitten; een telefoon en een vinger zijn samen al gauw een tiende te laat. */
const MARGE_S = 0.25;
/** Wie de goede toets zo ver vooruit indrukt, hoort dat het te vroeg was. */
const VROEG_S = 0.7;

export type Woord = 'raak' | 'vroeg' | 'gemist';

/** Houdt bij of je de melodie op tijd speelt. De tijd staat stil tot je de noot speelt die op de lijn ligt. */
export function maakTempo(melodie: readonly Noot[]) {
  /** Per noot: `.` moet nog, `r` was raak, `g` is gemist. */
  const uitslag = melodie.map(() => '.');
  let [nu, loopt, woord]: [number, boolean, Woord | null] = [melodie[0]!.begin, false, null];
  const open = () => uitslag.indexOf('.');
  return {
    nu: () => nu,
    loopt: () => loopt,
    woord: () => woord,
    uitslag: () => uitslag.join(''),
    raak: () => uitslag.filter((een) => een === 'r').length,
    /** De eerste noot die nog moet. */
    volgende: (): Noot | null => melodie[open()] ?? null,
    /** Een ander octaaf is ook goed. */
    druk(toets: number) {
      const kan = (tot: number) => melodie.findIndex(({ toets: doel, begin }, i) =>
        uitslag[i] === '.' && doel % 12 === toets % 12 && begin - nu <= tot);
      const i = kan(MARGE_S);
      if (i >= 0 && (loopt || i === open())) {
        uitslag[i] = 'r';
        [loopt, woord] = [true, 'raak'];
      } else if (loopt && kan(VROEG_S) >= 0) woord = 'vroeg';
    },
    ververs(sec: number) {
      if (!loopt) return;
      nu += sec;
      melodie.forEach(({ begin }, i) => {
        if (uitslag[i] === '.' && begin < nu - MARGE_S) [uitslag[i], woord] = ['g', 'gemist'];
      });
    },
    /** De app ging even weg: wacht op de eerstvolgende noot. */
    wacht() {
      const noot = melodie[open()];
      if (loopt && noot) [nu, loopt] = [noot.begin, false];
    },
  };
}
