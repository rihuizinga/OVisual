import { buurtindex } from './buurtindex';
import type { Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Fotobeeld } from '../fotobeeld';
import { maakGolf } from './hoogte/golf';
import type { Hoogteligging } from './hoogte/straathoogte';
import { legInleg } from './inleg';
import { isMuur, randenLangsBrug, zoekBrughoofden } from './kaart/brughoofd';
import { knikRanden, maakRandvorm, zoekRanden, type Randvorm } from './randen';
import { maakSnijder, snijBij, snijBinnen, snijUit, vierkant, type Driehoek } from './snijUit';
import { zoekTinten } from './tint';
import { DOORLOOP_M, type Gronddeel, type Grondvorm, type Inleg } from './typen';
import { driehoeken, legrichting, maakVormen, type Legdeel } from './vormen';

export interface Straatvraag {
  delen: readonly Gronddeel[];
  /** Waar geen straat hoort: trapgaten en de eigen vloer van het station. Elke vorm mag. */
  openingen: readonly (readonly Punt[])[];
  /** Halve breedte van de luchtfoto in meters. */
  straal: number;
  /** Zonder dit is de straat overal even hoog. */
  ligging?: Hoogteligging;
}

/** Tot zo ver liggen er echte straten rond de wandelaar; verder weg is er de luchtfoto. */
export const ZICHT_M = 150;
const DIEP_M = -2;
/** Stoepranden en putten zie je alleen van dichtbij. */
const FIJN_M = 60;

export interface Straatuitkomst {
  midden: Punt;
  vloeren: [Vloersteen, Grondvorm][];
  stoeprand: Randvorm;
  kademuur: Randvorm;
  /** Hoge kades van donkerrode baksteen, langs het diepe water bij station Delft. */
  hogeKade: Randvorm;
  /** Putten, kolken en boomspiegels, elk als platte vorm net boven de straat. */
  inleg: [Inleg['soort'], Randvorm][];
}

/** Een stuk met zones wordt een paar losse vloeren naast elkaar. */
function splits(deel: Gronddeel, vlakken: Driehoek[]): { deel: Gronddeel; vlakken: Driehoek[] }[] {
  const { zones = [], ...gewoon } = deel;
  return [
    { deel: gewoon, vlakken: snijUit(vlakken, zones.map(({ vlak }) => [...vlak])) },
    ...zones.map(({ vlak, ...vloer }) => ({ deel: { ...gewoon, ...vloer }, vlakken: snijBinnen(vlakken, vlak) })),
  ];
}

/** Rekent alles één keer voor. Daarna geeft `rond` snel de straat rond een plek, met wat daar in de bestrating ligt. */
export function bereidStraatVoor({ delen, openingen, straal, ligging }: Straatvraag, foto: Fotobeeld | null) {
  const golf = maakGolf(ligging);
  const heel = delen.filter(({ ringen }) => ringen[0]);
  const bol = openingen.flatMap((ring) => driehoeken([[...ring]]));
  const hoofden = zoekBrughoofden(heel);
  const overMuur = hoofden.flatMap(({ ringen }) => driehoeken(ringen));
  const zonderGaten = maakSnijder(bol);
  const zonderBrug = maakSnijder(overMuur);
  const stukken = [...heel.filter(({ elders }) => elders !== Infinity), ...hoofden].flatMap((deel) => {
    const alles = snijBij(driehoeken(deel.ringen), straal + DOORLOOP_M);
    const vlakken = deel.elders ? snijUit(alles, [vierkant(deel.elders)]) : alles;
    return splits(deel, isMuur(deel) ? zonderBrug(vlakken) : vlakken);
  });
  const alle = stukken.map(({ deel, vlakken }): Legdeel => (
    { deel, vlakken: golf.vouw(zonderGaten(vlakken)), richting: deel.richting ?? legrichting(deel.ringen[0]!), tint: null }
  ));
  const verf = (nieuw: Fotobeeld | null) =>
    zoekTinten(nieuw, stukken.map(({ deel }) => deel), stukken.map(({ vlakken }) => vlakken)).forEach((tint, i) => (alle[i]!.tint = tint));
  verf(foto);
  const legdelen = alle.filter(({ vlakken }) => vlakken.length);
  const inOpening = (punt: Punt) => bol.some((vlak) => ligtIn(punt, vlak));
  const randen = knikRanden(
    randenLangsBrug(zoekRanden(heel, straal + DOORLOOP_M), hoofden, heel)
      .filter(({ a, b }) => !inOpening([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])), golf,
  );

  const vloerenBij = buurtindex(legdelen, stuk => stuk.deel.ringen[0]!);
  const grondBij = buurtindex(heel, deel => deel.ringen[0]!);
  const stoepBij = buurtindex(randen.filter(r => r.laag === 'laag'), r => [r.a, r.b]);
  const kadeBij = buurtindex(randen.filter(r => r.laag === 'water'), r => [r.a, r.b]);

  const rond = (midden: Punt, inleg: readonly Inleg[] = []): Straatuitkomst => {
    const kades = kadeBij(midden, ZICHT_M);
    const dichtbij = inleg.filter(({ plek }) => Math.hypot(plek[0] - midden[0], plek[1] - midden[1]) < FIJN_M && !inOpening(plek));
    return {
      midden,
      vloeren: [...maakVormen(vloerenBij(midden, ZICHT_M), midden, ZICHT_M, golf)],
      stoeprand: maakRandvorm(stoepBij(midden, FIJN_M), golf),
      kademuur: maakRandvorm(kades.filter(r => r.onder >= DIEP_M), golf),
      hogeKade: maakRandvorm(kades.filter(r => r.onder < DIEP_M), golf),
      inleg: dichtbij.length ? [...legInleg(dichtbij, grondBij(midden, FIJN_M), golf)] : [],
    };
  };
  return {
    rond,
    /** Neemt de kleuren van de luchtfoto over als die later komt; ze zijn te zien vanaf de volgende keer `rond`. */
    verf,
  };
}

export const buffersVan = ({ vloeren, stoeprand, kademuur, hogeKade, inleg }: Straatuitkomst): ArrayBuffer[] =>
  [...vloeren.map(([, vorm]) => vorm), stoeprand, kademuur, hogeKade, ...inleg.map(([, vorm]) => vorm)]
    .flatMap((vorm) => Object.values(vorm) as Float32Array[])
    .map((rij) => rij.buffer as ArrayBuffer);
