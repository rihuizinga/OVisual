import * as THREE from 'three';
import type { Haltevertrek, Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../wegen/grond';
import type { Poorten } from '../navigatie';
import type { Stationsplaats } from '../wereld/plaats/stationsplaats';
import type { Plaats, Stand } from '../wereld/typen';
import { BUSSTATIONS } from './halte/delft';
import { bouwBusstation } from './halte/bouwBusstation';
import { maakHaltestraat } from './halte/haltestraat';
import type { Bushalte } from './halte/indeling';
import { metOversteekwacht } from './halte/oversteekwacht';
import { maakVloot, type Vlootopzet } from './vloot/vloot';

const opsomming = (lijnen: readonly string[]) => new Intl.ListFormat('nl').format(lijnen);

/** De perrons waar je een bus kunt nemen, voor de lijst met plekken waar je heen kunt lopen. */
function maakBestemmingen(haltes: readonly Bushalte[]) {
  const bestemmingen = haltes.filter(({ lijnen }) => lijnen.length > 0).map(({ letter, lijnen, wacht }) => {
    const plekken: Stand[] = [wacht];
    return { id: `busperron-${letter}`, naam: `Bus ${opsomming(lijnen)} (perron ${letter})`, plekken };
  });
  return [{ kop: 'Bussen', bestemmingen }];
}

interface Busopties extends Pick<Vlootopzet, 'mensen' | 'speel' | 'bijBericht' | 'bijBus'> {
  code: string;
  plattegrond: Plattegrond;
}

/** Alles van de bus bij dit station; null als we er geen busstation van kennen. */
export function maakBussen(
  { midden, navigatie }: Pick<Stationsplaats, 'midden' | 'navigatie'>, { code, plattegrond, ...opties }: Busopties,
) {
  const kaart = BUSSTATIONS[code];
  if (!kaart) return null;
  const station = bouwBusstation(kaart, midden, (letter) => vloot.vrij(letter));
  const oversteken = station.vloeren.filter(({ wachtbaar }) => wachtbaar);
  const haalWeg = navigatie.voegToe({ vloeren: station.vloeren, hindernissen: station.hindernissen });
  const straat = maakHaltestraat(navigatie, plattegrond);
  const vloot = maakVloot({ ...opties, kaart, stelsel: station.stelsel, oversteken, navigatie, straat });
  const bestemmingen = maakBestemmingen(station.haltes);
  return {
    ...vloot,
    groep: new THREE.Group().add(station.groep, vloot.groep),
    haltes: station.haltes,
    zetKaart: (grond: Grond) => straat.zetKaart(grond),
    /** Laat wie een route loopt, wachten voor een bus. */
    poorten: (poorten: Poorten) => metOversteekwacht(poorten, oversteken),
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
      station.ververs(ik, nu);
      return vloot.ververs(sec, nu, ik, oog);
    },
    opruimen() {
      vloot.opruimen();
      straat.opruimen();
      haalWeg();
      station.opruimen();
    },
  };
}

export type Bussen = NonNullable<ReturnType<typeof maakBussen>>;
