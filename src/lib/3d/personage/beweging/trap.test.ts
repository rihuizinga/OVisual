import { expect, test } from 'vitest';
import { AANTAL_BOTTEN, BOT } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
/** Maten van de trappen in Delft: treden van ruim 17 centimeter hoog. */
const [HOOG, DIEP, AANTAL] = [0.172, 0.29, 24];
const LANG = AANTAL * DIEP;

/** Een trap die naar het noorden (-z) omhoog gaat, met vlakke vloer ervoor en erna. */
const blad = (_x: number, z: number) => (z >= 0 ? 0 : Math.min(AANTAL, Math.floor(-z / DIEP + 1e-9)) * HOOG);
const lijn = (z: number) => Math.min(AANTAL, Math.max(0, -z / DIEP)) * HOOG;

/** Zoveel mag de neus van een schoen de volgende trede raken. */
const NEUS = 0.005;

/** Hiel, bal en neus van beide schoenen. */
const zool = () =>
  [-1, 1].flatMap((kant) => [0.06, -0.12, -0.195].map((z) => plekVan(kant < 0 ? BOT.voetL : BOT.voetR, kant * 0.09, 0, z)));

function loop(omhoog: boolean, snelheid: number, schaal = 1) {
  const beweger = maakBeweger(0.3);
  const kant = omhoog ? -1 : 1;
  const h: Personagehouding = { x: 0, y: 0, z: omhoog ? 2.5 : -LANG - 2.5, hoek: omhoog ? 0 : Math.PI, gebaar: 'lopen', snelheid };
  h.trap = { hoogte: blad, optrede: HOOG, aantrede: DIEP };
  let vorige: ReturnType<typeof zool> = [];
  const uitslag = { diepst: 0, zweeft: 0, glijdt: 0, sprong: 0 };
  for (let i = 0; i * SEC * snelheid < LANG + 5; i++) {
    h.z += kant * snelheid * SEC;
    h.y = lijn(h.z);
    beweger.beweeg(h, SEC, { ...drager, schaal }, uit, 0);
    const nu = zool();
    const w = kant * h.z + (omhoog ? 0 : LANG);
    if (i > 5) {
      const stap = nu.map((p, n) => Math.hypot(...p.map((v, k) => v - vorige[n]![k]!)));
      uitslag.sprong = Math.max(uitslag.sprong, ...stap);
      // Pas na een paar treden loopt iemand in de maat van de trap.
      if (w > 1.5 && w < LANG - 0.5) {
        for (const [x, y, z] of nu) uitslag.diepst = Math.max(uitslag.diepst, blad(x, z - kant * NEUS) - y);
        const stil = stap.indexOf(Math.min(...stap));
        uitslag.glijdt = Math.max(uitslag.glijdt, stap[stil]!);
        uitslag.zweeft = Math.max(uitslag.zweeft, Math.min(...nu.map(([x, y, z]) => Math.abs(y - blad(x, z)))));
      }
    }
    vorige = nu;
  }
  return uitslag;
}

test.each([
  ['omhoog', true, 0.6],
  ['omhoog en stevig door', true, 0.9],
  ['omlaag', false, 0.7],
] as const)('voeten staan op de treden en gaan nergens doorheen: %s', (_naam, omhoog, snelheid) => {
  const { diepst, zweeft, glijdt, sprong } = loop(omhoog, snelheid);
  // De neus buigt bij het afzetten hooguit een centimeter in het blad.
  expect(diepst).toBeLessThan(0.012);
  expect(zweeft).toBeLessThan(0.004);
  // Bij het afzetten komt de hiel los; de bal schuift dan een paar millimeter.
  expect(glijdt).toBeLessThan(0.006);
  expect(sprong).toBeLessThan(0.12);
});

test.each([true, false])('ook wie vlug loopt komt vanaf de vloer goed op de trap (omhoog: %s)', (omhoog) => {
  const { diepst, zweeft, glijdt } = loop(omhoog, 1.35);
  // Bijna vijf stappen per seconde: tussen twee stappen zijn even beide voeten in beweging, hooguit één beeld.
  expect(diepst).toBeLessThan(0.016);
  expect(zweeft).toBeLessThan(0.02);
  expect(glijdt).toBeLessThan(0.012);
});

test('de schaduw van een voet ligt op de trede eronder, ook als die voet in de lucht is', () => {
  const beweger = maakBeweger(0.3);
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid: 0.6 };
  h.trap = { hoogte: blad, optrede: HOOG, aantrede: DIEP };
  const gezicht = AANTAL_BOTTEN * 12;
  for (let i = 0; i < 400; i++) {
    h.z -= h.snelheid * SEC;
    h.y = lijn(h.z);
    beweger.beweeg(h, SEC, drager, uit, 0);
    [BOT.voetL, BOT.voetR].forEach((bot, kant) => {
      const enkel = plekVan(bot, (kant === 0 ? -1 : 1) * 0.09, 0.08, 0);
      expect(uit[gezicht + 9 + kant]!).toBeLessThan(enkel[1]);
    });
  }
});
