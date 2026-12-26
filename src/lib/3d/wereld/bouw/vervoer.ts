import type { Treinbron } from '@/lib/3d/geluid/typen';
import type { Aankomst } from '@/lib/3d/trein/meerijden/onderweg';
import type { Volgende } from '@/lib/3d/trein/meerijden/meereis';
import type { Coordinaat } from '@/services/ov/types';
import type { Halte } from '../halte/halte';
import type { Plaats } from '../typen';

/** Wat een station en een rijdende trein allebei voor je zijn: stoelen, knoppen, mensen en wanden om je heen. */
type Overal = 'mensen' | 'bedienbaar' | 'zitplekken' | 'bijStoel' | 'bestemmingen' | 'binnen' | 'dicht' | 'zetLampen';

/** De trein waarin je tussen twee stations rijdt. */
export interface Rijdend extends Pick<Halte, 'groep' | 'opruimen' | Overal> {
  bron: Treinbron;
  volgende: Volgende;
  /** Waar op de kaart je nu ongeveer bent, voor de zon. */
  midden: () => Coordinaat;
  /** Geeft waar als het volgende station de trein moet overnemen; `klaar` zegt of dat station er staat. */
  ververs: (sec: number, nu: number, ik: Plaats, oog: Plaats, klaar: boolean) => boolean;
  stop: () => Aankomst;
}

/** De treinen van dit station, en vanaf het vertrek de trein waarin jij verder rijdt. */
export function maakVervoer(halte: Halte) {
  let rit: Rijdend | null = null;
  let ontruimd = false;
  const nu = () => rit ?? halte;
  function ontruim() {
    if (!ontruimd) halte.opruimen();
    ontruimd = true;
  }
  return {
    ...halte,
    rit: () => rit,
    /** Je bent het station uit. */
    stapOver: (nieuw: Rijdend) => void (rit = nieuw),
    /** Je bent weg: de andere treinen kunnen het geheugen uit. Niet tijdens `ververs`, want daarin vertrek je. */
    ontruim,
    /** Ben je weg, dan komen en gaan hier geen treinen meer. */
    ververs: (...stap: Parameters<Halte['ververs']>) => (rit ? null : halte.ververs(...stap)),
    mensen: () => nu().mensen(),
    bedienbaar: () => nu().bedienbaar(),
    zitplekken: () => nu().zitplekken(),
    bijStoel: (ik: Plaats) => nu().bijStoel(ik),
    bestemmingen: (...vraag: Parameters<Halte['bestemmingen']>) => nu().bestemmingen(...vraag),
    binnen: () => nu().binnen(),
    dicht: (x: number, y: number, z: number) => nu().dicht(x, y, z),
    zetLampen: (sterkte: number) => nu().zetLampen(sterkte),
    opruimen() {
      rit?.opruimen();
      ontruim();
    },
  };
}

export type Vervoer = ReturnType<typeof maakVervoer>;
