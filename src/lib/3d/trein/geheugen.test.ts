import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { Bouwer } from './vorm/bouwer';
import { maakHuidtexturen } from './vorm/texturen';

// Een test heeft geen tekenblad.
vi.mock('./lak/stickers', () => ({ maakStickerblad: () => null }));

/** Doet na wat three.js doet als de grafische kaart een beeld of rij heeft. */
const isGeladen = (textuur: THREE.Texture) => textuur.onUpdate?.(textuur);

const [breed, hoog] = [4, 2];
const leeg = () => new Uint8Array(breed * hoog * 4);
const kleuren = [[255, 205, 30], [0, 70, 150]] as const;
const rand = { cellen: { breed, hoog, vakjes: leeg(), kleuren }, verte: { breed, hoog, data: leeg() } };

test('na het laden houdt de buitenkant geen eigen kopie, maar wel zijn maten', () => {
  const { lak, masker, onderstel } = maakHuidtexturen([{
    breed: 4, hoog: 2, lak: { ...rand, tekens: [] }, onderstel: rand, masker: { breed: 8, hoog: 4, data: new Uint8Array(128) },
  }]);
  const buiten = [lak, onderstel].flatMap(({ verte, randen }) => [verte, randen.vakjes, randen.kleuren]);
  const beelden = [masker, ...buiten] as THREE.DataTexture[];
  for (const beeld of beelden) {
    const { width, height, data } = beeld.image;
    const versie = beeld.version;
    expect(data!.length).toBe(width * height * 4);
    isGeladen(beeld);
    expect(beeld.image).toEqual({ data: null, width, height });
    // Anders laadt three.js hem opnieuw, en dan is hij leeg.
    expect(beeld.version).toBe(versie);
  }
});

test('een bouwer is leeg zodra zijn vorm er is, en de vorm blijft heel', () => {
  const bouwer = new Bouwer();
  bouwer.doos([0, 0, 0], [1, 1, 1], [1, 0, 0]);
  const aantal = bouwer.aantal;
  const vorm = bouwer.maak();
  expect(aantal).toBeGreaterThan(0);
  expect(vorm.getAttribute('position').count).toBe(aantal);
  expect(vorm.getIndex()!.count).toBe(6 * 6);
  expect(bouwer.aantal).toBe(0);
});
