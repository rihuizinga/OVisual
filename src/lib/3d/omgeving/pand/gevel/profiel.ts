import type { Hoek } from '../muur/knip';

/** Op zoveel plekken langs de gevel kijken we hoe hoog de muur komt. */
const PLEKKEN = 24;
/** Zoveel van de gevel moet even hoog zijn om hem recht te noemen, en zoveel mag dat schelen. */
const [RECHT_DEEL, RECHT_M] = [0.75, 0.6];
/** Zoveel steekt een punt ten minste boven de goot uit. */
export const PUNT_M = 1.3;

export interface Profiel {
  goot: number;
  /** Hoogste punt van de gevel. */
  top: number;
  /** De nok wijst naar de straat: in het midden hoog en aan beide kanten laag. */
  punt: boolean;
}

/** Hoogste punt van de driehoek op deze plek langs de muur; -1 als hij daar niet komt. */
function hoogteOp(hoeken: readonly Hoek[], u: number): number {
  let hoogst = -1;
  hoeken.forEach((a, i) => {
    const b = hoeken[(i + 1) % hoeken.length]!;
    const [van, tot] = [Math.min(a[0]!, b[0]!), Math.max(a[0]!, b[0]!)];
    if (u < van || u > tot || tot - van < 1e-4) return;
    hoogst = Math.max(hoogst, a[1]! + ((b[1]! - a[1]!) * (u - a[0]!)) / (b[0]! - a[0]!));
  });
  return hoogst;
}

/**
 * Meet de bovenrand van een voorgevel. `null` als hij niet recht en niet spits is, bijvoorbeeld een huis met een lager deel ernaast;
 * zo'n gevel laten we zoals de bron hem geeft.
 */
export function meetProfiel(breed: number, driehoeken: readonly (readonly Hoek[])[]): Profiel | null {
  const hoogten = Array.from({ length: PLEKKEN }, (_, i) => {
    const u = ((i + 0.5) / PLEKKEN) * breed;
    return driehoeken.reduce((hoogst, hoeken) => Math.max(hoogst, hoogteOp(hoeken, u)), -1);
  });
  const opRij = [...hoogten].sort((a, b) => a - b);
  const [midden, top] = [opRij[PLEKKEN / 2]!, opRij.at(-1)!];
  const [links, rechts] = [hoogten[0]!, hoogten.at(-1)!];
  const goot = Math.min(links, rechts);
  if (goot < 2.2) return null;
  const nok = hoogten.indexOf(top) / (PLEKKEN - 1);
  if (top - Math.max(links, rechts) > PUNT_M && Math.abs(links - rechts) < 2 && nok > 0.2 && nok < 0.8) return { goot, top, punt: true };
  const gelijk = hoogten.filter((hoog) => Math.abs(hoog - midden) < RECHT_M).length;
  return gelijk >= RECHT_DEEL * PLEKKEN ? { goot: midden, top, punt: false } : null;
}
