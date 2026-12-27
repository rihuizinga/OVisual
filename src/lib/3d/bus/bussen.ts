import * as THREE from 'three';
import type { Haltevertrek } from '@/services/ov/types';
import type { Poorten } from '../navigatie';
import type { Stationsplaats } from '../wereld/plaats/stationsplaats';
import type { Plaats, Stand } from '../wereld/typen';
import { BUSSTATIONS } from './halte/delft';
import { bouwBusstation } from './halte/bouwBusstation';
import type { Bushalte } from './halte/indeling';
import { metOversteekwacht } from './halte/oversteekwacht';
import { tramhaltes } from './tram/halte';
import { maakRails } from './tram/rails';
import { SPOORSTUKKEN, SPOREN } from './tram/weg';
import { maakVloot, type Vlootopzet } from './vloot/vloot';

const opsomming = (lijnen: readonly string[]) => new Intl.ListFormat('nl').format(lijnen);

/** De perrons waar je een bus of tram kunt nemen, voor de lijst met plekken waar je heen kunt lopen. */
function maakBestemmingen(haltes: readonly Bushalte[]) {
  const van = (wat: Bushalte['soort'], naam: string) => haltes.filter(({ soort, lijnen }) => soort === wat && lijnen.length > 0)
    .map(({ letter, lijnen, wacht }) => {
      const plekken: Stand[] = [wacht];
      return { id: `busperron-${letter}`, naam: `${naam} ${opsomming(lijnen)} (perron ${letter})`, plekken };
    });
  return [{ kop: 'Bussen', bestemmingen: van('bus', 'Bus') }, { kop: 'Trams', bestemmingen: van('tram', 'Tram') }];
}

export interface Busopties extends Pick<Vlootopzet, 'mensen' | 'fietsers' | 'speel' | 'bijBericht' | 'bijBus'> {
  code: string;
}

/** Alles van de bus en de tram bij dit station; null als we er geen busstation van kennen. */
export function maakBussen(
  { midden, navigatie, straat }: Pick<Stationsplaats, 'midden' | 'navigatie' | 'straat'>, { code, ...opties }: Busopties,
) {
  const kaart = BUSSTATIONS[code];
  if (!kaart) return null;
  const station = bouwBusstation(kaart, midden, (oversteek) => vloot.vrij(oversteek), tramhaltes(kaart, midden));
  const opPlein = station.vloeren.filter(({ wachtbaar }) => wachtbaar);
  const oversteken = [...opPlein, ...SPOORSTUKKEN];
  const haalWeg = navigatie.voegToe({ vloeren: station.vloeren, hindernissen: station.hindernissen });
  const kent = (plek: Plaats) => straat.weg(plek) === 'klaar';
  const vloot = maakVloot({ ...opties, kaart, stelsel: station.stelsel, oversteken: opPlein, navigatie, kent });
  const rails = maakRails(SPOREN);
  const bestemmingen = maakBestemmingen(station.haltes);
  return {
    ...vloot,
    groep: new THREE.Group().add(station.groep, rails.beeld, vloot.groep),
    haltes: station.haltes,
    /** Laat wie een route loopt, wachten voor een bus. */
    poorten: (poorten: Poorten) => metOversteekwacht(poorten, oversteken, { vrij: vloot.vrij, meerijden: vloot.binnen }),
    zitplekken: () => [...station.zitplekken, ...vloot.zitplekken()],
    bestemmingen: () => bestemmingen,
    /** Null als de tijden niet bekend zijn. */
    zetVertrekken(vertrekken: readonly Haltevertrek[] | null) {
      station.zetVertrekken(vertrekken);
      vloot.zetVertrekken(vertrekken);
    },
    zetLampen(sterkte: number) {
      station.zetLampen(sterkte);
      vloot.zetLampen(sterkte);
    },
    ververs(sec: number, nu: number, ik: Plaats, oog: Plaats) {
      const mee = vloot.ververs(sec, nu, ik, oog);
      station.ververs(ik, nu, vloot.nogNietWeg);
      return mee;
    },
    opruimen() {
      vloot.opruimen();
      haalWeg();
      rails.opruimen();
      station.opruimen();
    },
  };
}

export type Bussen = NonNullable<ReturnType<typeof maakBussen>>;
