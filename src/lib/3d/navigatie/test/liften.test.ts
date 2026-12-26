import { expect, it } from 'vitest';
import type { Hindernis, Plaats, Vloer, Vloersoort } from '../../wereld/typen';
import { beginRoute, maakNavigatie, volgRoute } from '../index';

type Punt = [number, number];

/** Zo staan de liften in Delft: scheef, met een schacht van 2 bij 2,2 meter en een deur van 1 meter tussen stijlen. */
const DRAAI = 0.32;
const NIVEAUS = [0, -4.2, -9];
/** De deur zit op het perron aan de andere kant dan boven. */
const KANTEN = [1, 1, -1];

const draai = (x: number, z: number): Punt => [x * Math.cos(DRAAI) - z * Math.sin(DRAAI), x * Math.sin(DRAAI) + z * Math.cos(DRAAI)];
const vlak = (a: number, b: number, c: number, d: number): Punt[] => [draai(a, b), draai(c, b), draai(c, d), draai(a, d)];
const plek = (x: number, z: number, y: number): Plaats => ({ x: draai(x, z)[0], y, z: draai(x, z)[1] });

function delftseLift(open?: () => boolean): { vloeren: Vloer[]; hindernissen: Hindernis[] } {
  const vloer = (id: string, soort: Vloersoort, y: number, rand: Punt[]): Vloer => ({ id, soort, vlak: rand, hoogte: () => y });
  const vloeren = NIVEAUS.flatMap((y, i): Vloer[] => {
    const k = KANTEN[i]!;
    const [a, b] = [k * 0.6, k * 1.4];
    const gat = vlak(-1.02, -1.12, 1.02, 1.12);
    return [
      { ...vloer(`hal:${i}`, i === 2 ? 'perron' : 'hal', y, vlak(-6, -6, 6, 6)), gaten: [gat] },
      vloer(`lift:a:${i}`, 'lift', y, vlak(-0.95, -1.08, 0.95, 1.08)),
      { ...vloer(`lift-a-deur-${i}`, 'deur', y, vlak(Math.min(a, b), -0.6, Math.max(a, b), 0.6)), open, wachtbaar: true },
    ];
  });
  const paal = (rand: Punt[]): Hindernis => ({ vlak: rand, van: -9, tot: 2.5 });
  return {
    vloeren,
    hindernissen: [-1, 1].flatMap((k) => [
      paal(vlak(-1, k * 1.1 - 0.06, 1, k * 1.1 + 0.06)),
      ...[-1, 1].map((j) => paal(vlak(k - 0.06, Math.min(j * 0.5, j * 1.1), k + 0.06, Math.max(j * 0.5, j * 1.1)))),
    ]),
  };
}

const PAREN = [0, 1, 2].flatMap((van) => [0, 1, 2].filter((naar) => naar !== van).map((naar) => [van, naar] as const));

it('loopt elke liftroute helemaal uit, van alle kanten en naar elke verdieping', () => {
  const navigatie = maakNavigatie(delftseLift());
  for (const [van, naar] of PAREN) {
    for (let k = 0; k < 12; k++) {
      const begin = plek(Math.cos((k * Math.PI) / 6) * 4, Math.sin((k * Math.PI) / 6) * 4, NIVEAUS[van]!);
      const route = navigatie.route(begin, plek(KANTEN[naar]! * 4, 2, NIVEAUS[naar]!), { zonderTrappen: true })!;
      const loper = beginRoute(begin, route);
      let stand = 'onderweg';
      for (let t = 0; t < 60 && stand === 'onderweg'; t += 0.05) stand = volgRoute(navigatie, loper, 0.05);
      expect(stand, `${van} naar ${naar} vanaf kant ${k}`).toBe('klaar');
      expect(loper.plek.y).toBeCloseTo(NIVEAUS[naar]!);
    }
  }
});

it('een dichte liftdeur staat een route niet in de weg, maar je loopt er niet doorheen', () => {
  let open = false;
  const navigatie = maakNavigatie(delftseLift(() => open));
  const [boven, onder] = [plek(4, 0, 0), plek(-4, 0, -9)];
  expect(navigatie.route(boven, onder)).not.toBeNull();
  const [dx, dz] = draai(-2, 0);
  const naarBinnen = () => navigatie.vloerBij(navigatie.stap(plek(2, 0, 0), dx, dz))?.id;
  expect(naarBinnen()).toBe('hal:0');
  open = true;
  expect(naarBinnen()).toBe('lift:a:0');
});
