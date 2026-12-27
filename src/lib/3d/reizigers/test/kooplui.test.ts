import { expect, test, vi } from 'vitest';
import { zetAanreiken } from '../../omgeving/bijzonder/markt/kramen/aanreiken';
import { KRAAM } from '../../omgeving/bijzonder/markt/kramen/maten';
import { kramenBij } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { maakKooplui } from '../markt/kooplui';

const DONDERDAG = Date.parse('2026-07-02T12:00:00Z');
const kramen = kramenBij({ lat: 52.0067, lng: 4.3564 });
const beeld = { zet: vi.fn() } as unknown as Beeld;
const eerste = kramen[0]!;
/** Zoveel meter voor deze kraam. */
const voor = ({ x, z, hoek } = eerste, ver = 3): Plaats => ({ x: x + Math.sin(hoek) * ver, y: 0, z: z - Math.cos(hoek) * ver });
const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

function begin({ nu = DONDERDAG, ziet = () => true, rustig = false } = {}) {
  const klok = { nu };
  const lui = maakKooplui({ kramen, vanaf: 60, zicht: { ziet, teken: () => true }, nu: () => klok.nu, rustig });
  const speel = (sec: number, ik: Plaats, elk = () => {}) => {
    for (let t = 0; t < sec; t += 0.1) {
      lui.ververs(0.1, ik, beeld);
      elk();
    }
  };
  return { klok, lui, speel };
}

test('op een andere dag is er niemand, en maken we ook niemand aan', () => {
  const { lui, speel } = begin({ nu: DONDERDAG + 864e5 });
  speel(1, voor());
  expect(lui.alle).toHaveLength(0);
});

test('hooguit acht verkopers, elk achter een eigen kraam met de eigen waar', () => {
  const { lui, speel } = begin();
  speel(2, voor());
  const er = lui.aanwezig();
  expect(er.length).toBeGreaterThan(4);
  expect(er.length).toBeLessThanOrEqual(8);
  const plekken = er.map((r) => kramen.reduce((a, b) => (ver(a, r.houding) < ver(b, r.houding) ? a : b)));
  expect(new Set(plekken).size).toBe(er.length);
  er.forEach((r, i) => expect(r.balie!.soort).toBe(`${plekken[i]!.soort}kraam`));
  // Bij de kraam waar je voor staat, is altijd iemand; die kijkt je aan, en jij staat voor de tafel.
  const dichtst = er[plekken.indexOf(eerste)]!;
  expect(ver(dichtst.houding, eerste)).toBeLessThan(1.5);
  expect(ver(dichtst.balie!.loket, dichtst.houding)).toBeCloseTo(1.75, 5);
  expect(Math.cos(dichtst.balie!.loket.hoek - eerste.hoek)).toBeCloseTo(-1, 5);
});

test('loop je langs de kramen, dan verspringt er niemand waar je bij staat', () => {
  const { lui, speel } = begin();
  const [van, naar] = [voor(kramen[0]), voor(kramen[2])];
  speel(2, van);
  const was = new Map(lui.alle.map((r) => [r.wie, { ...r.houding }]));
  let deel = 0;
  speel(12, van, () => {
    deel = Math.min(1, deel + 0.01);
    lui.ververs(0, { x: van.x + (naar.x - van.x) * deel, y: 0, z: van.z + (naar.z - van.z) * deel }, beeld);
    for (const r of lui.aanwezig()) {
      const eerder = was.get(r.wie)!;
      // Alleen wie net helemaal vervaagd is, mag ergens anders verschijnen.
      if (ver(eerder, r.houding) > 0.3) expect(r.houding.zichtbaar ?? 1).toBeLessThan(0.3);
      was.set(r.wie, { ...r.houding });
    }
  });
});

test('sta je stil voor de tafel, dan helpt die verkoper jou; loop je verder, dan niet meer', () => {
  const { lui, speel } = begin();
  speel(2, voor());
  expect(lui.helpt()).toBeNull();
  const tafel = voor(eerste, 1.75);
  speel(1, tafel);
  expect(ver(lui.helpt()!.houding, eerste)).toBeLessThan(1.5);
  speel(0.1, voor(eerste, 1.9));
  expect(lui.helpt()).toBeNull();
});

test('na vijven gaat iedereen naar huis, behalve wie nog met je praat', () => {
  const { klok, lui, speel } = begin();
  speel(2, voor());
  const [prater] = lui.aanwezig();
  prater!.aandacht = { voor: voor(), gebaar: 'praten', gezicht: 'blij' };
  klok.nu += 4 * 36e5;
  speel(2, voor());
  expect(lui.aanwezig()).toEqual([prater]);
  prater!.aandacht = null;
  speel(2, voor());
  expect(lui.aanwezig()).toEqual([]);
});

test('ver van de markt staat er niemand', () => {
  const { lui, speel } = begin();
  speel(1, { x: 0, y: 0, z: 0 });
  expect(lui.aanwezig()).toEqual([]);
});

/** De tafel, in meters voor het midden van de kraam. De waren liggen tot 27 centimeter hoog. */
const TAFEL = [0.1, 0.85] as const;

test('het lijf blijft achter de tafel, en de hand boven de waren', () => {
  const { lui, speel } = begin();
  let keren = 0;
  const kijk = () => {
    for (const { houding, aanwezig } of lui.alle) {
      if (!aanwezig) continue;
      const kraam = kramen.reduce((a, b) => (ver(a, houding) < ver(b, houding) ? a : b));
      const naarVoor = ({ x, z }: Plaats) => (x - kraam.x) * Math.sin(kraam.hoek) - (z - kraam.z) * Math.cos(kraam.hoek) - 0.28;
      expect(naarVoor(houding)).toBeLessThan(TAFEL[0] - 0.25);
      if (!houding.reik) continue;
      const voren = naarVoor(houding.reik);
      expect(voren).toBeLessThan(TAFEL[1]);
      expect(houding.reik.y).toBeGreaterThan(KRAAM.tafel + 0.3);
      keren++;
    }
  };
  speel(60, voor(eerste, 12), kijk);
  expect(keren).toBeGreaterThan(50);
});

test('koop je iets, dan reikt de verkoper van die kraam het aan, en niemand anders', () => {
  const { lui, speel } = begin();
  speel(4, voor(eerste, 1.75));
  zetAanreiken(eerste.nummer);
  speel(3, voor(eerste, 1.75));
  const [dichtbij, ...rest] = [...lui.aanwezig()].sort((a, b) => ver(a.houding, eerste) - ver(b.houding, eerste));
  expect(dichtbij!.houding.gebaar).toBe('weggooien');
  expect(ver(dichtbij!.houding.reik!, voor(eerste, 1.75))).toBeLessThan(1.8);
  zetAanreiken(null);
  speel(1, voor(eerste, 1.75));
  expect(dichtbij!.houding.gebaar).toBe('luisteren');
  expect(rest.length).toBeGreaterThan(0);
});
