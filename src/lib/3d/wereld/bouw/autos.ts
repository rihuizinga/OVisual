import { maakAutos, type Autos, type ZelfRijden } from '@/lib/3d/auto';
import { busbanenBij, voertuigroutesBij } from '@/lib/3d/bus/busbanen';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Klank } from '../spel/klank';
import type { Houding } from '../typen';
import type { Doek } from './doek';
import type { Opruimlijst } from './opruimlijst';

/** Auto's rond dit station, nergens waar het station, een bus of een tram moet zijn. */
export const zetAutos = (station: Stationsplaats) => maakAutos({
  station, dicht: [...station.wereld.vervangt, ...station.wereld.gaten], busbanen: busbanenBij(station.code, station.midden),
  routes: voertuigroutesBij(station.code, station.midden),
});

interface Opzet {
  station: Stationsplaats;
  klank: Klank;
  bewaar: Opruimlijst['bewaar'];
  mensen: () => readonly { houding: Houding }[];
  bijBericht: (tekst: string) => void;
}

/** Zelf autorijden, met het geluid dat erbij hoort. */
export function zetZelfRijden(
  { speler, kijker }: Doek, autos: Autos, { station: { navigatie }, klank, bewaar, mensen, bijBericht }: Opzet,
): ZelfRijden {
  const zelf = autos.laatRijden({
    speler, kijker, navigatie, bijBericht, mensen: () => mensen().map(({ houding }) => houding), speel: klank.auto,
  });
  bewaar({ opruimen: klank.volgAuto('mijn', () => {
    const [mijn, rit] = [zelf.mijn(), zelf.rit()];
    return mijn && rit && { plek: rit, snelheid: rit.snelheid, elektrisch: mijn.soort === 'elektrisch' };
  }) });
  return zelf;
}
