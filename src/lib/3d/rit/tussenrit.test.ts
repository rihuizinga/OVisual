import { expect, test } from 'vitest';
import { maakTussenrit } from './tussenrit';

/** Rijdt tot het eind of tot de tijd op is; geeft terug wanneer hij er was en hoe hard hij hooguit ging. */
function rijd(meters: number, aankomst: number, klaarOp = 0, sec = 0.1) {
  const rit = maakTussenrit(600, 600 + meters, 22);
  let [top, was, terug, schok] = [0, 600, false, 0];
  let tijd = 0;
  for (; tijd < 2000 && !rit.isEr(); tijd += sec) {
    const vorige = rit.snelheid();
    rit.stap(sec, tijd * 1000, aankomst * 1000, tijd >= klaarOp);
    terug ||= rit.langs() < was;
    [was, top, schok] = [rit.langs(), Math.max(top, rit.snelheid()), Math.max(schok, Math.abs(rit.snelheid() - vorige) / sec)];
  }
  return { tijd, top, terug, schok, eind: rit.snelheid(), langs: rit.langs() };
}

test.each([[3300, 120], [6000, 200], [12000, 400]])('over %i meter komt hij in %i seconden aan, op kruissnelheid', (meters, sec) => {
  const { tijd, eind, terug, schok } = rijd(meters, sec);
  expect(Math.abs(tijd - sec)).toBeLessThan(12);
  expect(eind).toBeCloseTo(22, 0);
  expect(terug).toBe(false);
  expect(schok).toBeLessThan(1.1);
});

test('te laat rijdt hij door, maar nooit harder dan 140', () => {
  const { top, eind } = rijd(12000, 0);
  expect(top).toBeGreaterThan(38);
  expect(top).toBeLessThanOrEqual(38.9);
  expect(eind).toBeCloseTo(22, 0);
});

test('is het volgende station niet klaar, dan wacht hij ervoor en rijdt daarna op snelheid binnen', () => {
  const wacht = rijd(3300, 120, Infinity);
  expect(wacht.langs).toBeLessThan(600 + 3300 - 479);
  expect(wacht.eind).toBeLessThan(0.1);
  const later = rijd(3300, 120, 400);
  expect(later.tijd).toBeGreaterThan(400);
  expect(later.eind).toBeCloseTo(22, 0);
});

test('een grote stap geeft hetzelfde als veel kleine', () => {
  expect(rijd(6000, 200, 0, 1).tijd).toBeCloseTo(rijd(6000, 200, 0, 0.05).tijd, -1);
});

test('na zeven minuten op de achtergrond is hij doorgereden, in één stap net zo ver als beeld voor beeld', () => {
  const [ineens, rustig] = [maakTussenrit(600, 9600, 22), maakTussenrit(600, 9600, 22)];
  for (let sec = 1; sec <= 200; sec++) rustig.stap(1, sec * 1000, 300_000, true);
  ineens.stap(200, 200_000, 300_000, true);
  expect(ineens.langs()).toBeCloseTo(rustig.langs(), -1);
  ineens.stap(420, 620_000, 300_000, true);
  expect(ineens.isEr()).toBe(true);
  expect(ineens.minstens()).toBe(0);
});
