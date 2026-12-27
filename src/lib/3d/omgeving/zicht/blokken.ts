import type * as THREE from 'three';

/** Een vak in blokken van deze maat, elk met zijn hoogste punt. Eén toren maakt dan niet het hele vak zichtbaar. */
const BLOK_M = 24;
/** Het midden van een blok ligt hooguit zo ver van zijn hoeken. */
export const BLOKSTRAAL_M = (BLOK_M / 2) * Math.SQRT2;

/** Per blok drie getallen: x en z van het midden, en de hoogste hoogte. `hoeken` zijn drie per driehoek. */
export function maakBlokken(plek: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, hoeken: readonly number[]): Float32Array {
  const toppen = new Map<string, [number, number, number]>();
  for (let i = 0; i < hoeken.length; i += 3) {
    const drie = [hoeken[i]!, hoeken[i + 1]!, hoeken[i + 2]!];
    const [xs, zs] = [drie.map((hoek) => plek.getX(hoek) / BLOK_M), drie.map((hoek) => plek.getZ(hoek) / BLOK_M)];
    const top = Math.max(...drie.map((hoek) => plek.getY(hoek)));
    // Een lange muur loopt door blokken waar geen hoekpunt in ligt.
    for (let a = Math.floor(Math.min(...xs)); a <= Math.floor(Math.max(...xs)); a++) {
      for (let b = Math.floor(Math.min(...zs)); b <= Math.floor(Math.max(...zs)); b++) {
        const naam = `${a},${b}`;
        const blok = toppen.get(naam);
        if (!blok) toppen.set(naam, [(a + 0.5) * BLOK_M, (b + 0.5) * BLOK_M, top]);
        else blok[2] = Math.max(blok[2], top);
      }
    }
  }
  return Float32Array.from([...toppen.values()].flat());
}
