import type { Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import type { Fotobeeld } from '../fotobeeld';
import { legInleg } from './inleg';
import { maakRandvorm, zoekRanden, type Randvorm } from './randen';
import { snijBij } from './snijUit';
import { zoekTinten } from './tint';
import type { Gronddeel, Grondvorm, Inleg } from './typen';
import { driehoeken, maakVormen } from './vormen';

export interface Straatvraag {
  delen: readonly Gronddeel[];
  inleg?: readonly Inleg[];
  /** Bolle openingen waar een trap naar beneden gaat. */
  openingen: readonly Punt[][];
  /** Halve breedte van de luchtfoto in meters. */
  straal: number;
}

export interface Straatuitkomst {
  vloeren: [Vloersteen, Grondvorm][];
  stoeprand: Randvorm;
  kademuur: Randvorm;
  /** Putten, kolken en boomspiegels, elk als platte vorm net boven de straat. */
  inleg: [Inleg['soort'], Randvorm][];
}

/** Al het rekenwerk voor de straten, zonder iets te tekenen. */
export function rekenStraat({ delen, inleg = [], openingen, straal }: Straatvraag, foto: Fotobeeld | null): Straatuitkomst {
  const heel = delen.filter(({ ringen }) => ringen[0]);
  const vlakken = foto ? heel.map(({ ringen }) => snijBij(driehoeken(ringen), straal)) : [];
  const tinten = zoekTinten(foto, heel.map(({ soort }) => soort), vlakken);
  const randen = zoekRanden(heel, straal);
  return {
    vloeren: [...maakVormen(heel, { straal, openingen, tinten })],
    stoeprand: maakRandvorm(randen.filter(({ laag }) => laag === 'laag')),
    kademuur: maakRandvorm(randen.filter(({ laag }) => laag === 'water')),
    inleg: [...legInleg(inleg, heel)],
  };
}

export const buffersVan = ({ vloeren, stoeprand, kademuur, inleg }: Straatuitkomst): ArrayBuffer[] =>
  [...vloeren.map(([, vorm]) => vorm), stoeprand, kademuur, ...inleg.map(([, vorm]) => vorm)]
    .flatMap((vorm) => Object.values(vorm) as Float32Array[])
    .map((rij) => rij.buffer as ArrayBuffer);
