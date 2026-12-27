import { expect, test } from 'vitest';
import { BOT, BOVENBEEN, ENKEL_Y, HEUP, ONDERBEEN } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';

const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const [PER_SEC, GRADEN] = [200, 180 / Math.PI];
/**
 * Ongeveer de knie van een gezonde volwassene die rustig loopt (gemiddelde uit de leerboeken), in graden:
 * elke twintigste van een schrede, vanaf de hiel op de grond.
 */
const ECHT = [6, 10, 17, 19, 17, 13, 10, 8, 8, 10, 15, 26, 40, 53, 60, 59, 50, 35, 18, 6, 5];

function meetBeen() {
  const plek = (bot: number, y: number, z = 0) => [...plekVan(bot, HEUP[0], y, z)] as [number, number, number];
  const [heup, enkel] = [plek(BOT.bovenbeenR, HEUP[1]), plek(BOT.voetR, ENKEL_Y)];
  const [teen, hiel] = [plek(BOT.voetR, ENKEL_Y, -0.1), plek(BOT.voetR, 0, 0.055)];
  const been = Math.hypot(heup[0] - enkel[0], heup[1] - enkel[1], heup[2] - enkel[2]);
  const cos = (BOVENBEEN ** 2 + ONDERBEEN ** 2 - been ** 2) / (2 * BOVENBEEN * ONDERBEEN);
  return { knie: 180 - Math.acos(Math.max(-1, Math.min(1, cos))) * GRADEN, teenOp: teen[1] > enkel[1], hiel: hiel[2] };
}

/** De knie over één schrede, op dezelfde momenten als `ECHT`. */
function kniePerSchrede(snelheid: number): number[] {
  const beweger = maakBeweger(0.3);
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid };
  const [knies, landt]: [number[], number[]] = [[], []];
  let [was, stond] = [0, true];
  for (let i = 0; i < 900; i++) {
    h.z -= snelheid / PER_SEC;
    beweger.beweeg(h, 1 / PER_SEC, drager, uit, 0);
    const { knie, teenOp, hiel } = meetBeen();
    const staat = Math.abs(hiel - was) < 0.0012;
    if (i > 300 && staat && !stond && teenOp) landt.push(i);
    [was, stond] = [hiel, staat];
    knies.push(knie);
  }
  const begin = landt[0]!;
  const eind = landt.find((i) => i > begin + 60)!;
  return ECHT.map((_, i) => knies[Math.round(begin + ((eind - begin) * i) / 20)]!);
}

test.each([0.8, 1.1, 1.35, 1.6])('bij %s m/s buigt de knie als bij een echte wandelaar', (snelheid) => {
  const knie = kniePerSchrede(snelheid);
  const afwijking = Math.sqrt(knie.reduce((som, graden, i) => som + (graden - ECHT[i]!) ** 2, 0) / ECHT.length);
  expect(afwijking).toBeLessThan(11);
  // Op het been waar iemand op staat, blijft de knie bijna recht; in de zwaai buigt hij flink, maar niet te veel.
  expect(Math.max(...knie.slice(0, 9))).toBeLessThan(20);
  expect(Math.max(...knie)).toBeGreaterThan(50);
  expect(Math.max(...knie)).toBeLessThan(64);
});
