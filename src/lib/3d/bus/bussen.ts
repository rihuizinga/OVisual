import type { Haltevertrek } from '@/services/ov/types';
import type { Poorten } from '../navigatie';
import type { Stationsplaats } from '../wereld/plaats/stationsplaats';
import type { Plaats, Stand } from '../wereld/typen';
import { BUSSTATIONS } from './halte/delft';
import { bouwBusstation } from './halte/bouwBusstation';
import type { Bushalte } from './halte/indeling';
import { metOversteekwacht } from './halte/oversteekwacht';

const opsomming = (lijnen: readonly string[]) => new Intl.ListFormat('nl').format(lijnen);

/** De perrons waar je een bus kunt nemen, voor de lijst met plekken waar je heen kunt lopen. */
function maakBestemmingen(haltes: readonly Bushalte[]) {
  const bestemmingen = haltes.filter(({ lijnen }) => lijnen.length > 0).map(({ letter, lijnen, wacht }) => {
    const plekken: Stand[] = [wacht];
    return { id: `busperron-${letter}`, naam: `Bus ${opsomming(lijnen)} (perron ${letter})`, plekken };
  });
  return [{ kop: 'Bussen', bestemmingen }];
}

/** Alles van de bus bij dit station; null als we er geen busstation van kennen. */
export function maakBussen({ midden, navigatie }: Pick<Stationsplaats, 'midden' | 'navigatie'>, code: string) {
  const kaart = BUSSTATIONS[code];
  if (!kaart) return null;
  const station = bouwBusstation(kaart, midden);
  const haalWeg = navigatie.voegToe({ vloeren: station.vloeren, hindernissen: station.hindernissen });
  const bestemmingen = maakBestemmingen(station.haltes);
  return {
    groep: station.groep,
    haltes: station.haltes,
    /** Laat wie een route loopt, wachten voor een bus. */
    poorten: (poorten: Poorten) => metOversteekwacht(poorten, station.vloeren.filter(({ wachtbaar }) => wachtbaar)),
    zitplekken: () => station.zitplekken,
    bestemmingen: () => bestemmingen,
    /** Null als de tijden niet bekend zijn. */
    zetVertrekken: (vertrekken: readonly Haltevertrek[] | null) => station.zetVertrekken(vertrekken),
    zetLampen: station.zetLampen,
    ververs: (_sec: number, nu: number, ik: Plaats) => station.ververs(ik, nu),
    opruimen() {
      haalWeg();
      station.opruimen();
    },
  };
}

export type Bussen = NonNullable<ReturnType<typeof maakBussen>>;
