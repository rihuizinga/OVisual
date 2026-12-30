import { expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakNavigatie } from '../../../../navigatie';
import { maakSpeler } from '../../../../wereld/speler';
import { bouwStationswereld } from '../../../bouwStationswereld';
import { meetSporen } from '../../plan';
import kaart from '../../testkaart.json';
import { DEUREN } from '../deuren';
import { maakTrommelmaat, VLEUGELS } from './maten';
import { maakDraaistand } from './stand';

/** Zo ver blijft het midden van je lijf van elke vleugel; dichterbij steekt er een schouder door het glas. */
const LIJF_M = 0.29;
const hoekTussen = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function loopErdoor(opzij: number, kant: number, deur: (typeof DEUREN)[number], wereld: ReturnType<typeof maakWereld>) {
  const { station, navigatie, stelsel: { naarLokaal, naarWereld } } = wereld;
  const maat = maakTrommelmaat(deur);
  const [ax, az] = naarWereld(...maat.bij(kant, maat.r + 1.5));
  const [bx, bz] = naarWereld(...maat.bij(kant + Math.PI, maat.r + 1.5));
  const hoek = Math.atan2(bx - ax, az - bz);
  const speler = maakSpeler({ x: ax + Math.cos(hoek) * opzij, y: maat.y, z: az + Math.sin(hoek) * opzij, hoek });
  const draai = maakDraaistand(0.4);
  let [krap, t] = [Infinity, 0];
  for (; t < 9; t += 1 / 30) {
    speler.ververs(1 / 30, { opzij: 0, vooruit: 1, rennen: false }, hoek, 5, {
      navigatie, landing: () => null, zweefhoogte: 45, liften: station.liften,
    });
    const { x, z } = speler.stand();
    const plek = maat.van(...naarLokaal([x, z]));
    const erin = plek.straal < maat.r + 0.1;
    // Er loopt steeds iemand vlak achter je aan; jij gaat voor.
    const drukte = [{ ...plek, nadert: !erin, ik: true }, ...(erin ? [{ ...plek, hoek: plek.hoek - 0.9 }] : [])];
    draai.stap(1 / 30, plek.straal < maat.r + 1.4 ? drukte : []);
    for (let k = 0; erin && k < VLEUGELS; k++) {
      const naast = hoekTussen(plek.hoek, draai.stand() + (k * Math.PI * 2) / VLEUGELS);
      if (naast < Math.PI / 2) krap = Math.min(krap, Math.sin(naast) * plek.straal);
    }
    if (Math.hypot(x - bx, z - bz) < 1) break;
  }
  return { krap, t };
}

function maakWereld() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const plan = kaart as unknown as Plattegrond;
  const station = bouwStationswereld(plan, 'DT')!;
  return {
    station, stelsel: meetSporen(plan)!.stelsel,
    navigatie: maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen }),
  };
}

test('door een draaideur kom je er altijd door, en nooit dwars door het glas', () => {
  const wereld = maakWereld();
  for (const deur of DEUREN.filter(({ soort }) => soort === 'draai').slice(0, 4)) {
    for (const kant of [0, Math.PI]) for (const opzij of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const { krap, t } = loopErdoor(opzij, kant, deur, wereld);
      expect(krap, `${deur.id} ${kant} ${opzij}`).toBeGreaterThan(LIJF_M);
      expect(t, `${deur.id} ${kant} ${opzij}`).toBeLessThan(8);
    }
  }
});
