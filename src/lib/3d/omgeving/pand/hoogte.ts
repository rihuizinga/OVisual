import { STRAAL_M } from '../../spoor/wereld';
import type { Buurt, Tegelvorm } from './typen';

/** Wat meer dan drie meter boven de straat begint, staat echt hoger, zoals een huisje op een perron. Lager komt bijna niet voor. */
const [HOOGSTENS_HOGER_M, HOOGSTENS_LAGER_M] = [3, 6];
/** Uit minder gebouwen is de hoogte van de straat niet betrouwbaar af te leiden. */
const MINSTENS = 8;

/** Zet gebouwen die van de bron te hoog werden terug naar hun echte hoogte. */
export function verlaag({ plek, gebouw, panden }: Tegelvorm, kenmerken: Buurt['kenmerken']) {
  panden.forEach(({ bag }, nummer) => {
    const hoogstens = kenmerken[bag]?.hoogstens;
    if (hoogstens === undefined) return;
    const hoogten = Array.from(gebouw.keys()).filter((i) => gebouw[i] === nummer).map((i) => i * 3 + 1);
    const top = hoogten.reduce((laagst, i) => Math.min(laagst, plek[i]!), Infinity) + hoogstens;
    for (const i of hoogten) plek[i] = Math.min(plek[i]!, top);
  });
}

/** Het laagste punt van elk gebouw in de tegel; `binnen` meter van het midden, of overal. */
function voetenVan({ plek, gebouw }: Tegelvorm, binnen = Infinity): Map<number, number> {
  const voeten = new Map<number, number>();
  gebouw.forEach((nummer, i) => {
    if (Math.hypot(plek[i * 3]!, plek[i * 3 + 2]!) > binnen) return;
    voeten.set(nummer, Math.min(voeten.get(nummer) ?? Infinity, plek[i * 3 + 1]!));
  });
  return voeten;
}

/** Hoogte van de straat rond het midden: daar staat de middelste van alle gebouwen op. `null` als er te weinig gebouwen zijn. */
export function meetStraat(tegel: Tegelvorm): number | null {
  const voeten = [...voetenVan(tegel, STRAAL_M).values()].sort((a, b) => a - b);
  return voeten.length < MINSTENS ? null : voeten[Math.floor(voeten.length / 2)]!;
}

/** Onze straat is overal even hoog. Zet elk gewoon gebouw daar precies op, zodat niets zweeft of wegzakt. */
export function zetOpStraat(tegel: Tegelvorm) {
  const { straat, plek, gebouw } = tegel;
  if (straat === undefined) return;
  const voeten = voetenVan(tegel);
  gebouw.forEach((nummer, i) => {
    const verschil = straat - voeten.get(nummer)!;
    if (verschil > -HOOGSTENS_HOGER_M && verschil < HOOGSTENS_LAGER_M) plek[i * 3 + 1]! += verschil;
  });
}
