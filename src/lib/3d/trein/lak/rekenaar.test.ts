import { expect, test, vi } from 'vitest';
import { proefdeel } from '../plan/proeftrein';
import { rekenHuid, type Huidbeelden, type Tekening } from './huidbeelden';
import { rekenHuiden } from './rekenaar';

/** Een echte indeling met een effen gele tekening. */
function tekening(): Tekening {
  const { vorm, plan } = proefdeel('sng_3');
  const [width, height] = [vorm.breedte, vorm.hoogte];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([255, 205, 30, 255], i);
  return { pixels: { width, height, data }, vorm, plan };
}

/** Een werker die antwoordt zoals `gedrag` zegt; de opdracht gaat net als in het echt als kopie over. */
function maakNepwerker(gedrag: (werker: Worker, opdracht: Tekening[]) => void) {
  const postMessage = (opdracht: Tekening[]) => gedrag(werker, structuredClone(opdracht));
  const werker = { terminate: vi.fn(), postMessage } as unknown as Worker;
  return werker;
}

/** Als tekst vergelijken gaat bij miljoenen punten veel sneller. */
const inTekst = (uit: Huidbeelden) =>
  JSON.stringify(uit, (_, waarde: unknown) => (ArrayBuffer.isView(waarde) ? (waarde as Uint8Array).join() : waarde));

test('de werker geeft hetzelfde als hier rekenen, en wordt daarna gestopt', async () => {
  const opdracht = tekening();
  const werker = maakNepwerker((zelf, data) => {
    const uit = structuredClone(data.map(rekenHuid));
    queueMicrotask(() => zelf.onmessage!({ data: uit } as MessageEvent<Huidbeelden[]>));
  });
  const [uit] = await rekenHuiden([opdracht], () => werker);
  expect(inTekst(uit!)).toBe(inTekst(rekenHuid(opdracht)));
  expect(uit).toMatchObject({ breed: opdracht.vorm.breedte, hoog: opdracht.vorm.hoogte });
  expect(werker.terminate).toHaveBeenCalledOnce();
});

test('zonder werker, of als die stuk is, komt de buitenkant er toch', async () => {
  const kapot = maakNepwerker((zelf) => queueMicrotask(() => zelf.onerror!(new Event('error') as ErrorEvent)));
  for (const werker of [null, kapot]) expect(await rekenHuiden([tekening()], () => werker)).toHaveLength(1);
  expect(kapot.terminate).toHaveBeenCalledOnce();
});
