import { expect, test } from 'vitest';
import { maakLiftverkeer } from './liftverkeer';

const HOOGTES = [0, -4.2, -9];
const STAP_S = 0.05;

/** Laat de lift rijden tot de deur op `niveau` open is; geeft de seconden terug, of null als dat te lang duurt. */
function tot(lift: ReturnType<typeof maakLiftverkeer>, niveau: number, elke: () => void = () => {}, hoogstens = 60) {
  for (let t = 0; t < hoogstens; t += STAP_S) {
    if (lift.opening(niveau) === 1) return t;
    elke();
    lift.ververs(STAP_S);
  }
  return null;
}

test('wie bij de deur blijft drukken houdt de lift niet vast voor een ander', () => {
  const lift = maakLiftverkeer(HOOGTES);
  lift.roep(2);
  expect(tot(lift, 2, () => lift.roep(0))).toBeLessThan(25);
  // Daarna is de drukker boven weer aan de beurt, ook als beneden iemand blijft drukken.
  lift.roep(0);
  expect(tot(lift, 0, () => lift.roep(2))).toBeLessThan(25);
});

test('oproepen gaan op volgorde, en wie onderweg wacht mag meteen mee', () => {
  const lift = maakLiftverkeer(HOOGTES);
  lift.roep(2);
  lift.roep(1);
  const bezocht: number[] = [];
  for (let t = 0; t < 60 && bezocht.length < 3; t += STAP_S) {
    const open = HOOGTES.findIndex((_, i) => lift.opening(i) === 1);
    if (open >= 0 && bezocht.at(-1) !== open) bezocht.push(open);
    lift.ververs(STAP_S);
  }
  expect(bezocht).toEqual([0, 1, 2]);
});

test('de lift rijdt alleen met dichte deur, en blijft lang genoeg open om in te stappen', () => {
  const lift = maakLiftverkeer(HOOGTES);
  let [vorige, open] = [lift.hoogte(), 0];
  const beurten: number[] = [];
  for (let t = 0; t < 300; t += STAP_S) {
    HOOGTES.forEach((_, i) => lift.roep(i));
    lift.ververs(STAP_S);
    const deur = Math.max(...HOOGTES.map((_, i) => lift.opening(i)));
    if (lift.hoogte() !== vorige) expect(deur).toBe(0);
    if (deur === 1) open += STAP_S;
    else if (open > 0) open = (beurten.push(open), 0);
    vorige = lift.hoogte();
  }
  expect(beurten.length).toBeGreaterThan(8);
  expect(Math.min(...beurten)).toBeGreaterThan(2);
});
