import { describe, expect, it, vi } from 'vitest';
import type { Stuur } from '../../wereld/bediening';
import { maakSpeler } from '../../wereld/speler';
import type { Houding, Vloer } from '../../wereld/typen';
import type { Geparkeerd } from '../typen';
import type { Autogrond } from './ondergrond';
import { maakZelfRijden } from './zelfRijden';

const VLAK: Autogrond = { hoogte: () => 0, botst: () => false };
const AUTO: Geparkeerd = { id: 'a', soort: 'elektrisch', kleur: '#fff', kenteken: 1, x: 0, y: 0, z: 0, hoek: 0, helling: 0, laadt: 1 };
const GAS: Stuur = { vooruit: 1, opzij: 0, rennen: false };

const STOEP = { id: 'stoep:1', soort: 'straat', hoogte: () => 0 } as unknown as Vloer;

function opzet(vloerBij: () => Vloer | null = () => STOEP, autogrond = VLAK, mensen: Houding[] = []) {
  const speler = maakSpeler({ x: -1.6, y: 0, z: 0, hoek: 0 });
  let [autos, zoom]: [Geparkeerd[], number] = [[AUTO], 4.6];
  const [speel, bijBericht] = [vi.fn(), vi.fn()];
  const zelf = maakZelfRijden({
    speler, kijker: { zoom: () => zoom, zetZoom: (nieuw) => void (zoom = nieuw) }, navigatie: { vloerBij, botst: () => false },
    grond: () => 0, mensen: () => mensen, bijBericht, speel,
  }, {
    autos: () => autos, autogrond,
    pak: ({ id }) => void (autos = autos.filter((auto) => auto.id !== id)), zetNeer: (auto) => void autos.push(auto),
  });
  const doe = (id: string) => zelf.dingen(speler.stand())[0]?.handelingen().find((een) => een.id === id)?.doe();
  const knoppen = () => zelf.dingen(speler.stand()).flatMap((ding) => ding.handelingen().map(({ id }) => id));
  const rijd = (sec: number, stuur: Stuur) => {
    for (let t = 0; t < sec; t += 0.05) zelf.ververs(0.05, stuur, 0);
  };
  return { speler, zelf, doe, knoppen, rijd, speel, bijBericht, zoom: () => zoom, autos: () => autos };
}

describe('zelf rijden', () => {
  it('je stapt in, rijdt weg, stopt en stapt uit naast de auto, die daar blijft staan', () => {
    const { speler, doe, knoppen, rijd, zelf, autos, zoom, speel } = opzet();
    expect(knoppen()).toEqual(['instappen']);
    doe('instappen');
    expect(autos()).toHaveLength(0);
    expect(zoom()).toBeGreaterThan(6);
    rijd(3, GAS);
    expect(knoppen()).toEqual(['claxon']);
    expect(speler.stand().z).toBeLessThan(-8);
    rijd(3, { ...GAS, vooruit: 0 });
    rijd(1.2, { ...GAS, vooruit: -1 });
    rijd(1, { ...GAS, vooruit: 0 });
    expect(knoppen()).toEqual(['uitstappen', 'claxon']);
    doe('uitstappen');
    expect(zelf.rijdt()).toBe(false);
    const [neer] = autos();
    expect(neer!.laadt).toBeUndefined();
    expect(Math.hypot(speler.stand().x - neer!.x, speler.stand().z - neer!.z)).toBeLessThan(2);
    expect(Math.abs(speler.stand().x - neer!.x)).toBeGreaterThan(1.3);
    expect(zoom()).toBe(4.6);
    expect(speel.mock.calls.filter(([wat]) => wat === 'deur')).toHaveLength(2);
    expect(knoppen()).toEqual(['instappen']);
  });

  it('je blijft zitten als er nergens plek is om uit te stappen, en hoort waarom', () => {
    const { doe, zelf, rijd, bijBericht } = opzet(() => null);
    doe('instappen');
    rijd(0.5, { ...GAS, vooruit: 0 });
    doe('uitstappen');
    expect(zelf.rijdt()).toBe(true);
    expect(bijBericht).toHaveBeenLastCalledWith(expect.stringContaining('niet uitstappen'));
  });

  it('een beeld van nul seconden doet niets', () => {
    const { doe, zelf, speler } = opzet();
    doe('instappen');
    zelf.ververs(0, GAS, 0);
    expect(Object.values(speler.stand()).every(Number.isFinite)).toBe(true);
  });

  it('rijdt iemand omver, één keer per val, en wie naast de auto staat niet', () => {
    const mens = (x: number, z: number): Houding => ({ x, y: 0, z, hoek: 0, snelheid: 0, gebaar: 'staan' });
    const mensen = [mens(0.3, -14), mens(2.5, -14)];
    const { doe, rijd, speel } = opzet(undefined, VLAK, mensen);
    doe('instappen');
    rijd(4, GAS);
    expect(mensen[0]!.val).toBeDefined();
    expect(mensen[0]!.val!.vx).toBeGreaterThan(0);
    expect(mensen[1]!.val).toBeUndefined();
    expect(speel.mock.calls.filter(([wat]) => wat === 'bons')).toHaveLength(1);
  });

  it('een harde klap maakt de auto stuk; hij blijft dat ook als je hem neerzet', () => {
    const muur: Autogrond = { hoogte: () => 0, botst: (_x, z, straal) => z - straal < -60 };
    const { doe, rijd, zelf, autos, bijBericht } = opzet(undefined, muur);
    doe('instappen');
    zelf.zetHard(true);
    rijd(8, { ...GAS, rennen: true });
    expect(bijBericht).toHaveBeenLastCalledWith(expect.stringContaining('Total loss'));
    rijd(10, GAS);
    expect(zelf.meter()).toMatchObject({ kmu: 0, hard: true });
    doe('uitstappen');
    expect(autos()[0]!.schade!.voor).toBe(3);
  });

  it('je rijdt de gracht in, de auto zinkt en jij staat weer op de kant', () => {
    const gracht: Autogrond = { hoogte: (_x, z) => (z < -30 ? null : 0), botst: () => false, water: (_x, z) => z < -30 };
    const { doe, rijd, zelf, speler, autos, speel } = opzet(undefined, gracht);
    doe('instappen');
    rijd(6, GAS);
    expect(speel.mock.calls.map(([wat]) => wat)).toContain('plons');
    expect(zelf.mijn()!.y).toBeLessThan(-1.5);
    rijd(6, GAS);
    expect(zelf.rijdt()).toBe(false);
    expect(autos()).toHaveLength(0);
    expect(speler.stand().z).toBeGreaterThan(-30);
    expect(speler.stand().y).toBe(0);
  });
});
