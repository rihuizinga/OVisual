import * as THREE from 'three';
import { expect, test } from 'vitest';
import { MERKEN, type Merk } from '../merken';
import { bouwScooter } from '../vorm/bouwScooter';
import { opschriftvorm, vormGeparkeerd } from '../vorm/geparkeerd';
import { RUIMTE, WIEL_M, type Fijnheid } from '../vorm/maten';

const merken = Object.keys(MERKEN) as Merk[];
const driehoeken = (vorm: THREE.BufferGeometry) => (vorm.index?.count ?? vorm.getAttribute('position').count) / 3;
const RIJDT = { x: 3, y: 0, z: 4, hoek: 1, snelheid: 5, helling: 0, stijging: 0, stuur: 0, trapper: 0, gereden: 2 };

test.each([[0, 900], [1, 3500], [2, 11_000]] as [Fijnheid, number][])('fijnheid %i blijft licht genoeg', (fijn, hoogstens) => {
  for (const merk of merken) expect(driehoeken(vormGeparkeerd(merk, fijn))).toBeLessThan(hoogstens);
});

test('de scooter staat op de grond en past in zijn plaats', () => {
  for (const fijn of [0, 1, 2] as const) {
    const vorm = vormGeparkeerd('felyx', fijn);
    vorm.computeBoundingBox();
    const { min, max } = vorm.boundingBox!;
    expect(Math.abs(min.y)).toBeLessThan(0.02);
    expect(-min.z).toBeLessThanOrEqual(RUIMTE.voor + 0.03);
    expect(max.z).toBeLessThanOrEqual(RUIMTE.achter + 0.03);
    expect(max.x).toBeLessThanOrEqual(RUIMTE.opzij + 0.04);
    expect(max.y).toBeLessThan(1.3);
  }
});

test('de naam steekt niet buiten de scooter uit', () => {
  const vorm = opschriftvorm();
  vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  expect(Math.max(-min.x, max.x)).toBeLessThan(RUIMTE.opzij);
  expect(max.z).toBeLessThan(RUIMTE.achter + 0.05);
});

test('wielen rollen mee met de weg, en handen en voeten houden dezelfde maat', () => {
  const scooter = bouwScooter('felyx');
  scooter.zetStand(RIJDT);
  const { handen, voeten, zadel, hoek } = scooter.grepen();
  const uit = (a: typeof zadel, b: typeof zadel) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  expect(hoek).toBe(1);
  expect(uit(...(handen as [typeof zadel, typeof zadel]))).toBeCloseTo(0.62, 1);
  expect(uit(...(voeten as [typeof zadel, typeof zadel]))).toBeCloseTo(0.21, 1);
  expect(zadel.y).toBeGreaterThan(voeten[0].y + 0.35);
  let gedraaid = 0;
  scooter.groep.traverse((deel) => void (Math.abs(deel.rotation.x + 2 / WIEL_M) < 1e-6 && gedraaid++));
  expect(gedraaid).toBe(2);
  scooter.opruimen();
});

test('sta je stil, dan staat je linkervoet op de grond', () => {
  const scooter = bouwScooter('check');
  scooter.zetStand({ ...RIJDT, snelheid: 0 });
  const [links, rechts] = scooter.grepen().voeten;
  expect(links.y).toBeCloseTo(0, 2);
  expect(rechts.y).toBeGreaterThan(0.3);
  scooter.opruimen();
});
