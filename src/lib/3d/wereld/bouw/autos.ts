import { maakAutos, type Autos, type ZelfRijden } from '@/lib/3d/auto';
import { busbanenBij, voertuigroutesBij } from '@/lib/3d/bus/busbanen';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Klank } from '../spel/klank';
import type { Bussen } from '@/lib/3d/bus/bussen';
import { hoekIn, naarWereld } from '@/lib/3d/bus/binnen/ligging';
import type { Houding } from '../typen';
import type { Doek } from './doek';
import type { Opruimlijst } from './opruimlijst';

/** Auto's rond dit station, nergens waar het station, een bus of een tram moet zijn. */
export const zetAutos = (station: Stationsplaats) => maakAutos({
  station, dicht: [...station.wereld.vervangt, ...station.wereld.gaten], busbanen: busbanenBij(station.code, station.midden),
  routes: voertuigroutesBij(station.code, station.midden),
});

/** Bussen en trams, zoals het verkeer ze ziet: een tram buigt, dus die telt per bak. */
function voertuigenVan(bussen: Pick<Bussen, 'bussen'> | null) {
  return (bussen?.bussen() ?? []).flatMap((bus) => {
    const [stand, { half, lang }] = [bus.stand(), bus.soort];
    const begin = stand.bakken?.map(({ van }) => van) ?? [0];
    return begin.map((van, i) => {
      const [tot, hoek] = [begin[i + 1] ?? lang, hoekIn(stand, van + 0.1)];
      const { x, z } = naarWereld(stand, { x: 0, y: 0, z: (van + tot) / 2 });
      return {
        x, z, hoek, langs: [Math.sin(hoek), -Math.cos(hoek)] as const, halfLang: (tot - van) / 2, halfBreed: half,
        snelheid: bus.rit.snel, gaatVoor: true,
      };
    });
  });
}

/** Zoveel auto's in de buurt hoor je tegelijk. */
const HOORBAAR = 2;

interface Verkeersopzet extends Omit<Opzet, 'bijBericht' | 'station'> { bussen: Pick<Bussen, 'bussen' | 'binnen'> | null }

/** Rijdend verkeer, dat stopt voor iedereen op straat. */
function zetVerkeer(autos: Autos, { klank, bewaar, mensen, bussen }: Verkeersopzet) {
  autos.laatVerkeerRijden({
    voertuigen: () => voertuigenVan(bussen), toeter: (plek) => klank.auto('claxon', plek),
    mensen: () => mensen().map(({ houding }) => houding), opStraat: () => !bussen?.binnen(),
  });
  for (let i = 0; i < HOORBAAR; i++) {
    bewaar({ opruimen: klank.volgAuto(`verkeer-${i}`, () => {
      const wagen = autos.dichtstbij()[i];
      return wagen ? { plek: wagen.auto, snelheid: wagen.snelheid(), elektrisch: wagen.soort === 'elektrisch' } : null;
    }) });
  }
}

interface Opzet {
  station: Stationsplaats;
  klank: Klank;
  bewaar: Opruimlijst['bewaar'];
  mensen: () => readonly { houding: Houding }[];
  bijBericht: (tekst: string) => void;
}

/** Zelf autorijden, met het geluid dat erbij hoort. */
function zetZelfRijden(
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

/** Alles wat rijdt: jij in een auto, en het verkeer om je heen. */
export function zetRijden(doek: Doek, autos: Autos, opzet: Opzet & Pick<Verkeersopzet, 'bussen'>): ZelfRijden {
  zetVerkeer(autos, opzet);
  return zetZelfRijden(doek, autos, opzet);
}
