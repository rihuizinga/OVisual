import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { hoogteOp, type Loop } from '../../../station/verticaal/helling';
import { traptrede, verdeel } from '../../../station/verticaal/trede';
import type { Vloer } from '../../../wereld/typen';
import { legVierhoek, legVlak, legZijkant, type Bak, type Plek } from '../stationsplein/bak';
import { TUIN_HOOG_M, type Tuin } from './tuin';

/** Bovenranden waar je van het tuinpad af gaat (BGT), in meters vanaf de noordwesthoek van het gebouw, en hoe ver de opgang doorloopt. */
const RANDEN: readonly { id: string; soort: 'trap' | 'straat'; rand: readonly [Punt, Punt]; lengte: number }[] = [
  { id: 'tuintrap-noord', soort: 'trap', rand: [[-21.2, 39.1], [-21.6, 35.7]], lengte: 3.2 },
  { id: 'tuintrap-zuid', soort: 'trap', rand: [[-15.6, 69.8], [-17.2, 64.3]], lengte: 3.2 },
  // Langs de zuidgevel loopt de grond in het echt flauw af naar het busplein (AHN).
  { id: 'tuinhelling', soort: 'straat', rand: [[18.2, 60], [19.6, 64.6]], lengte: 14 },
];

export interface Opgang {
  id: string;
  soort: 'trap' | 'straat';
  vlak: Punt[];
  loop: Loop;
  /** Meters vanaf de bovenrand. */
  weg: (x: number, z: number) => number;
  /** Plek op zoveel meter langs de bovenrand en zoveel meter ervandaan. */
  plek: (langs: number, weg: number) => Punt;
  breed: number;
}

/** Twee trappen naar de straat en een helling naar het busplein, van een tuin die `hoog` meter boven de straat ligt. */
export function maakOpgangen({ hoek: [hx, hz] }: Tuin, hoog: number): Opgang[] {
  return RANDEN.map(({ id, soort, rand: [a, b], lengte }) => {
    const breed = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [lx, lz] = [(b[0] - a[0]) / breed, (b[1] - a[1]) / breed];
    // Met de klok mee van boven gezien wijst de opgang van het pad af.
    const [wx, wz] = [lz, -lx];
    const plek = (langs: number, weg: number): Punt => [hx + a[0] + lx * langs + wx * weg, hz + a[1] + lz * langs + wz * weg];
    return {
      id, soort, breed, plek, loop: [[0, hoog], [lengte, 0]],
      vlak: [plek(0, 0), plek(breed, 0), plek(breed, lengte), plek(0, lengte)],
      weg: (x, z) => (x - hx - a[0]) * wx + (z - hz - a[1]) * wz,
    };
  });
}

/** Hoeveel meter de grond op een plek boven de straat ligt: `hoog` in de tuin, 0 erbuiten en op de opgangen. */
export function tuinbolling(tuin: Tuin, hoog = TUIN_HOOG_M): (x: number, z: number) => number {
  const { bedden, grind, natuursteen } = tuin;
  const randen = [...bedden, ...[...grind, ...natuursteen].map(({ ringen }) => ringen)].map(([rand]) => rand!);
  const opgangen = maakOpgangen(tuin, hoog).map(({ vlak }) => vlak);
  const erin = (plek: Punt, vlakken: readonly Punt[][]) => vlakken.some((vlak) => ligtIn(plek, vlak));
  return (x, z) => (hoog && erin([x, z], randen) && !erin([x, z], opgangen) ? hoog : 0);
}

/** Loopvloeren voor de navigatie; op `vlak` hoort de gewone stoep dan weg. */
export const opgangvloeren = (opgangen: readonly Opgang[]): Vloer[] => opgangen.map(({ id, soort, vlak, loop, weg }) => ({
  id, soort, vlak, laag: 'steen',
  hoogte: (x, z) => hoogteOp(loop, weg(x, z)),
  // De lengte van de helling is geschat, dus ook hoe steil hij is.
  ...(soort === 'straat' && { geschat: true as const }),
  ...(soort === 'trap' && { trede: (x: number, z: number) => traptrede(loop, weg(x, z)) }),
}));

const DREMPEL_M = 0.3;

/** Tussen de stoep en de onderste trede ligt op de kaart een smalle strook die geen loopvloer is. */
export const opgangdrempels = (opgangen: readonly Opgang[]): Vloer[] => opgangen.map(({ id, loop, plek, breed }) => {
  const [eind] = loop.at(-1)!;
  return {
    id: `stoep:${id}`, soort: 'straat', laag: 'steen', hoogte: () => 0,
    vlak: [plek(0, eind), plek(breed, eind), plek(breed, eind + DREMPEL_M), plek(0, eind + DREMPEL_M)],
  };
});

/** Tekent dezelfde treden als waar de voeten op komen. */
export function legOpgang(bak: Bak, { soort, loop, plek, breed }: Opgang) {
  const [[, hoog], [lengte]] = loop as [Loop[number], Loop[number]];
  const strook = (van: number, tot: number): Punt[] => [plek(0, van), plek(breed, van), plek(breed, tot), plek(0, tot)];
  if (soort === 'trap') {
    const { aantal, diep, hoog: optrede } = verdeel(loop[0]!, loop[1]!);
    for (let i = 0; i < aantal - 1; i++) {
      const y = hoog - (i + 1) * optrede;
      const ring = [strook(i * diep, (i + 1) * diep)];
      legVlak(bak, ring, 'beton', y);
      legZijkant(bak, ring, 'beton', 0, y);
    }
    return;
  }
  const op = ([x, z]: Punt, y: number): Plek => [x, y, z];
  const [a, b, c, d] = strook(0, lengte) as [Punt, Punt, Punt, Punt];
  legVierhoek(bak, [op(a, hoog), op(b, hoog), op(c, 0.01), op(d, 0.01)], 'steenpad', [0, 1, 0]);
  for (const [boven, onder, ander] of [[a, d, b], [b, c, a]] as const) {
    const naar: Plek = [boven[0] - ander[0], 0, boven[1] - ander[1]];
    legVierhoek(bak, [op(boven, 0), op(onder, 0), op(onder, 0.01), op(boven, hoog)], 'beton', naar);
  }
}
