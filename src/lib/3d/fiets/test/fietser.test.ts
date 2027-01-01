import { describe, expect, it } from 'vitest';
import type { Stuur } from '../../wereld/bediening';
import { maakProjectie } from '../../spoor/wereld';
import { maakFietser } from '../rijden/fietser';
import { remweg } from '../rijden/krachten';
import { wielen, type Pose } from '../rijden/plaats';
import { maakToeval } from '../toeval';
import type { Rijdbaar } from '../typen';
import { maakRijvlak } from '../wegen/rijvlak';
import type { Wegvlak } from '../../../wegen/wegdelen';
import kaart from './delft.json';

const SEC = 1 / 30;
const straat: Rijdbaar = () => ({ soort: 'straat', hoogte: 0 });
const stuur = (vooruit: number, opzij = 0, rennen = false): Stuur => ({ vooruit, opzij, rennen });
const begin: Pose = { x: 0, y: 0, z: 0, hoek: 0 };

function rijd(fietser: ReturnType<typeof maakFietser>, sec: number, met: Stuur, rijdbaar = straat) {
  for (let t = 0; t < sec; t += SEC) fietser.ververs(SEC, met, rijdbaar);
  return fietser.stand();
}

const delft = maakRijvlak({ wegen: kaart.wegen as unknown as Wegvlak[], naarMeters: maakProjectie(kaart.station), straal: 340 });

