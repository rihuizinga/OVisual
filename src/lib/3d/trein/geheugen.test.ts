import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { maakHuidtexturen } from './vorm/texturen';

// Een test heeft geen tekenblad.
vi.mock('./lak/stickers', () => ({ maakStickerblad: () => null }));

/** Doet na wat three.js doet als de grafische kaart een beeld of rij heeft. */
const isGeladen = (textuur: THREE.Texture) => textuur.onUpdate?.(textuur);

const [breed, hoog] = [4, 2];
const leeg = () => new Uint8Array(breed * hoog * 4);
const rand = { cellen: { breed, hoog, voor: leeg(), achter: leeg() }, verte: { breed, hoog, data: leeg() } };

test('na het laden houdt de buitenkant geen eigen kopie, maar wel zijn maten', () => {
  const { lak, masker, onderstel } = maakHuidtexturen([{
    breed: 4, hoog: 2, lak: { ...rand, tekens: [] }, onderstel: rand, masker: { breed: 8, hoog: 4, data: new Uint8Array(128) },
  }]);
  const beelden = [masker, ...[lak, onderstel].flatMap(({ verte, randen }) => [verte, randen.voor, randen.achter])] as THREE.DataTexture[];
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
