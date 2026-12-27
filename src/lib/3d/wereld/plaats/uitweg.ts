import type { Terreindeel } from '../../../wegen/grond';
import { magTeVoet, spoorstroken, type Straatkaart } from '../../navigatie';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Plaats, Vloer } from '../typen';

/** Verder dan dit steek je niet over gras of erf over. */
const VERST_M = 40;
const STAP_M = 0.5;
const RICHTINGEN = 32;
/** Halve breedte van het paadje, en zoveel steekt het aan beide kanten over de stoep heen. */
const [HALF_M, OVER_M] = [0.9, 1];
const LAGEN: ReadonlySet<Terreindeel['laag']> = new Set(['begroeid', 'onbegroeid', 'eiland']);

type Kaart = Pick<Straatkaart, 'naar' | 'terrein' | 'wegdelen' | 'plattegrond'>;

interface Vlak {
  ringen: Punt[][];
  mag: boolean;
}

const erin = ({ ringen: [rand, ...gaten] }: Vlak, plek: Punt) => ligtIn(plek, rand!) && !gaten.some((gat) => ligtIn(plek, gat));

/** Gras, erf en gewone weg op de grond; nooit water, spoor, een gebouw of een muur. Wat de kaart niet kent, mag ook niet. */
function vlakkenRond({ terrein, wegdelen, plattegrond, naar }: Kaart, { x, z }: Plaats): Vlak[] {
  const dichtbij = (ring: readonly Punt[]) => {
    const [xs, zs] = [ring.map(([a]) => a), ring.map(([, b]) => b)];
    const raakt = (maten: number[], hier: number) => Math.min(...maten) < hier + VERST_M && Math.max(...maten) > hier - VERST_M;
    return raakt(xs, x) && raakt(zs, z);
  };
  const opGrond = ({ laag, functie, hoogte }: Terreindeel) => LAGEN.has(laag) && hoogte === 0 && !/spoor/.test(functie ?? '');
  const alles = [
    ...terrein.map((deel) => ({ randen: deel.randen, mag: opGrond(deel) })),
    ...wegdelen.map(({ hoogte, functie, randen }) => ({ randen, mag: hoogte === 0 && magTeVoet(functie) })),
  ];
  const spoor = spoorstroken({ plattegrond, naar }).filter(dichtbij).map((strook) => ({ ringen: [strook], mag: false }));
  return [...spoor, ...alles.flatMap(({ randen, mag }) => {
    const rand = randen[0]!.map((punt): Punt => naar(punt));
    return dichtbij(rand) ? [{ ringen: [rand, ...randen.slice(1).map((gat) => gat.map((punt): Punt => naar(punt)))], mag }] : [];
  })];
}

/**
 * Sta je op een stukje stoep dat nergens aan vastzit, dan is dit het kortste rechte paadje over gras of erf naar straat die wel
 * verder gaat. Null als er geen veilig paadje is.
 */
export function zoekUitweg(
  kaart: Kaart, van: Plaats, zitVast: (plek: Punt) => boolean, grond: Straathoogte = () => 0,
): { vloer: Vloer; eind: Plaats } | null {
  const vlakken = vlakkenRond(kaart, van);
  const veilig = (plek: Punt) => {
    const hier = vlakken.filter((vlak) => erin(vlak, plek));
    return hier.length > 0 && hier.every(({ mag }) => mag);
  };
  let over = Array.from({ length: RICHTINGEN }, (_, i) => (i / RICHTINGEN) * Math.PI * 2)
    .map((hoek) => [Math.sin(hoek), Math.cos(hoek)] as const);
  for (let ver = STAP_M; ver <= VERST_M && over.length > 0; ver += STAP_M) {
    const op = ([rx, rz]: readonly [number, number], langs: number, opzij = 0): Punt =>
      [van.x + rx * langs - rz * opzij, van.z + rz * langs + rx * opzij];
    over = over.filter((richting) => [-HALF_M, 0, HALF_M].every((opzij) => veilig(op(richting, ver, opzij))));
    const goed = over.find((richting) => zitVast(op(richting, ver)) && zitVast(op(richting, ver + OVER_M)));
    if (!goed) continue;
    const [x, z] = op(goed, ver + OVER_M);
    const vlak = [op(goed, -OVER_M, -HALF_M), op(goed, ver + OVER_M, -HALF_M), op(goed, ver + OVER_M, HALF_M), op(goed, -OVER_M, HALF_M)];
    const id = `stoep:uitweg:${van.x.toFixed(0)}_${van.z.toFixed(0)}`;
    return { vloer: { id, soort: 'straat', vlak, hoogte: grond }, eind: { x, y: grond(x, z), z } };
  }
  return null;
}
