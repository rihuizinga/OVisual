import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { omtrekVan } from '../plan/maakPlan';
import { proefdeel } from '../plan/proeftrein';
import { Bouwer } from '../vorm/bouwer';
import { bouwCabine, maakCabine } from './cabine';
import { maakStanden } from './standen';
import { bouwWater } from './water';

const BEELDEN = ['sng_3', 'virm_4', 'icm_3', 'ddz_4'];

function cabinesVan(beeld: string) {
  const { plan, romp } = proefdeel(beeld);
  return plan.toiletten.map((wc) => maakCabine(wc, omtrekVan(romp)));
}

describe('spullen in het toilet', () => {
  test.each(BEELDEN)('%s: alles heeft een echte maat en een materiaal', (beeld) => {
    const uit = new Bouwer();
    bouwCabine(uit, cabinesVan(beeld)[0]!);
    const vorm = uit.maak();
    expect([...vorm.getAttribute('position').array].every(Number.isFinite)).toBe(true);
    const aard = vorm.getAttribute('aard');
    expect(aard.count).toBe(vorm.getAttribute('position').count);
    // Overal beschut tegen de zon, met zowel metaal als kunststof.
    const metaal = Array.from({ length: aard.count }, (_, i) => aard.getY(i));
    expect(Array.from({ length: aard.count }, (_, i) => aard.getX(i)).every((x) => x === 1)).toBe(true);
    expect(Math.max(...metaal)).toBeGreaterThan(0.5);
    expect(Math.min(...metaal)).toBe(0);
  });
});

describe('water', () => {
  function maak(beeld: string) {
    const cabines = cabinesVan(beeld);
    const standen = maakStanden();
    const water = bouwWater(cabines, (nummer) => `wc-${nummer}`, standen, {} as Parameters<typeof bouwWater>[3]);
    const verder = (sec: number, dichtbij = true) => {
      standen.stap(sec);
      water.werkBij(standen.neemWijzigingen(), dichtbij);
    };
    return { kraan: cabines[0]!.kraan, standen, water, verder };
  }

  test('is alleen te zien zolang er dichtbij iets loopt', () => {
    const { standen, water, verder } = maak('sng_3');
    verder(0.1);
    expect(water.beeld.visible).toBe(false);
    standen.puls('wc-0-kraan', 2);
    verder(1);
    expect(water.beeld.visible).toBe(true);
    verder(0.1, false);
    expect(water.beeld.visible).toBe(false);
    verder(2);
    expect(water.beeld.visible).toBe(false);
  });

  test('blijft bij de kraan en beweegt', () => {
    const { kraan, standen, water, verder } = maak('sng_3');
    standen.puls('wc-0-kraan', 2);
    verder(0.8);
    const plek = water.beeld.geometry.getAttribute('position');
    const eerst = [...plek.array];
    const punt = new THREE.Vector3();
    const doel = new THREE.Vector3(...kraan);
    const afstanden = Array.from({ length: plek.count }, (_, i) => punt.fromBufferAttribute(plek, i).distanceTo(doel));
    const dichtbij = afstanden.filter((ver) => ver < 0.3);
    expect(dichtbij.length).toBeGreaterThan(50);
    verder(0.1);
    expect([...plek.array]).not.toEqual(eerst);
  });
});
