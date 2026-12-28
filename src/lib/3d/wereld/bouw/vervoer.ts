import type { Bussen } from '@/lib/3d/bus/bussen';
import type { Treinbron } from '@/lib/3d/geluid/typen';
import type { Aankomst } from '@/lib/3d/trein/meerijden/onderweg';
import type { Volgende } from '@/lib/3d/trein/meerijden/meereis';
import type { Coordinaat } from '@/services/ov/types';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Halte } from '../halte/halte';
import { tast } from '../camera/tasten';
import type { Ruimte } from '../plaats/ruimte';
import type { Plaats } from '../typen';

/** Wat een station en een rijdende trein allebei voor je zijn: stoelen, knoppen, mensen en wanden om je heen. */
type Overal = 'mensen' | 'bedienbaar' | 'zitplekken' | 'bijStoel' | 'bestemmingen' | 'betereStoel' | 'binnen' | 'dicht' | 'zetLampen';

/** De trein waarin je tussen twee stations rijdt. */
export interface Rijdend extends Pick<Halte, 'groep' | 'opruimen' | Overal> {
  bron: Treinbron;
  trein: Haltetrein['trein'];
  /** Zoals je het zegt: "Intercity naar Dordrecht". */
  naam: string;
  volgende: Volgende;
  /** Seconden tot de verwachte aankomst. */
  nogSec: () => number;
  /** Waar op de kaart je nu ongeveer bent, voor de zon. */
  midden: () => Coordinaat;
  /** Geeft waar als het volgende station de trein moet overnemen; `klaar` zegt of dat station er staat. */
  ververs: (sec: number, nu: number, ik: Plaats, oog: Plaats, klaar: boolean) => boolean;
  stop: () => Aankomst;
}

/** De trein waar je in bent, zoals het geluid hem kent. */
type Mijn = Pick<Haltetrein, 'rit' | 'snelheid' | 'trein'>;

/** De treinen van dit station, en vanaf het vertrek de trein waarin jij verder rijdt. */
export function maakVervoer(halte: Halte) {
  let rit: Rijdend | null = null;
  let ontruimd = false;
  let rijdt: Mijn | null = null;
  const nu = () => rit ?? halte;
  function ontruim() {
    if (!ontruimd) halte.opruimen();
    ontruimd = true;
  }
  return {
    ...halte,
    rit: () => rit,
    /** Rijd je, dan staat het oude station stil. Anders komt daar jouw trein nog eens langs en neemt die je weer mee. */
    ververs: (...stap: Parameters<Halte['ververs']>) => (rit ? null : halte.ververs(...stap)),
    /** Je bent weg: de andere treinen kunnen het geheugen uit. Niet tijdens `ververs`, want daarin vertrek je. */
    ontruim,
    /** Je bent het station uit. */
    stapOver(nieuw: Rijdend) {
      rit = nieuw;
      rijdt = { rit: 'onderweg', snelheid: nieuw.bron.snelheid, trein: nieuw.trein };
    },
    mijn: (): Mijn | null => rijdt ?? halte.mijn(),
    mensen: () => nu().mensen(),
    bedienbaar: () => nu().bedienbaar(),
    zitplekken: () => nu().zitplekken(),
    bijStoel: (ik: Plaats) => nu().bijStoel(ik),
    betereStoel: (...vraag: Parameters<Halte['betereStoel']>) => nu().betereStoel(...vraag),
    bestemmingen: (...vraag: Parameters<Halte['bestemmingen']>) => nu().bestemmingen(...vraag),
    binnen: () => nu().binnen(),
    inDeur: () => !rit && halte.inDeur(),
    dicht: (x: number, y: number, z: number) => nu().dicht(x, y, z),
    zetLampen: (sterkte: number) => nu().zetLampen(sterkte),
    opruimen() {
      rit?.opruimen();
      ontruim();
    },
  };
}

export type Vervoer = ReturnType<typeof maakVervoer>;

/** Ook onderweg ben je binnen: dan houdt de camera zich precies aan de wanden van de trein of bus. */
export function metWanden(ruimte: Ruimte, halte: Vervoer, bussen: Pick<Bussen, 'binnen' | 'dicht'> | null): Ruimte {
  const inBus = () => bussen?.binnen() ?? false;
  const voertuig = (x: number, y: number, z: number) => halte.dicht(x, y, z) || (bussen?.dicht(x, y, z) ?? false);
  const [vrijStation, vrijVoertuig] = [ruimte.vrij ?? tast(ruimte.dicht), tast(voertuig)];
  return {
    bijDeur: (ik) => (halte.binnen() || inBus() ? 0 : halte.inDeur() ? 1 : ruimte.bijDeur?.(ik) ?? 0),
    doorTrein: halte.inDeur,
    dicht: (x, y, z) =>
      (!halte.rit() && !inBus() && ruimte.dicht(x, y, z)) || voertuig(x, y, z),
    vrij: (van, richting, ver) =>
      vrijVoertuig(van, richting, halte.rit() || inBus() ? ver : vrijStation(van, richting, ver)),
    // In de trein volgt de camera het gangpad; in de bus houdt hij de gewone afstand.
    rijtuig: () => (halte.binnen() ? halte.mijn()?.trein ?? null : null),
    precies: () => halte.binnen() || inBus(),
  };
}
