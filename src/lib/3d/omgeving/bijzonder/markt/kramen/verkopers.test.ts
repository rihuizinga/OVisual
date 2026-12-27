import { expect, test } from 'vitest';
import { maakKraamwerk } from '../../../../personage/beweging/markt/kraamwerk';
import { NOORDKANT } from '../terras/maten';
import { KRAAM, KRAMEN, SOORTEN } from './maten';
import { kiesPlek, klantBij, verkoopplekken, verkopersBij } from './verkoopplekken';
import { maakVerkopers } from './verkopers';

const DONDERDAG = Date.parse('2026-07-02T12:00:00Z');
const plekken = verkoopplekken(NOORDKANT.PLEK);
const ver = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test('elke verkoper kijkt over zijn eigen tafel heen, met de rug naar de kraam erachter', () => {
  expect(plekken).toHaveLength(KRAMEN.length);
  for (const plek of plekken) {
    const voor = { x: plek.x + Math.sin(plek.hoek), z: plek.z - Math.cos(plek.hoek) };
    const buur = plekken.filter((ander) => ander !== plek).sort((a, b) => ver(a, plek) - ver(b, plek))[0]!;
    expect(ver(buur, plek)).toBeCloseTo(KRAAM.diep + 0.1 - 2 * 0.28, 3);
    expect(ver(buur, voor)).toBeGreaterThan(ver(buur, plek) + 0.9);
  }
});

test('de dichtstbijzijnde kraam krijgt een verkoper, en die springt niet heen en weer', () => {
  const groente = plekken.filter(({ soort, hoek }) => soort === 'groente' && hoek === plekken[0]!.hoek);
  const [een, twee] = [groente[0]!, groente.slice(1).sort((a, b) => ver(a, groente[0]!) - ver(b, groente[0]!))[0]!];
  expect(kiesPlek(plekken, 'groente', een, null)).toBe(een);
  const halverwege = (deel: number) => ({ x: een.x + (twee.x - een.x) * deel, z: een.z + (twee.z - een.z) * deel });
  expect(kiesPlek(plekken, 'groente', halverwege(0.52), een)).toBe(een);
  expect(kiesPlek(plekken, 'groente', halverwege(0.95), een)).toBe(twee);
  expect(kiesPlek(plekken, 'groente', { x: 500, z: 0 }, een)).toBeNull();
});

test('achter een kraam langs zie je geen verkoper, ervoor wel, en hij draait zich naar je toe', () => {
  for (const plek of plekken) {
    const op = (meter: number) => ({ x: plek.x + Math.sin(plek.hoek) * meter, z: plek.z - Math.cos(plek.hoek) * meter });
    expect(kiesPlek(plekken, plek.soort, op(3), null)).toBe(plek);
    expect(kiesPlek(plekken, plek.soort, op(-3), null)).not.toBe(plek);
    const klant = klantBij(plek, op(3))!;
    expect(ver(klant, op(1.6))).toBeLessThan(1e-6);
    expect(klantBij(plek, op(-3))).toBeNull();
  }
});

test('na een paar tellen staat de verkoper recht voor je, met het hele lijf naar je toe', () => {
  for (const [nummer, plek] of plekken.entries()) {
    const werk = maakKraamwerk(plek, nummer + 1);
    const ik = { x: plek.x + Math.sin(plek.hoek) * 2.5, z: plek.z - Math.cos(plek.hoek) * 2.5 };
    for (let i = 0; i < 90; i++) werk.volg(0.05, { bezoek: klantBij(plek, ik) });
    const { x, z, hoek, snelheid } = werk.volg(0.05, { bezoek: klantBij(plek, ik) });
    expect(snelheid).toBe(0);
    expect(Math.cos(hoek - plek.hoek)).toBeGreaterThan(0.99);
    expect(ver({ x, z }, plek)).toBeLessThan(0.5);
  }
});

test('verkopers komen alleen op een marktdag, in stukjes, en gaan weer weg', { timeout: 60_000 }, () => {
  const [leeg, vol] = [maakVerkopers(false), maakVerkopers(true)];
  const loop = (werk: typeof vol, ik: { x: number; z: number }) => {
    for (let i = 0; i < 5000 && werk.ververs(ik, performance.now() + 3, DONDERDAG); i++);
  };
  for (const werk of [leeg, vol]) {
    werk.zet(NOORDKANT.PLEK);
    loop(werk, plekken[0]!);
  }
  expect(leeg.groep.children).toHaveLength(0);
  expect(vol.groep.children).toHaveLength(1);
  loop(vol, { x: 500, z: 0 });
  expect(vol.groep.children).toHaveLength(0);
  expect(SOORTEN).toHaveLength(4);
});

test('hooguit vier verkopers tegelijk, elk met andere waar, en geen op een dag zonder markt', () => {
  const er = verkopersBij(NOORDKANT.PLEK, plekken[0]!, DONDERDAG);
  expect(er.length).toBeGreaterThan(1);
  expect(new Set(er.map(({ soort }) => soort)).size).toBe(er.length);
  expect(er.length).toBeLessThanOrEqual(4);
  expect(verkopersBij(NOORDKANT.PLEK, plekken[0]!, DONDERDAG + 864e5)).toEqual([]);
  expect(verkopersBij(NOORDKANT.PLEK, plekken[0]!, DONDERDAG + 4 * 36e5)).toEqual([]);
  expect(new Set(plekken.map(({ nummer }) => nummer)).size).toBe(KRAMEN.length);
});
