import { describe, expect, it } from 'vitest';
import type { Stuur } from '../../wereld/bediening';
import { MATEN } from '../model/maten';
import { voetVan } from '../plek/parkeer';
import { afstandTot } from '../plek/rechthoek';
import type { Autogrond } from './ondergrond';
import { ACHTERUIT_MS, maakRijder, RUSTIG_MS, SNEL_MS } from './rijden';
import { maakVoorzichtig } from './voorzichtig';

const VLAK: Autogrond = { hoogte: () => 0, botst: () => false };
const BEGIN = { x: 0, y: 0, z: 0, hoek: 0, helling: 0 };
const stuur = (vooruit: number, opzij = 0, rennen = false): Stuur => ({ vooruit, opzij, rennen });
const SEC = 1 / 30;

function rijd(rijder: ReturnType<typeof maakRijder>, sec: number, hoe: Stuur, grond = VLAK, vrij?: ReturnType<typeof maakVoorzichtig>) {
  for (let t = 0; t < sec; t += SEC) rijder.ververs(SEC, hoe, grond, vrij);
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

describe('voor mensen en fietsers', () => {
  const mens = (x: number, z: number, hoek: number, snelheid: number) => ({ x, y: 0, z, hoek, snelheid });

  it('rijdt niemand aan, ook niet als iemand ineens oversteekt', () => {
    let kleinste = Infinity;
    for (let i = 0; i < 160; i++) {
      // Van links of rechts, lopend, rennend of op de fiets, op elk moment.
      const [kant, vaart] = [i % 2 ? 1 : -1, [0, 1.4, 3, 5][i % 4]!];
      const wie = mens(kant * (1.5 + (i % 7)), -8 - (i % 23) * 1.7, kant > 0 ? -Math.PI / 2 : Math.PI / 2, vaart);
      const auto = maakRijder(BEGIN, 'hatchback');
      const vrij = maakVoorzichtig(() => [wie], 'hatchback', VLAK);
      for (let t = 0; t < 8; t += SEC) {
        const { x, z, hoek, snelheid } = auto.ververs(SEC, stuur(1, 0, i % 3 === 0), VLAK, vrij);
        // Iemand die zelf tegen een stilstaande auto loopt, telt niet; die loopt er in het spel omheen.
        const ver = afstandTot(voetVan({ x, z, hoek, soort: 'hatchback' }), [wie.x, wie.z]);
        if (Math.abs(snelheid) > 0.3) kleinste = Math.min(kleinste, ver);
        wie.x += Math.sin(wie.hoek) * wie.snelheid * SEC;
      }
    }
    expect(kleinste).toBeGreaterThan(0.25);
  });

  it('remt ook achteruit, en rijdt door langs wie op de stoep staat', () => {
    const achter = [mens(0, 6, 0, 0)];
    const auto = maakRijder(BEGIN, 'hatchback');
    expect(rijd(auto, 6, stuur(-1), VLAK, maakVoorzichtig(() => achter, 'hatchback', VLAK)).z).toBeLessThan(6 - 2.4);
    const stoep = Array.from({ length: 20 }, (_, i) => mens(2.4, -i * 4, 0, 1));
    const { z } = rijd(maakRijder(BEGIN, 'hatchback'), 8, stuur(1), VLAK, maakVoorzichtig(() => stoep, 'hatchback', VLAK));
    expect(z).toBeLessThan(-45);
  });
});
