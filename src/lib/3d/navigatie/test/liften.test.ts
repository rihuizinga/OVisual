import { expect, it } from 'vitest';
import { beginRoute, maakNavigatie, volgRoute } from '../index';
import { delftseLift, draai, KANTEN, NIVEAUS, plek } from './delftseLift';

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
