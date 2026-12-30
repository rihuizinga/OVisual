import { expect, test } from 'vitest';
import { BOT } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const [HOOG, DIEP] = [0.172, 0.29];
/** Een lange trap die naar het noorden (-z) omhoog gaat. */
const blad = (_x: number, z: number) => Math.floor(-z / DIEP + 1e-9) * HOOG;

/** Rent een eind over de trap, stopt, en geeft hoe ver bekken en voeten daarbij boven hun trede uitkomen. */
function stop(omhoog: boolean, snelheid: number, seconden: number) {
  const beweger = maakBeweger(0.3);
  const kant = omhoog ? -1 : 1;
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: omhoog ? 0 : Math.PI, gebaar: 'lopen', snelheid };
  h.trap = { hoogte: blad, optrede: HOOG, aantrede: DIEP };
  const beeld = () => {
    h.y = (-h.z / DIEP) * HOOG;
    beweger.beweeg(h, SEC, drager, uit, 0);
  };
  for (let t = 0; t < seconden; t += SEC) {
    h.z += kant * snelheid * SEC;
    beeld();
  }
  const heup = plekVan(BOT.bekken, 0, 0, 0)[1]! - h.y;
  [h.snelheid, h.gebaar] = [0, 'staan'];
  let [hoogst, laagst, voet] = [0, 0, 0];
  for (let t = 0; t < 1.5; t += SEC) {
    beeld();
    const nu = plekVan(BOT.bekken, 0, 0, 0)[1]! - h.y - heup;
    [hoogst, laagst] = [Math.max(hoogst, nu), Math.min(laagst, nu)];
    for (const bot of [BOT.voetL, BOT.voetR]) voet = Math.max(voet, plekVan(bot, 0, 0, 0)[1]! - h.y);
  }
  return { hoogst, laagst, voet };
}

test.each([
  ['rennend omlaag', false, 3.6], ['lopend omlaag', false, 1.2], ['rennend omhoog', true, 3.6], ['lopend omhoog', true, 1],
] as const)('wie op een trap stopt, springt niet op: %s', (_naam, omhoog, snelheid) => {
  for (const seconden of [2, 2.13, 2.27, 2.4]) {
    const { hoogst, laagst, voet } = stop(omhoog, snelheid, seconden);
    expect(hoogst).toBeLessThan(0.16);
    expect(laagst).toBeGreaterThan(-0.2);
    // Een trede hoger dan het lijf, plus de voet zelf en een stapje.
    expect(voet).toBeLessThan(0.4);
  }
});
