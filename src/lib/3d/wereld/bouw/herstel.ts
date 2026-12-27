import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Stand } from '@/lib/3d/wereld/typen';
import type { Wereldbouw } from '../spel/bouwWereld';
import { startstand, zoekStartplek } from '../waar/startplekken';

/** Genoeg om de wereld opnieuw op te bouwen met jou op dezelfde plek. */
export interface Terugplek {
  /** Het station van nu; na een treinreis is dat een ander dan waar je begon. */
  gegevens: Stationsgegevens;
  /** Gemeten vanaf het station, ook als je er ver vandaan vliegt. */
  stand: Stand;
  kijk: { hoek: number; helling: number };
  zoom: number;
  ingecheckt: boolean;
  /** Je zat in een trein of bus, op een stoel of in een lift. Dan is dit de laatste plek waar je zelf stond. */
  verlaten: boolean;
  /** Je ging zelf even weg, bijvoorbeeld naar de vliegkaart. Dan viel er niets uit. */
  zelfWeg?: true;
}

const ELKE_S = 0.5;
export const TERUG = 'Het beeld was even weg. Je bent terug waar je was.';
export const TERUG_OP_VLOER = 'Het beeld was even weg. Je staat weer waar je voor het laatst zelf liep.';

export const OP_VLOER = 'Je staat weer waar je voor het laatst zelf liep.';

type Bouw = Pick<Wereldbouw, 'gegevens' | 'speler' | 'kijker' | 'halte' | 'bussen' | 'ligging' | 'hier' | 'poortgang'>;

/** Hier begin je, als je op de kaart een plek koos. */
export interface Beginkeuze {
  /** Zie `startplekken.ts`; onbekend of een station: dan sta je voor de ingang. */
  id: string;
  /** Je was ingecheckt in de wereld waar je vandaan komt. */
  uitgecheckt?: boolean;
}

/** Bewaart je plek zolang het scherm van de wereld er even niet is. */
export interface Plekbriefje {
  plek: Terugplek | null;
}

export const UITGECHECKT = 'Je bent uitgecheckt.';
export const STRAAT_KOMT = 'De straat onder je wordt nog gelegd. Zo kun je lopen.';
export const BIJ_STATION = 'Op die plek is nu geen grond. Je begint bij het station.';

/** Zet je op de plek die je op de kaart koos, met je gezicht naar het gebouw. */
export function zetOpBegin(
  { speler, kijker, station }: Pick<Wereldbouw, 'speler' | 'kijker' | 'station'>, { id, uitgecheckt }: Beginkeuze,
  bijBericht: (tekst: string) => void,
) {
  const plek = zoekStartplek(id);
  const stand = plek && startstand(plek, station.midden);
  const grond = !stand || station.navigatie.vloerBij(stand) !== null;
  // Komen er echte straten, dan liggen die er pas na een paar tellen. Zonder zijn dit alle paden die er ooit zijn.
  const bericht = [uitgecheckt && UITGECHECKT, !grond && (station.metStraten ? STRAAT_KOMT : BIJ_STATION)].filter(Boolean).join(' ');
  if (bericht) bijBericht(bericht);
  if (!stand || (!grond && !station.metStraten)) return;
  speler.verplaats({ ...stand, y: station.grond(stand.x, stand.z) });
  kijker.kijk.hoek = stand.hoek;
  kijker.richtLicht();
  kijker.las();
}

/** Staat of vlieg je op eigen kracht? Een trein, bus, stoel of lift is er straks misschien niet meer. */
function opEigenKracht({ speler, halte, bussen, hier }: Bouw): boolean {
  if (speler.bezig() === 'zitten' || halte.binnen() || halte.rit() || bussen?.binnen()) return false;
  return hier.inLift(speler.stand()) === null;
}

/** Zet je terug op je plek in een wereld die net opnieuw is gebouwd. Vloog je, dan vlieg je daar meteen weer. */
function zetTerug({ speler, kijker, poortgang }: Pick<Bouw, 'speler' | 'kijker' | 'poortgang'>, terug: Terugplek) {
  speler.verplaats(terug.stand);
  Object.assign(kijker.kijk, terug.kijk);
  kijker.zetZoom(terug.zoom);
  kijker.richtLicht();
  kijker.las();
  poortgang.neemOver(terug.ingecheckt);
}

/** Onthoudt waar je voor het laatst zelf stond of vloog, voor als het toestel het beeld afpakt. Met `terug` was dat net zo. */
export function maakPlekgeheugen(begin: Bouw, terug: Terugplek | null, bijBericht: (tekst: string) => void) {
  if (terug) {
    zetTerug(begin, terug);
    const bericht = terug.zelfWeg ? terug.verlaten && OP_VLOER : terug.verlaten ? TERUG_OP_VLOER : TERUG;
    if (bericht) bijBericht(bericht);
  }
  let bouw = begin;
  let stand = begin.speler.stand();
  let tot = 0;
  const kijk = () => ({ ...bouw.ligging.inStation(bouw.speler.stand()), hoek: bouw.speler.stand().hoek });
  return {
    /** Je bent met de trein op een ander station. */
    zetBouw(nieuw: Bouw) {
      bouw = nieuw;
      tot = 0;
    },
    ververs(sec: number) {
      tot -= sec;
      if (tot > 0) return;
      tot = ELKE_S;
      if (opEigenKracht(bouw)) stand = kijk();
    },
    plek(): Terugplek {
      const [{ gegevens, kijker, poortgang }, zelf] = [bouw, opEigenKracht(bouw)];
      if (zelf) stand = kijk();
      return {
        gegevens, stand, kijk: { ...kijker.kijk }, zoom: kijker.zoom(), ingecheckt: poortgang.ingecheckt(), verlaten: !zelf,
      };
    },
  };
}
