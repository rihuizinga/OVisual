import type { HalteRij } from '../../server/haltes/zoekHaltes.ts';

export interface HaltePaal {
  naam: string;
  lat: number;
  lng: number;
  /** Lijnen die hier stoppen, met hun vervoersoort. */
  lijnen: Map<string, string>;
}

/** Soorten uit de GTFS-standaard; treinen komen van NS. */
export const SOORT_VAN: Record<string, string> = { 0: 'tram', 1: 'metro', 3: 'bus' };
/** In deze volgorde, met hoe zwaar een lijn telt voor hoe bekend een halte is. */
const GEWICHT = { metro: 6, tram: 3, bus: 1 };

const gewicht = (lijnen: Map<string, string>) =>
  [...lijnen.values()].reduce((som, soort) => som + GEWICHT[soort as keyof typeof GEWICHT], 0);
/** "Kralingse Zoom (Perron D)" hoort gewoon bij Kralingse Zoom. */
const zonderPerron = (naam: string) => naam.replace(/ \(?perron \w+\)?$/i, '');

/** Eén regel CSV; tussen aanhalingstekens mag een komma staan. */
export function leesRegel(regel: string): string[] {
  if (!regel.includes('"')) return regel.split(',');
  return [...regel.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, metTekens, zonder]) =>
    metTekens === undefined ? zonder! : metTekens.replaceAll('""', '"'),
  );
}

/** Voegt de palen met dezelfde naam samen tot één halte, op de plek van de belangrijkste paal; bekendste halte eerst. */
export function groepeer(palen: HaltePaal[]): HalteRij[] {
  const perNaam = Map.groupBy(palen.filter(({ lijnen }) => lijnen.size > 0), ({ naam }) => zonderPerron(naam));
  return [...perNaam]
    .map(([naam, groep]) => {
      const { lat, lng } = groep.reduce((a, b) => (gewicht(b.lijnen) > gewicht(a.lijnen) ? b : a));
      const lijnen = new Map(groep.flatMap((paal) => [...paal.lijnen]));
      const soorten = Object.keys(GEWICHT).filter((soort) => [...lijnen.values()].includes(soort));
      const rij: HalteRij = [naam, Number(lat.toFixed(4)), Number(lng.toFixed(4)), soorten.map((soort) => soort[0]).join('')];
      return { rij, telt: gewicht(lijnen) };
    })
    .sort((a, b) => b.telt - a.telt || a.rij[0].localeCompare(b.rij[0], 'nl'))
    .map(({ rij }) => rij);
}