describe('rijden', () => {
  it('haalt zo’n 16 kilometer per uur, en 24 als je haast hebt', () => {
    expect(rijd(maakFietser(begin), 12, stuur(1)).snelheid * 3.6).toBeCloseTo(16, 0);
    expect(rijd(maakFietser(begin), 15, stuur(1, 0, true)).snelheid * 3.6).toBeCloseTo(24, 0);
  });

  it('haalt 50 als je op de meter voor harder kiest, en staat dan op tijd weer stil', () => {
    const hard = { ...stuur(1, 0, true), hard: true };
    const fietser = maakFietser(begin);
    const { snelheid, z } = rijd(fietser, 15, hard);
    expect(snelheid * 3.6).toBeCloseTo(50, 0);
    expect(z - rijd(fietser, 5, stuur(-1)).z).toBeLessThan(remweg(snelheid) * 1.33);
    expect(rijd(maakFietser(begin), 12, { ...stuur(1), hard: true }).snelheid * 3.6).toBeCloseTo(30, 0);
  });

  it('draait lopend niet sneller dan zonder fiets', () => {
    const plein: Rijdbaar = () => ({ soort: 'voetgebied', hoogte: 0 });
    const fietser = maakFietser(begin, undefined, true);
    rijd(fietser, 2, stuur(1), plein);
    for (let t = 0; t < 3; t += SEC) {
      const { hoek } = fietser.stand();
      expect((fietser.ververs(SEC, stuur(1, 1), plein).hoek - hoek) / SEC).toBeLessThan(1.8);
    }
  });

  it.each([1, -1])('keert lopend om op een smalle stoep, ook met alleen opzij: %s', (kant) => {
    const stoep: Rijdbaar = ({ x }) => (Math.abs(x) < 1.5 ? { soort: 'voetgebied', hoogte: 0 } : null);
    for (const vooruit of [0, 0.7]) {
      const fietser = maakFietser(begin, undefined, true);
      rijd(fietser, 1, stuur(1), stoep);
      let verst = 0;
      for (let t = 0; t < 6; t += SEC) verst = Math.max(verst, fietser.ververs(SEC, stuur(vooruit, kant), stoep).hoek * kant);
      expect(verst).toBeGreaterThan(2.6);
    }
  });

  it('rolt uit als je stopt met trappen en remt een stuk korter', () => {
    const weg = (met: Stuur) => {
      const fietser = maakFietser(begin);
      const van = rijd(fietser, 12, stuur(1)).z;
      for (let t = 0; t < 60 && fietser.stand().snelheid > 0.01; t += SEC) fietser.ververs(SEC, met, straat);
      return van - fietser.stand().z;
    };
    expect(weg(stuur(-1))).toBeGreaterThan(2.5);
    expect(weg(stuur(-1))).toBeLessThan(4);
    expect(weg(stuur(0))).toBeGreaterThan(20);
  });

  it('stuurt stapvoets krap en op snelheid ruim, en helt dan over', () => {
    const straal = (rennen: boolean) => {
      const fietser = maakFietser(begin);
      rijd(fietser, 12, stuur(rennen ? 1 : 0.3, 0, rennen));
      const { hoek } = rijd(fietser, 1, stuur(rennen ? 1 : 0.3, 1, rennen));
      const { hoek: na, snelheid, helling } = rijd(fietser, 0.5, stuur(rennen ? 1 : 0.3, 1, rennen));
      return { straal: (snelheid * 0.5) / (na - hoek), helling };
    };
    expect(straal(false).straal).toBeLessThan(2);
    expect(straal(true).straal).toBeGreaterThan(10);
    expect(straal(true).helling).toBeGreaterThan(0.2);
  });

  it.each([-1, 1])('draait het voorwiel en de fiets samen bij vol insturen naar %s', (kant) => {
    const fiets = maakFietser(begin, 1.12, true);
    const recht = { ...stuur(0.4, 0, true), hard: true, zelfSturen: true };
    const bocht = { ...recht, opzij: kant };
    const voor = rijd(fiets, 10, recht);
    expect(voor.snelheid * 3.6).toBeCloseTo(20, 0);
    const eerste = fiets.ververs(SEC, bocht, straat);
    expect(eerste.snelheid).toBeGreaterThan(voor.snelheid - 0.2);
    const na = rijd(fiets, 1, bocht);
    expect(na.stuur * kant).toBeGreaterThan(Math.PI / 6);
    expect(na.hoek * kant).toBeGreaterThan(Math.PI / 2);
    expect(na.snelheid * 3.6).toBeCloseTo(12, 0);
    const volgende = fiets.ververs(SEC, bocht, straat);
    expect(volgende.hoek - na.hoek).toBeCloseTo(SEC * volgende.snelheid * Math.tan(volgende.stuur) / 1.12, 6);
    expect(rijd(fiets, 0.4, recht).stuur).toBeCloseTo(0);
  });

  it('houdt de oorspronkelijke koers voor kleine correcties en automatische routes', () => {
    const rit = (opzij: number, zelfSturen: boolean) => {
      const fiets = maakFietser(begin, undefined, true);
      rijd(fiets, 12, stuur(1));
      return rijd(fiets, 1, { ...stuur(1, opzij), zelfSturen });
    };
    expect(rit(0.35, true)).toEqual(rit(0.35, false));
    expect(rit(1, false).snelheid * 3.6).toBeCloseTo(16, 0);
  });

  it('gaat bergop trager, bergaf harder en blijft op een helling staan', () => {
    const berg = (kant: number): Rijdbaar => ({ z }) => ({ soort: 'straat', hoogte: -z * 0.06 * kant });
    expect(rijd(maakFietser(begin), 10, stuur(1), berg(1)).snelheid).toBeLessThan(4.44);
    expect(rijd(maakFietser(begin), 10, stuur(1), berg(1)).snelheid).toBeGreaterThan(2);
    expect(rijd(maakFietser(begin), 10, stuur(1), berg(-1)).snelheid).toBeGreaterThan(4.44);
    expect(rijd(maakFietser(begin), 5, stuur(0), berg(-1)).snelheid).toBe(0);
  });

  it('rijdt zacht van de stoep af naar een lagere rijbaan en er weer op', () => {
    const stoeprand: Rijdbaar = ({ z }) => ({ soort: 'straat', hoogte: z < -10 && z > -30 ? -0.08 : 0 });
    const fietser = maakFietser(begin);
    let [vorige, laagst, sprong] = [0, 0, 0];
    for (let t = 0; t < 14; t += SEC) {
      const { y } = fietser.ververs(SEC, stuur(1), stoeprand);
      [sprong, laagst, vorige] = [Math.max(sprong, Math.abs(y - vorige)), Math.min(laagst, y), y];
    }
    expect(fietser.stand().z).toBeLessThan(-32);
    expect(laagst).toBeCloseTo(-0.08, 2);
    expect(sprong).toBeLessThan(0.03);
    expect(fietser.stand().y).toBeCloseTo(0, 2);
  });

  it('volgt de hoogte van de grond die de omgeving geeft', () => {
    const laag = maakRijvlak({
      wegen: kaart.wegen as unknown as Wegvlak[], naarMeters: maakProjectie(kaart.station), straal: 100, hoogteOp: () => -0.08,
    });
    expect(laag.rijdbaar({ x: 77, y: 0, z: -40 })?.hoogte).toBe(-0.08);
    expect(rijd(maakFietser({ x: 77, y: 0, z: -40, hoek: -0.4 }), 3, stuur(1), laag.rijdbaar).y).toBeCloseTo(-0.08, 3);
  });

  it('loopt met de fiets aan de hand door een voetgebied en stapt daarna weer op', () => {
    const plein: Rijdbaar = ({ z }) => ({ soort: z < -20 && z > -40 ? 'voetgebied' : 'fietspad', hoogte: 0 });
    const fietser = maakFietser(begin);
    while (fietser.stand().z > -30) fietser.ververs(SEC, stuur(1), plein);
    expect(fietser.stand()).toMatchObject({ modus: 'aan de hand' });
    expect(fietser.stand().snelheid).toBeLessThanOrEqual(2.2);
    while (fietser.stand().z > -50) fietser.ververs(SEC, stuur(1), plein);
    expect(fietser.modus()).toBe('rijden');
  });
});

