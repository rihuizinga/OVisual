import { dichtstbij, getalOf, OORHOOGTE_M, afstandTot, type Oor } from '../mix/plaatsing';
import type { Klankwereld } from './motor';
import type { Lusbron, Treinbron } from '../typen';
import type { Plaats } from '../../wereld/typen';

/** Vanaf hier hoor je de rails; vlak bij de trein wint het echte geluid. */
const [BEGIN_M, VOL_M, WEG_M] = [330, 90, 12];
const BIJ_JE_M = 9;
const begrensd = (x: number) => Math.min(1, Math.max(0, x));

/** Hoe hard de rails zingen: alleen als er een trein op je af komt, harder naarmate hij nadert. */
export function railsterkte(afstand: number, nadert: number, ondergronds: boolean): number {
  const dichterbij = begrensd((BEGIN_M - afstand) / (BEGIN_M - VOL_M)) * begrensd((afstand - WEG_M) / 40);
  return getalOf(dichterbij * begrensd((nadert - 1) / 8) * (ondergronds ? 1 : 0.5));
}

/** Geeft elke trein zijn eigen zingende rails, een paar meter van je af in de richting waar hij vandaan komt. */
export function maakRails(wereld: Klankwereld) {
  const bekend = new WeakMap<Treinbron, { bronnen: Lusbron[]; afstand: number; plek: Plaats; sterkte: number }>();

  function bij(trein: Treinbron) {
    const er = bekend.get(trein);
    if (er) return er;
    const nieuw = { bronnen: [] as Lusbron[], afstand: NaN, plek: { x: 0, y: 0, z: 0 }, sterkte: 0 };
    const plek = () => nieuw.plek;
    nieuw.bronnen = [
      { soort: 'rails', plek, sterkte: () => nieuw.sterkte },
      // Een trein duwt de lucht in de tunnel voor zich uit.
      { soort: 'tunnelwind', plek, sterkte: () => (wereld.ruimte === 'ondergronds' ? nieuw.sterkte : 0) },
    ];
    bekend.set(trein, nieuw);
    return nieuw;
  }

  return (oor: Oor, sec: number): Lusbron[] => [...wereld.treinen].flatMap((trein) => {
    const rail = bij(trein);
    const punt = dichtstbij(oor, trein.kop(), trein.staart());
    const afstand = afstandTot(oor, punt);
    rail.sterkte = railsterkte(afstand, (rail.afstand - afstand) / sec, wereld.ruimte === 'ondergronds')
      * getalOf(trein.doorlaat?.() ?? 1);
    rail.afstand = afstand;
    const deel = Math.min(1, BIJ_JE_M / Math.max(afstand, 0.1));
    const { x, y, z } = oor.plek;
    rail.plek = { x: x + (punt.x - x) * deel, y: y + OORHOOGTE_M, z: z + (punt.z - z) * deel };
    return rail.bronnen;
  });
}
