import type { Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { straatVloeren, voegRustigToe, type RustigeNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Plaats, Vloer } from '../../wereld/typen';

/** Vierkant waar je kunt lopen rond halte Bolwerk. Het sluit aan op de straten rond het station, zodat je ook terug kunt lopen. */
export const BOLWERKBUURT = { midden: [-205, -235] as Punt, straal: 100 };
/** Rekentijd per beeld; meer zou je merken. */
const WERK_MS = 4;

/** Stoepen en straten rond een halte verder weg, in het stelsel van het station. */
export function haltestraat(
  { wegdelen, terrein }: Grond, plattegrond: Plattegrond, { midden: [mx, mz], straal }: { midden: Punt; straal: number },
): Vloer[] {
  const vanStation = maakProjectie(plattegrond.station);
  const naar: typeof vanStation = (plek) => {
    const [x, z] = vanStation(plek);
    return [x - mx, z - mz];
  };
  const dichtbij = <T extends { randen: readonly (readonly (readonly [number, number])[])[] }>(delen: readonly T[]) =>
    delen.filter(({ randen }) => {
      const punten = (randen[0] ?? []).map(([lat, lng]) => naar([lat, lng]));
      return [0, 1].every((as) => punten.some((punt) => punt[as]! < straal) && punten.some((punt) => punt[as]! > -straal));
    });
  const terug = (ring: readonly Punt[]) => ring.map(([x, z]): Punt => [x + mx, z + mz]);
  return straatVloeren({ wegdelen: dichtbij(wegdelen), terrein: dichtbij(terrein), plattegrond, naar, straal }).map((vloer) => {
    const y = vloer.hoogte(0, 0);
    return { ...vloer, id: `${vloer.id}:halte`, vlak: terug(vloer.vlak), gaten: vloer.gaten?.map(terug), hoogte: () => y };
  });
}

/** Legt die straten neer als je ze nodig hebt, in kleine hapjes per beeld. */
export function maakHaltestraat(navigatie: RustigeNavigatie, plattegrond: Plattegrond) {
  let kaart: Grond | null = null;
  let bezig: ReturnType<typeof voegRustigToe> | null = null;
  let ligt = false;
  return {
    zetKaart: (nieuw: Grond) => void (kaart ??= nieuw),
    /** Ligt er stoep waar je straks uitstapt? */
    ligt: (plek: Plaats) => ligt && navigatie.vloerBij(plek) !== null,
    leg() {
      if (ligt || !kaart) return;
      bezig ??= voegRustigToe(navigatie, haltestraat(kaart, plattegrond, BOLWERKBUURT));
      ligt = bezig.werk(WERK_MS);
    },
    opruimen: () => bezig?.weg(),
  };
}

export type Haltestraat = ReturnType<typeof maakHaltestraat>;
