import { describe, expect, it } from 'vitest';
import type { Stuur } from '../../wereld/bediening';
import { MATEN } from '../model/maten';
import type { Autogrond } from './ondergrond';
import { ACHTERUIT_MS, HARDST_MS, maakRijder, RUSTIG_MS, SNEL_MS } from './rijden';

const VLAK: Autogrond = { hoogte: () => 0, botst: () => false };
const BEGIN = { x: 0, y: 0, z: 0, hoek: 0, helling: 0 };
const stuur = (vooruit: number, opzij = 0, rennen = false): Stuur => ({ vooruit, opzij, rennen });
const SEC = 1 / 30;

function rijd(rijder: ReturnType<typeof maakRijder>, sec: number, hoe: Stuur, grond = VLAK) {
  for (let t = 0; t < sec; t += SEC) rijder.ververs(SEC, hoe, grond);
  return { ...rijder.stand() };
}

describe('autorijden', () => {
  it('trekt op tot dertig, en tot vijftig als je ver door veegt', () => {
    expect(rijd(maakRijder(BEGIN, 'hatchback'), 10, stuur(1)).snelheid).toBeCloseTo(RUSTIG_MS, 1);
    expect(rijd(maakRijder(BEGIN, 'hatchback'), 10, stuur(1, 0, true)).snelheid).toBeCloseTo(SNEL_MS, 1);
  });

  it('remt eerst tot stilstand en gaat pas daarna achteruit', () => {
    const auto = maakRijder(BEGIN, 'hatchback');
    rijd(auto, 5, stuur(1));
    let [stilstand, verst] = [0, 0];
    for (let t = 0; t < 6; t += SEC) {
      const { snelheid, z } = auto.ververs(SEC, stuur(-1), VLAK);
      if (snelheid === 0) stilstand += SEC;
      verst = Math.min(verst, z);
    }
    expect(stilstand).toBeGreaterThan(0.25);
    expect(auto.stand().snelheid).toBeCloseTo(-ACHTERUIT_MS, 1);
    expect(auto.stand().z).toBeGreaterThan(verst + 5);
  });

  it('gaat naar rechts als je naar rechts stuurt, en keert op een gewone straat met een plein', () => {
    const auto = maakRijder(BEGIN, 'hatchback');
    let [rechts, om] = [0, 0];
    for (let t = 0; t < 30 && om < Math.PI; t += SEC) {
      const { x, hoek } = auto.ververs(SEC, stuur(0.25, 1), VLAK);
      [rechts, om] = [Math.max(rechts, x), hoek];
    }
    expect(om).toBeGreaterThan(Math.PI);
    expect(rechts).toBeGreaterThan(6);
    expect(rechts).toBeLessThan(13);
  });

  it('stopt voor een muur, glijdt er schuin langs en komt er altijd weer vandaan', () => {
    const muur: Autogrond = { hoogte: () => 0, botst: (_x, z, straal) => z - straal < -20 };
    const recht = maakRijder(BEGIN, 'hatchback');
    expect(rijd(recht, 8, stuur(1), muur).z).toBeGreaterThan(-20 + MATEN.hatchback.lang / 2 - 0.2);
    expect(rijd(recht, 3, stuur(-1), muur).z).toBeGreaterThan(-16);
    const schuin = rijd(maakRijder({ ...BEGIN, hoek: 1.1 }, 'hatchback'), 12, stuur(1), muur);
    expect(schuin.x).toBeGreaterThan(55);
    expect(schuin.snelheid).toBeGreaterThan(3);
  });

  it('komt los als er ineens iets op zijn plek staat', () => {
    const paal: Autogrond = { hoogte: () => 0, botst: (x, z, straal) => Math.hypot(x, z) < straal + 0.2 };
    expect(rijd(maakRijder(BEGIN, 'hatchback'), 4, stuur(1), paal).z).toBeLessThan(-5);
  });

  it('volgt een helling zonder te schokken', () => {
    const heuvel: Autogrond = { hoogte: (_x, z) => Math.max(0, -z - 5) * 0.06, botst: () => false };
    const { y, helling } = rijd(maakRijder(BEGIN, 'hatchback'), 6, stuur(1), heuvel);
    expect(y).toBeGreaterThan(0.8);
    expect(helling).toBeCloseTo(Math.atan(0.06), 2);
  });
});

describe('harder en botsen', () => {
  const muur: Autogrond = { hoogte: () => 0, botst: (_x, z, straal) => z - straal < -60 };

  it('rijdt pas honderd als je daarvoor kiest', () => {
    const auto = maakRijder(BEGIN, 'hatchback');
    auto.zetHard(true);
    expect(rijd(auto, 12, stuur(1, 0, true)).snelheid).toBeCloseTo(HARDST_MS, 1);
    expect(HARDST_MS * 3.6).toBeCloseTo(100);
  });

  it('een muur op snelheid is een klap en je veert terug; stapvoets is het gewoon stoppen', () => {
    const klap = (gas: number) => {
      const auto = maakRijder(BEGIN, 'hatchback');
      let hardst = 0;
      for (let t = 0; t < 40; t += SEC) {
        auto.ververs(SEC, stuur(gas), muur);
        const voorval = auto.voorval();
        if (voorval?.soort === 'klap') hardst = Math.max(hardst, voorval.vaart);
      }
      return hardst;
    };
    expect(klap(1)).toBeGreaterThan(RUSTIG_MS * 0.9);
    expect(klap(0.2)).toBe(0);
  });

  it('rijdt nooit door iets breeds heen, zoals een bus, ook niet als dat ineens om hem heen staat', () => {
    const bus: Autogrond = { hoogte: () => 0, botst: (x, z, straal) => Math.abs(x) < 1.3 + straal && Math.abs(z + 20) < 6 + straal };
    expect(rijd(maakRijder(BEGIN, 'hatchback'), 15, stuur(1, 0, true), bus).z).toBeGreaterThan(-14);
  });

  it('gaat op snelheid over de rand van het water, en stapvoets niet', () => {
    const gracht: Autogrond = { hoogte: (_x, z) => (z < -60 ? null : 0), botst: () => false, water: (_x, z) => z < -60 };
    const plons = (gas: number) => {
      const auto = maakRijder(BEGIN, 'hatchback');
      for (let t = 0; t < 80; t += SEC) {
        auto.ververs(SEC, stuur(gas), gracht);
        if (auto.voorval()?.soort === 'water') return true;
      }
      return false;
    };
    expect(plons(1)).toBe(true);
    expect(plons(0.12)).toBe(false);
  });
});
