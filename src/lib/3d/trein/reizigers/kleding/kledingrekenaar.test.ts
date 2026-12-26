import type * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { isGemaakt, onderdeel } from '../../../personage/onderdelen';
import { bereidKleding } from './kledingrekenaar';
import { pakIn, pakUit, type Vormpakket } from './vormpakket';

const NAMEN = ['haar:kort', 'jas:blazer', 'schoen:nette'];

/** Een werker die zelf rekent; het antwoord gaat net als in het echt als kopie over. */
function maakNepwerker(gedrag: (zelf: Worker, namen: string[]) => void) {
  const werker = { terminate: vi.fn(), postMessage: (namen: string[]) => queueMicrotask(() => gedrag(werker, namen)) } as unknown as Worker;
  return werker;
}
const stuur = (zelf: Worker, data: Vormpakket | null) => zelf.onmessage!({ data: structuredClone(data) } as MessageEvent);

/** Alles wat de grafische kaart krijgt, met soort en maat van elk getal. */
const inTekst = (vorm: THREE.BufferGeometry) => [
  ...Object.entries(vorm.attributes).map(([naam, deel]) => {
    const { array, itemSize, normalized } = deel as THREE.BufferAttribute;
    return [naam, array.constructor.name, itemSize, normalized, array.join()].join();
  }),
  vorm.index!.array.constructor.name, vorm.index!.array.join(), (vorm.userData.grof as Uint32Array).join(),
];

test.each(NAMEN)('%s komt precies zo uit de werker als hij hier gemaakt wordt', (naam) => {
  const vorm = onderdeel(naam);
  expect(Object.keys(vorm.attributes).sort()).toEqual(['bot', 'gewicht', 'normal', 'position', 'rek', 'soort', 'uv']);
  expect(inTekst(pakUit(structuredClone(pakIn(naam, vorm))))).toEqual(inTekst(vorm));
});

test('legt alles in de gedeelde voorraad en vraagt niets twee keer', async () => {
  const gevraagd: string[][] = [];
  const werker = maakNepwerker((zelf, namen) => {
    gevraagd.push(namen);
    for (const naam of namen) stuur(zelf, { ...pakIn(naam, onderdeel('hoed:muts')), naam });
    stuur(zelf, null);
  });
  expect(isGemaakt('hoed:pet')).toBe(false);
  expect(await bereidKleding(['haar:kort', 'hoed:pet'], () => werker)).toBe(true);
  expect(gevraagd).toEqual([['hoed:pet']]);
  expect(isGemaakt('hoed:pet')).toBe(true);
  expect(werker.terminate).toHaveBeenCalledOnce();
});

test('zonder werker, of als die stuk is, zegt hij dat je het zelf moet doen', async () => {
  const kapot = maakNepwerker((zelf) => zelf.onerror!(new Event('error') as ErrorEvent));
  for (const werker of [null, kapot]) expect(await bereidKleding(['baard:vol'], () => werker)).toBe(false);
  expect(kapot.terminate).toHaveBeenCalledOnce();
});