describe('veilig', () => {
  it('blijft tienduizend willekeurige stappen in Delft op de weg en komt vooruit', () => {
    for (const zaad of [1, 2, 3]) {
      const toeval = maakToeval(zaad);
      const fietser = maakFietser({ x: 77, y: 0, z: -40, hoek: 0 });
      let met = stuur(1);
      const bezocht = new Set<string>();
      for (let i = 0; i < 10_000; i++) {
        if (i % 20 === 0) met = stuur(toeval() * 2.4 - 0.8, toeval() * 2 - 1, toeval() < 0.3);
        const na = fietser.ververs(SEC, met, delft.rijdbaar);
        if (!wielen(na, delft.rijdbaar)) throw new Error(`Van de weg bij stap ${i}`);
        bezocht.add(`${Math.round(na.x / 5)},${Math.round(na.z / 5)}`);
      }
      expect(bezocht.size).toBeGreaterThan(20);
    }
  });

  it('komt uit elke hoek van een doodlopend pad, ook als je vooruit blijft duwen', () => {
    const steeg: Rijdbaar = ({ x, z }) =>
      (Math.abs(x) < 0.9 && z > -10 && z < 40) || (z >= 40 && z < 60 && Math.abs(x) < 20) ? { soort: 'straat', hoogte: 0 } : null;
    for (const opzij of [0, 0.4, -1]) {
      const fietser = maakFietser(begin);
      rijd(fietser, 6, stuur(1, opzij), steeg);
      for (let t = 0; t < 40 && fietser.stand().z < 20; t += SEC) fietser.ververs(SEC, stuur(1), steeg);
      expect(fietser.stand().z).toBeGreaterThan(20);
    }
  });

  it('stopt niet voor een schuine muur maar glijdt erlangs', () => {
    const muur: Rijdbaar = ({ x, z }) => (x < 6 - z * -0.3 && x > -5 ? { soort: 'straat', hoogte: 0 } : null);
    expect(rijd(maakFietser(begin), 20, stuur(1), muur).z).toBeLessThan(-14);
  });

  it('laat je altijd veilig afstappen', () => {
    const fietser = maakFietser({ x: 77, y: 0, z: -40, hoek: 0 });
    const toeval = maakToeval(9);
    for (let i = 0; i < 200; i++) {
      rijd(fietser, 1, stuur(1, toeval() * 2 - 1), delft.rijdbaar);
      const plek = fietser.afstap((p) => (delft.rijdbaar(p) ? { ...p, y: 0 } : null));
      expect(plek && delft.rijdbaar(plek)).toBeTruthy();
    }
    expect(fietser.afstap(() => null)).toBeNull();
  });
});
