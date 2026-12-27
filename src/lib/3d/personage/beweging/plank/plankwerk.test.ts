import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HALF_BREED, HALF_LANG, maakPlank, plankPast } from './plank';
import { maakPlankwerk, type Plankbeurt } from './plankwerk';

const SEC = 1 / 60;
const STIJGING = 0.19;
/** Een deur op een scheve plek, zoals op een echt perron. */
const deur = { x: 12, y: 1.5, z: -7, hoek: 0.7 };
const doe = (werk: ReturnType<typeof maakPlankwerk>, beurt: Plankbeurt, tot = () => werk.klaar) => {
  let [t, h] = [0, werk.volg(SEC, beurt)];
  for (; t < 30 && !tot(); t += SEC) h = werk.volg(SEC, beurt);
  return { t, h };
};
const doos = (werk: ReturnType<typeof maakPlankwerk>) => new THREE.Box3().setFromObject(werk.groep, true);

describe('maakPlankwerk', () => {
  it('legt de plank van de drempel tot op het perron, en ruimt hem weer op', () => {
    const werk = maakPlankwerk({ deur, stijging: STIJGING });
    expect(doe(werk, { doet: 'legt' }).t).toBeLessThan(8);
    expect(werk.ligt).toBe(true);
    const punt = (x: number, z: number) => werk.groep.localToWorld(new THREE.Vector3(x, 0, z));
    expect(punt(0, 0).y).toBeCloseTo(deur.y + STIJGING, 3);
    expect(punt(0, 2 * HALF_LANG).y).toBeCloseTo(deur.y, 3);
    // Van de trein af: tegen de kijkrichting van wie instapt in.
    expect((punt(0, 1).x - deur.x) * Math.sin(deur.hoek) - (punt(0, 1).z - deur.z) * Math.cos(deur.hoek)).toBeLessThan(-0.9);
    doe(werk, { doet: 'wacht' });
    doe(werk, { doet: 'haalt' });
    expect(werk.deel).toBe(0);
  });

  it('gaat nergens door het perron, en de hand blijft in de buurt van het lijf', () => {
    const werk = maakPlankwerk({ deur, stijging: STIJGING });
    for (const doet of ['legt', 'haalt'] as const) {
      do {
        const h = werk.volg(SEC, { doet });
        expect(doos(werk).min.y).toBeGreaterThan(deur.y - 0.03);
        if (h.tilt?.rechts) expect(Math.hypot(h.tilt.rechts.x - h.x, h.tilt.rechts.z - h.z)).toBeLessThan(0.95);
      } while (!werk.klaar);
    }
  });

  it('laat de plank liggen zolang er iemand op is', () => {
    const werk = maakPlankwerk({ deur, stijging: STIJGING });
    doe(werk, { doet: 'legt' });
    const op = { x: deur.x - Math.sin(deur.hoek), y: deur.y, z: deur.z + Math.cos(deur.hoek) };
    for (let t = 0; t < 5; t += SEC) werk.volg(SEC, { doet: 'haalt', klant: op });
    expect(werk.ligt).toBe(true);
    doe(werk, { doet: 'haalt', klant: null });
    expect(werk.deel).toBe(0);
  });

  it('staat bij het wachten naast de plank, en kijkt naar de reiziger', () => {
    const werk = maakPlankwerk({ deur, stijging: STIJGING });
    doe(werk, { doet: 'legt' });
    const klant = { x: deur.x - 3 * Math.sin(deur.hoek), y: deur.y, z: deur.z + 3 * Math.cos(deur.hoek) };
    let { h } = doe(werk, { doet: 'wacht', klant });
    for (let t = 0; t < 1; t += SEC) h = werk.volg(SEC, { doet: 'wacht', klant });
    const opzij = Math.cos(deur.hoek) * (h.x - deur.x) + Math.sin(deur.hoek) * (h.z - deur.z);
    expect(opzij).toBeGreaterThan(HALF_BREED + 0.35);
    expect(h.tilt).toBeUndefined();
    expect(Math.abs(h.blik!)).toBeGreaterThan(0.3);
  });
});

describe('maakPlank', () => {
  it('is dichtgevouwen een kwart zo groot', () => {
    const plank = maakPlank();
    const maat = () => new THREE.Box3().setFromObject(plank.groep, true).getSize(new THREE.Vector3());
    plank.vouw(1, 1);
    expect(maat().z).toBeCloseTo(2 * HALF_LANG, 1);
    plank.vouw(0, 0);
    expect(maat().z).toBeCloseTo(HALF_LANG, 1);
    expect(maat().y).toBeLessThan(0.11);
  });

  it('past bij de DDZ, maar niet bij een halve meter', () => {
    expect(plankPast(STIJGING)).toBe(true);
    expect(plankPast(0.5)).toBe(false);
  });
});
