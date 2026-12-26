import type { Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import type { Fotobeeld } from '../fotobeeld';
import { maakRandvorm, zoekRanden, type Randvorm } from './randen';
import { snijBij } from './snijUit';
import { zoekTinten } from './tint';
import type { Gronddeel, Grondvorm } from './typen';
import { driehoeken, maakVormen } from './vormen';

export interface Straatvraag {
  delen: readonly Gronddeel[];
  /** Bolle openingen waar een trap naar beneden gaat. */
  openingen: readonly Punt[][];
  /** Halve breedte van de luchtfoto in meters. */
  straal: number;
}

export interface Straatuitkomst {
  vloeren: [Vloersteen, Grondvorm][];
  stoeprand: Randvorm;
  kademuur: Randvorm;
}

/** Al het rekenwerk voor de straten, zonder iets te tekenen. */
export function rekenStraat({ delen, openingen, straal }: Straatvraag, foto: Fotobeeld | null): Straatuitkomst {
  const heel = delen.filter(({ ringen }) => ringen[0]);
  const vlakken = foto ? heel.map(({ ringen }) => snijBij(driehoeken(ringen), straal)) : [];
  const tinten = zoekTinten(foto, heel.map(({ soort }) => soort), vlakken);
  const randen = zoekRanden(heel, straal);
  return {
    vloeren: [...maakVormen(heel, { straal, openingen, tinten })],
    stoeprand: maakRandvorm(randen.filter(({ laag }) => laag === 'laag')),
    kademuur: maakRandvorm(randen.filter(({ laag }) => laag === 'water')),
  };
}

export const buffersVan = ({ vloeren, stoeprand, kademuur }: Straatuitkomst): ArrayBuffer[] =>
  [...vloeren.map(([, vorm]) => vorm), stoeprand, kademuur]
    .flatMap((vorm) => Object.values(vorm) as Float32Array[])
    .map((rij) => rij.buffer as ArrayBuffer);
