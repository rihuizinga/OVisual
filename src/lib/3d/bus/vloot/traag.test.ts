import { expect, test } from 'vitest';
import { naarBus } from '../binnen/ligging';
import { inBak, speel, vertrek } from './speelproef';

/** Een hele rit van het station naar Bolwerk. Elk beeld duurt zoveel seconden. */
function rit(beeldSec: number) {
  const spel = speel([vertrek(80)]);
  spel.zetTraag(beeldSec);
  const { vloot, speler } = spel;
  const bus = () => vloot.bussen()[0];
  const tijden: Record<string, number> = {};
  const wacht = (naam: string, klaar: () => boolean, hoogstens: number) => {
    expect(spel.tot(klaar, hoogstens), naam).toBe(true);
    tijden[naam] = spel.tijd();
  };
  wacht('open', () => bus()?.open() ?? false, 90);
  // Instappen gaat zo: door de deur kijk je door je eigen ogen, en daarna weer van achter jezelf.
  expect(vloot.doorDeur(speler.stand(), speler.onderweg())).toBe(false);
  spel.doe('instappen');
  wacht('door de deur', () => vloot.doorDeur(speler.stand(), speler.onderweg()), 60);
  wacht('binnen', () => vloot.binnen() && !speler.onderweg(), 150);
  wacht('weer achter jezelf', () => !vloot.doorDeur(speler.stand(), speler.onderweg()), 60);
  wacht('weg', () => bus()!.rit.fase === 'rijdt', 200);
  let eruit = 0;
  wacht('Bolwerk', () => bus()!.open() && bus()!.rit.stop === 1, 200);
  expect(inBak(bus()!, speler.stand())).toBe(true);
  spel.doe('uitstappen');
  wacht('buiten', () => {
    // Zodra je buiten staat tot je langs de stoep kijkt, blijft de camera bij je ogen.
    if (!vloot.binnen() && speler.onderweg()) eruit += Number(!vloot.doorDeur(speler.stand(), speler.onderweg()));
    return !vloot.binnen() && !speler.onderweg();
  }, 200);
  expect(eruit).toBe(0);
  spel.beeld();
  expect(vloot.doorDeur(speler.stand(), speler.onderweg())).toBe(false);
  expect(naarBus(bus()!.stand(), speler.stand()).x).toBeGreaterThan(bus()!.soort.half + 1);
  spel.stop();
  return tijden;
}

test('op een trage telefoon rijdt de bus even hard als op een snelle', { timeout: 120_000 }, () => {
  const [snel, traag] = [rit(0.05), rit(0.75)];
  expect(Math.abs(traag.open! - snel.open!)).toBeLessThan(3);
  expect(Math.abs((traag.Bolwerk! - traag.weg!) - (snel.Bolwerk! - snel.weg!))).toBeLessThan(4);
});
