import { expect, test } from 'vitest';
import { maakNavigatie } from '../../../navigatie';
import { vierkant, vloer } from '../../../navigatie/test/hulp';
import { maakSpeler } from '../../speler';
import { maakWissel } from './wissel';

const BEGIN = { x: 0, y: 0, z: 0 };
const ONDER_DE_TUIN = { x: 0, y: 0, z: 14, hoek: 1 };

/** Een stoep met een tuin erachter die 1,1 meter hoger ligt, en een helling ernaartoe. Het oude pad loopt vlak onder de tuin door. */
function stad(metHelling: boolean) {
  const paden = [vloer('oud', 'straat', vierkant(-1, -3, 1, 18))];
  const navigatie = maakNavigatie({ vloeren: [
    vloer('stoep', 'straat', vierkant(-6, -6, 6, 5)),
    ...(metHelling ? [{ ...vloer('helling', 'straat', vierkant(-2, 5, 2, 10)), hoogte: (_: number, z: number) => (z - 5) * 0.22 }] : []),
    vloer('tuin', 'straat', vierkant(-6, 10, 6, 20), 1.1),
  ] });
  return { navigatie, wissel: maakWissel({ navigatie, paden, haalPadenWeg: navigatie.voegToe({ vloeren: paden }), begin: BEGIN }) };
}

async function wacht(navigatie: ReturnType<typeof maakNavigatie>, klaar: Promise<boolean>) {
  let uit: boolean | null = null;
  void klaar.then((goed) => (uit = goed));
  for (let i = 0; i < 2000 && uit === null; i++) {
    navigatie.werk(5);
    await Promise.resolve();
  }
  return uit;
}

test('sta je op een oud pad onder de hoge tuin, dan sta je daarna op de tuin en kun je weer weg', async () => {
  const { navigatie, wissel } = stad(true);
  const wie = maakSpeler(ONDER_DE_TUIN);
  expect(await wacht(navigatie, wissel(wie))).toBe(true);
  expect(wie.stand()).toMatchObject({ x: 0, y: 1.1, z: 14, hoek: 1 });
  expect(navigatie.vloerBij(wie.stand())?.id).toBe('tuin');
  expect(navigatie.route(wie.stand(), BEGIN)).not.toBeNull();
});

test('kun je ook vanaf de tuin niet weg, dan blijft het oude pad liggen', async () => {
  const { navigatie, wissel } = stad(false);
  const wie = maakSpeler(ONDER_DE_TUIN);
  expect(await wacht(navigatie, wissel(wie))).toBe(false);
  expect(wie.stand()).toMatchObject(ONDER_DE_TUIN);
  expect(navigatie.vloerBij({ x: 0, y: 0, z: 7 })?.id).toBe('oud');
});
