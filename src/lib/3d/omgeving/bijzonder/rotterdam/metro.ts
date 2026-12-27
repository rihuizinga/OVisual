import type { Metselaar } from '../markt/vorm/metselaar';
import { schrijf } from '../markt/vorm/letters';
import { STOF, type Verf } from '../markt/vorm/typen';
import { blok, opPlek } from '../markt/vorm/vormen';
import { BLAUW, GEEL, GRIJS, KAPGLAS } from './kleuren';
import { METRO } from './maten';

const TREDEN = 14;
/** Hoe lager de tree, hoe donkerder: zo lijkt de trap de grond in te gaan. */
const tree = (i: number): Verf => {
  const licht = 26 + Math.round(92 * (1 - i / TREDEN) ** 2);
  return { kleur: [licht, licht, licht + 2], stof: STOF.verf };
};

/** De ingang van de metro voor de houten wand: glazen hekken, een trap omlaag en een grijze omlijsting met een gele M. */
export function bouwMetro(m: Metselaar, fijn: boolean) {
  const { midden: [x, z], graden, half, lang } = METRO;
  m.in(opPlek(x, 0, z, graden), () => {
    const diep = (lang * 2) / TREDEN;
    for (let i = 0; i < TREDEN; i++) blok(m, [-half, 0, lang - (i + 1) * diep], [half, 0.03, lang - i * diep], tree(i));
    for (const kant of [-1, 1]) blok(m, [kant * half - 0.04, 0, -lang], [kant * half + 0.04, 1.1, lang], KAPGLAS[1], GRIJS);
    blok(m, [-half, 0, -lang - 0.04], [half, 1.1, -lang + 0.04], KAPGLAS[1], GRIJS);
    for (const kant of [-1, 1]) blok(m, [kant * half - 0.15, 0, lang - 0.3], [kant * half + 0.15, 2.5, lang], GRIJS);
    blok(m, [-half - 0.15, 2.5, lang - 0.3], [half + 0.15, 2.95, lang], GRIJS);
    blok(m, [-half - 0.15, 2.62, lang], [half + 0.15, 2.83, lang + 0.03], BLAUW);
    if (fijn) schrijf(m, 'M', { y: 3.1, z: lang - 0.1, hoog: 0.8, dik: 0.2 }, GEEL);
  });
}
