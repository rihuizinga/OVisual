import type { Meubel } from '../../station/basis/inrichting';
import { buis, doos, voegSamen, zacht } from '../../station/basis/vormen';
import { DONKERSTAAL, GLASVERF, HOUT, licht, STAAL } from '../../station/onderdelen/verven';
import { MATEN } from './indeling';

const { lang, diep } = MATEN.abri;
const HOOG = 2.4;
const ACHTER = -diep / 2;

/** Glazen abri met een bank, open aan de kant van de bus. */
function abri(): Meubel {
  const dak = doos([lang + 0.2, 0.1, diep + 0.35], [0, HOOG, 0.12], DONKERSTAAL);
  const stijlen = [-lang / 2, 0, lang / 2].map((x) => doos([0.07, HOOG, 0.07], [x, 0, ACHTER], DONKERSTAAL));
  return {
    dichtbij: voegSamen([
      dak, ...stijlen,
      doos([lang - 0.5, 0.025, 0.1], [0, HOOG - 0.025, 0.1], licht('#fff0d2', 1)),
      doos([lang, 0.05, 0.05], [0, 0.12, ACHTER], DONKERSTAAL),
      ...[-1, 1].map((kant) => doos([0.05, HOOG, 0.05], [(kant * lang) / 2, 0, ACHTER + 0.7], DONKERSTAAL)),
      zacht([2.2, 0.05, 0.36], [0, 0.43, ACHTER + 0.3], HOUT, 0.02),
      ...[-0.85, 0.85].map((x) => doos([0.06, 0.43, 0.28], [x, 0, ACHTER + 0.3], STAAL)),
    ]),
    ver: voegSamen([
      dak.clone(), ...stijlen.map((stijl) => stijl.clone()), doos([2.2, 0.06, 0.36], [0, 0.42, ACHTER + 0.3], HOUT),
    ]),
    glas: voegSamen([
      ...[-1, 1].map((kant) => doos([lang / 2 - 0.1, 2.1, 0.02], [(kant * lang) / 4, 0.2, ACHTER], GLASVERF)),
      ...[-1, 1].map((kant) => doos([0.02, 2.1, 0.62], [(kant * lang) / 2, 0.2, ACHTER + 0.36], GLASVERF)),
    ]),
    hoogte: HOOG,
  };
}

/** Dunne paal voor het haltebord of het scherm. */
const paal = (hoog: number, straal: number): Meubel => ({
  dichtbij: voegSamen([buis(straal, hoog, [0, 0, 0], STAAL, 12), buis(straal + 0.04, 0.04, [0, 0, 0], DONKERSTAAL, 12)]),
  ver: buis(straal, hoog, [0, 0, 0], STAAL, 5),
  hoogte: hoog,
});

export const HALTEMEUBELS = { abri: abri(), haltepaal: paal(3, 0.035), schermpaal: paal(2.95, 0.045) } satisfies Record<string, Meubel>;
