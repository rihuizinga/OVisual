import { kerstboomlampjes } from '../../../kerst/boomlicht';
import { maakLichtpunten } from '../../../kerst/lichtpunten';
import type { Werkstuk } from '../neerzetten';
import { bouwKerstboom } from '../terras/kerstboom';
import { seizoenOp } from '../terras/seizoen';
import { maakBouwwerk } from '../vorm/bouwwerk';
import type { Vloeistof } from '../vorm/lagen';
import { BOOM, BOOMPLEK } from './maten';

/** De kerstboom op het Bastiaansplein: een spar vol warme lampjes, zolang ook de boom op de Markt er staat. */
export function maakPleinboom(stof: Vloeistof, lampen: { value: number }): Werkstuk {
  const spar = maakBouwwerk({ ...BOOMPLEK, KLEIN: { ...BOOM, m: 40 }, STAPPEN: [(m) => bouwKerstboom(m, BOOM)] }, stof);
  const licht = maakLichtpunten(kerstboomlampjes(BOOM.hoog), [{ ...BOOM, y: 0, draai: 0, maat: 1 }], lampen);
  spar.groep.add(licht.beeld);
  return {
    ...spar,
    ververs(camera, tot, nu) {
      spar.groep.visible = seizoenOp(nu).kerstboom;
      return spar.groep.visible && spar.ververs(camera, tot, nu);
    },
    opruimen() {
      licht.opruimen();
      spar.opruimen();
    },
  };
}
