import { rekenHuid, type Huidbeelden, type Tekening } from './huidbeelden';

/** De geheugenblokken van een uitkomst, om over te dragen in plaats van te kopiëren. */
const blokken = ({ lak, onderstel, masker }: Huidbeelden) =>
  [lak, onderstel].flatMap(({ cellen, verte }) => [cellen.voor, cellen.achter, verte.data]).concat(masker.data).map(({ buffer }) => buffer);

self.onmessage = ({ data }: MessageEvent<Tekening[]>) => {
  const uit = data.map(rekenHuid);
  self.postMessage(uit, { transfer: uit.flatMap(blokken) as ArrayBuffer[] });
};
