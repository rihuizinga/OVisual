import { expect, test } from 'vitest';
import { maakKraamwerk } from '../../../../personage/beweging/markt/kraamwerk';
import { NOORDKANT } from '../terras/maten';
import { KRAAM, KRAMEN } from './maten';
import { kiesPlek, klantBij, kramenBij, verkoopplekken } from './verkoopplekken';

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

test('alleen vanaf een station in de buurt loop je naar de markt', () => {
  expect(kramenBij({ lat: 52.0067, lng: 4.3564 })).toHaveLength(KRAMEN.length);
  expect(kramenBij({ lat: 52.0808, lng: 4.3247 })).toEqual([]);
  expect(new Set(plekken.map(({ nummer }) => nummer)).size).toBe(KRAMEN.length);
});
