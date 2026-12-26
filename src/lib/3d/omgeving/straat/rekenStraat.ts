import type { Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Fotobeeld } from '../fotobeeld';
import { legInleg } from './inleg';
import { maakRandvorm, zoekRanden, type Rand, type Randvorm } from './randen';
import { snijBij, snijUit } from './snijUit';
import { zoekTinten } from './tint';
import type { Gronddeel, Grondvorm, Inleg } from './typen';
import { driehoeken, inCirkel, legrichting, maakVormen, type Legdeel } from './vormen';

export interface Straatvraag {
  delen: readonly Gronddeel[];
  inleg?: readonly Inleg[];
  /** Waar geen straat hoort: trapgaten en de eigen vloer van het station. Elke vorm mag. */
  openingen: readonly (readonly Punt[])[];
  /** Halve breedte van de luchtfoto in meters. */
  straal: number;
}

/** Tot zo ver liggen er echte straten rond de wandelaar; verder weg is er de luchtfoto. */
export const ZICHT_M = 150;
/** Stoepranden en putten zie je alleen van dichtbij. */
const FIJN_M = 60;

export interface Straatuitkomst {
  midden: Punt;
  vloeren: [Vloersteen, Grondvorm][];
  stoeprand: Randvorm;
  kademuur: Randvorm;
  /** Putten, kolken en boomspiegels, elk als platte vorm net boven de straat. */
  inleg: [Inleg['soort'], Randvorm][];
}

/** Rekent alles één keer voor. Daarna geeft de functie snel de straat rond een plek. */
export function bereidStraatVoor({ delen, inleg = [], openingen, straal }: Straatvraag, foto: Fotobeeld | null) {
  const heel = delen.filter(({ ringen }) => ringen[0]);
  const bol = openingen.flatMap((ring) => driehoeken([[...ring]]));
  const vol = heel.map(({ ringen }) => snijBij(driehoeken(ringen), straal));
  const tinten = zoekTinten(foto, heel.map(({ soort }) => soort), vol);
  const legdelen = heel.map((deel, i): Legdeel => (
    { deel, vlakken: snijUit(vol[i]!, bol), richting: legrichting(deel.ringen[0]!), tint: tinten[i]! }
  )).filter(({ vlakken }) => vlakken.length);
  const inOpening = (punt: Punt) => bol.some((vlak) => ligtIn(punt, vlak));
  const randen = zoekRanden(heel, straal).filter(({ a, b }) => !inOpening([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]));
  const putten = inleg.filter(({ plek }) => !inOpening(plek));

  return (midden: Punt): Straatuitkomst => {
    const bij = (soort: Rand['laag'], ver: number) =>
      maakRandvorm(randen.filter(({ a, b, laag }) => laag === soort && inCirkel([a, b], midden, ver)));
    const dichtbij = putten.filter(({ plek: [x, z] }) => Math.hypot(x - midden[0], z - midden[1]) < FIJN_M);
    return {
      midden,
      vloeren: [...maakVormen(legdelen, midden, ZICHT_M)],
      stoeprand: bij('laag', FIJN_M),
      kademuur: bij('water', ZICHT_M),
      inleg: [...legInleg(dichtbij, heel.filter(({ ringen }) => inCirkel(ringen[0]!, midden, FIJN_M)))],
    };
  };
}

export const buffersVan = ({ vloeren, stoeprand, kademuur, inleg }: Straatuitkomst): ArrayBuffer[] =>
  [...vloeren.map(([, vorm]) => vorm), stoeprand, kademuur, ...inleg.map(([, vorm]) => vorm)]
    .flatMap((vorm) => Object.values(vorm) as Float32Array[])
    .map((rij) => rij.buffer as ArrayBuffer);
