import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Houding } from '../wereld/typen';
import { LIJN_M, maakHondengang, NAAST_M, volgHond } from './hond/hondengang';
import { HONDEN, HONDMAAT } from './hond/rassen';
import { vormHond } from './hond/vorm';
import { willekeurigUiterlijk } from '../personage/willekeurig';
import { KANSEN, kiesMetgezel } from './kiezen';
import { maakMetgezellen } from './maakMetgezellen';
import { STANG, WIELGOED, WIELMAAT } from './wielen/maten';
import { vormWielgoed } from './wielen/vormen';

const SEC = 1 / 30;
const baas = (over: Partial<Houding> = {}): Houding => ({ x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan', ...over });

/** Loopt een poosje een grote bocht, en staat dan stil. */
function* wandeling(loopt: number, staat: number): Generator<Houding> {
  const h = baas();
  for (let t = 0; t < loopt + staat; t += SEC) {
    const snelheid = t < loopt ? 1.25 : 0;
    const hoek = snelheid ? h.hoek + 0.25 * SEC : h.hoek;
    Object.assign(h, { snelheid, hoek, x: h.x + Math.sin(hoek) * snelheid * SEC, z: h.z - Math.cos(hoek) * snelheid * SEC });
    yield h;
  }
}

test.each(HONDEN)('een %s blijft aan de lijn, springt nooit en gaat zitten als het baasje stilstaat', (ras) => {
  const [h, toeval] = [maakHondengang(), maakToeval(5)];
  let [snuffelde, was] = [0, null as { x: number; z: number } | null];
  for (const wie of wandeling(60, 30)) {
    volgHond(h, wie, SEC, HONDMAAT[ras], toeval);
    const ver = Math.hypot(h.x - wie.x, h.z - wie.z);
    expect(ver).toBeLessThan(LIJN_M + 0.05);
    expect(ver).toBeGreaterThan(NAAST_M - 0.05);
    if (was) expect(Math.hypot(h.x - was.x, h.z - was.z)).toBeLessThan(5 * SEC);
    was = { x: h.x, z: h.z };
    snuffelde = Math.max(snuffelde, h.snuffel);
  }
  expect(snuffelde).toBeGreaterThan(0.6);
  for (let i = 0; i < 40 / SEC && h.zit < 1; i++) volgHond(h, baas({ x: h.x + 0.6, z: h.z }), SEC, HONDMAAT[ras], () => 0.99);
  expect(h.zit).toBe(1);
});

test('een hond kiest een andere plek als er naast zijn baasje geen plaats is', () => {
  const h = maakHondengang();
  for (const { z, snelheid } of wandeling(4, 0)) {
    volgHond(h, baas({ z, snelheid }), SEC, HONDMAAT.terrier, () => 0.99, ({ x }) => x < 0.3);
  }
  expect(h.x).toBeLessThan(0.3);
});

test('de vormen staan op de grond, passen bij de handen en blijven licht', () => {
  for (const soort of WIELGOED) {
    const vorm = vormWielgoed(soort);
    vorm.computeBoundingBox();
    const { min, max } = vorm.boundingBox!;
    expect(min.y).toBeGreaterThan(0);
    expect(-min.z).toBeLessThan(WIELMAAT[soort].lang + 0.1);
    expect(max.y).toBeGreaterThan(STANG.y);
    expect(vorm.getAttribute('position').count / 3).toBeLessThan(3500);
    expect(vormWielgoed(soort, true).getAttribute('position').count / 3).toBeLessThan(900);
  }
  for (const ras of HONDEN) {
    const vorm = vormHond(HONDMAAT[ras]);
    expect(vorm.index!.count / 3).toBeLessThan(2600);
    expect(vormHond(HONDMAAT[ras], true).index!.count / 3).toBeLessThan(700);
    expect([...vorm.getAttribute('position').array].every(Number.isFinite)).toBe(true);
  }
});

test('wat niemand heeft of wat je niet ziet, tekenen we niet', () => {
  const metgezellen = maakMetgezellen(3);
  metgezellen.geef(0, { soort: 'hond', ras: 'teckel', kleur: 1 });
  metgezellen.geef(1, { soort: 'rollator', kleur: 2 });
  metgezellen.geef(2, { soort: 'winkeltas', kleur: 3 });
  new THREE.Group().add(metgezellen.greep(0)!, metgezellen.greep(2)!);
  const getekend = () => metgezellen.groep.children.filter(({ visible }) => visible).length;
  for (const teken of [true, false]) {
    for (const i of [0, 1, 2]) metgezellen.zet(i, baas({ x: i * 3 }), SEC, teken);
    metgezellen.klaar(SEC, { x: 0, y: 2, z: 0 });
    // Een hond, zijn lijn, een rollator, de wielen en een tas.
    expect(getekend()).toBe(teken ? 5 : 0);
  }
  expect(metgezellen.ruimte(1)!.plek.z).toBeCloseTo(-WIELMAAT.rollator.midden);
  expect(metgezellen.ruimte(2)).toBeNull();
  expect(metgezellen.blaf(0)).not.toBeNull();
  expect(metgezellen.blaf(1)).toBeNull();
  metgezellen.opruimen();
});

test('honden, wagens en tassen zijn eerlijk verdeeld, en nooit bij wie zijn handen vol heeft', () => {
  const toeval = maakToeval(11);
  const tel = new Map<string, number>();
  const [aantal, leeftijden] = [4000, new Set<string>()];
  let metTas = 0;
  for (let i = 0; i < aantal; i++) {
    const mens = willekeurigUiterlijk(toeval, { feest: null });
    const wat = kiesMetgezel(mens, 'stad', toeval);
    const { koffer, stok, tas } = mens.accessoires;
    if (tas.soort !== 'geen' || koffer || wat?.soort === 'boodschappentas' || wat?.soort === 'winkeltas') metTas++;
    if (!wat) continue;
    expect(koffer || stok || mens.lijf.leeftijd === 'kind').toBeFalsy();
    tel.set(wat.soort, (tel.get(wat.soort) ?? 0) + 1);
    if (wat.soort === 'rollator') leeftijden.add(mens.lijf.leeftijd);
  }
  for (const [soort, kans] of Object.entries(KANSEN.stad)) expect(tel.get(soort)! / aantal).toBeGreaterThan(kans * 0.4);
  expect(metTas / aantal).toBeGreaterThan(0.3);
  expect(leeftijden.size).toBeGreaterThan(1);
});
