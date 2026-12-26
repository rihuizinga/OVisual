import type { Grond, Grondlaag } from './grond.ts';
import type { Kaartpunt, Wegvlak } from './wegdelen.ts';

/** Zeven decimalen, zo'n centimeter: net zo precies als de server. */
const FIJN = 1e7;

/** Wat een stuk grond is; de meeste stukken delen hun omschrijving met honderden andere. */
type Omschrijving = [
  laag: Grondlaag | null, soort: Wegvlak['soort'] | null, verharding: Wegvlak['verharding'],
  hoogte: number, functie: string | null, oppervlak: string | null,
];

/**
 * De grond rond een station, zo klein mogelijk opgeschreven. Elk punt staat er één keer in, want buren delen hun rand.
 * Getallen zijn steeds het verschil met het vorige getal.
 */
export interface IngepakteGrond {
  begin: [lat: number, lng: number];
  lat: number[];
  lng: number[];
  soorten: Omschrijving[];
  /** Per stuk de plaats in `soorten`; een stuk zonder laag is een wegdeel. */
  soort: number[];
  randen: number[][][];
}

const verschillen = (rij: readonly number[]) => rij.map((getal, i) => getal - (i ? rij[i - 1]! : 0));

function optellen(rij: readonly number[]): number[] {
  let som = 0;
  return rij.map((getal) => (som += getal));
}

/** Geeft elke nieuwe waarde een volgnummer. */
function maakLijst<T>() {
  const [waarden, nummers] = [[] as T[], new Map<string, number>()];
  const nummer = (sleutel: string, waarde: T) => {
    const bekend = nummers.get(sleutel);
    if (bekend !== undefined) return bekend;
    nummers.set(sleutel, waarden.length);
    return waarden.push(waarde) - 1;
  };
  return { waarden, nummer };
}

export function pakIn({ wegdelen, terrein }: Grond): IngepakteGrond {
  const punten = maakLijst<Kaartpunt>();
  const soorten = maakLijst<Omschrijving>();
  const uit = { soort: [] as number[], randen: [] as number[][][] };
  const voegToe = (wat: Omschrijving, randen: Kaartpunt[][]) => {
    uit.soort.push(soorten.nummer(JSON.stringify(wat), wat));
    // Het laatste punt van een rand is altijd weer het eerste.
    uit.randen.push(randen.map((rand) => verschillen(rand.slice(0, -1).map(([lat, lng]) => {
      const heel: Kaartpunt = [Math.round(lat * FIJN), Math.round(lng * FIJN)];
      return punten.nummer(heel.join(), heel);
    }))));
  };
  for (const { soort, verharding, hoogte, functie, oppervlak, randen } of wegdelen) {
    voegToe([null, soort, verharding, hoogte, functie, oppervlak], randen);
  }
  for (const { laag, hoogte, functie, oppervlak, randen } of terrein) voegToe([laag, null, null, hoogte, functie, oppervlak], randen);
  const begin = punten.waarden[0] ?? [0, 0];
  return {
    begin,
    lat: verschillen(punten.waarden.map(([lat]) => lat - begin[0])),
    lng: verschillen(punten.waarden.map(([, lng]) => lng - begin[1])),
    soorten: soorten.waarden,
    ...uit,
  };
}

export function pakUit({ begin, lat, lng, soorten, soort, randen }: IngepakteGrond): Grond {
  const [noord, oost] = [optellen(lat), optellen(lng)];
  const punt = (i: number): Kaartpunt => [(noord[i]! + begin[0]) / FIJN, (oost[i]! + begin[1]) / FIJN];
  const grond: Grond = { wegdelen: [], terrein: [] };
  randen.forEach((stuk, i) => {
    const [laag, wegsoort, verharding, hoogte, functie, oppervlak] = soorten[soort[i]!]!;
    const heel = stuk.map((rand) => {
      const nummers = optellen(rand);
      return [...nummers, nummers[0]!].map(punt);
    });
    if (laag) grond.terrein.push({ laag, functie, oppervlak, hoogte, randen: heel });
    else if (wegsoort) grond.wegdelen.push({ soort: wegsoort, verharding, hoogte, randen: heel, functie, oppervlak });
  });
  return grond;
}
