import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import { serviceUiterlijk } from '../../personage/werkkleding';
import type { Stationswereld } from '../../station/typen';
import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import type { Loopwereld } from '../gang/lopen';
import type { Reiziger } from '../typen';
import { kiesBegin } from './begin';
import { maakBezoek, WEG_M } from './bezoek';
import { maakMedewerker, type Spraak } from './medewerker';
import { maakVolger } from './volgen';
import { AL_GOED, GEEFT_OP, KEUZES, ROEPT, VRAAG, type Keuze, type Zonderkaart } from './zinnen';

/** Wat de medewerker van jou en je kaart moet weten. */
export interface Poortwacht {
  ingecheckt: () => boolean;
  checkIn: () => void;
  /** Sta je achter de poortjes, op weg naar de trein? */
  isBinnen: (ik: Plaats) => boolean;
  /** De kant die je op kijkt: daar komt de medewerker staan. */
  kijkt: () => number;
  piep: (goed: boolean, plek: Plaats) => void;
  bijBericht: (tekst: string) => void;
}

interface Opzet {
  nr: number;
  station: Pick<Stationswereld, 'plekken' | 'informatie'>;
  wereld: Loopwereld;
  speler: Omstander;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  poort: Poortwacht | undefined;
  /** Weinig beweging: de medewerker verschijnt rustig bij je en loopt niet. */
  rustig: boolean;
  spraak: () => Spraak | undefined;
}

const WIE = 7_601_000;
/** Eerst gaat het alarm, dan komt er iemand aan. */
const SCHRIK_S = 1.2;
/** De knoppen hangen boven dit punt: zo blijft het gezicht vrij. */
const KNOP_M = 0.55;

/** De drie knoppen bij de medewerker. Inchecken kan alleen als je al achter de poortjes bent. */
const knoppen = ({ houding }: Reiziger, binnen: () => boolean, kies: (keuze: Keuze) => void): Bedienbaar => ({
  id: 'poorthulp', naam: 'Medewerker NS', bereik: WEG_M, laag: true, eerst: () => true,
  plek: () => ({ ...houding, y: houding.y + KNOP_M }),
  handelingen: () => (Object.keys(KEUZES) as Keuze[]).filter((keuze) => keuze !== 'inchecken' || binnen())
    .map((keuze) => ({ id: `poorthulp-${keuze}`, naam: KEUZES[keuze].naam, doe: () => kies(keuze) })),
});

/** Hoe deze medewerker komt en gaat. */
function maakNsBezoek({ nr, station, wereld, speler, zicht, poort, rustig, spraak }: Opzet) {
  const toeval = maakGemengdToeval(61);
  const wie = maakMedewerker({
    nr, wie: WIE, dienst: 'service', uiterlijk: serviceUiterlijk(toeval), wereld, speler, teken: zicht.teken, spraak,
  });
  const volger = maakVolger({ wie, wereld, speler, kijkt: () => poort?.kijkt() ?? 0, rustig, roept: ROEPT, toeval });
  const zoekPlek = () => kiesBegin({ station, wereld, zicht: zicht.teken, naar: { ...speler.plek } });
  return maakBezoek({ wie, volger, speler, rustig, zoekPlek, ziet: zicht.ziet, geeftOp: GEEFT_OP });
}

/** Iemand van de NS komt naar je toe als je zonder kaart door een poortje ging. Die houdt je nooit vast. */
export function maakPoorthulp(opzet: Opzet) {
  const { poort, speler } = opzet;
  let verdacht = false;
  const vergeet = () => void (verdacht = false);
  const bezoek = maakNsBezoek(opzet);
  const binnen = () => poort!.isBinnen(speler.plek);

  function kies(keuze: Keuze) {
    const { zegt, bericht } = KEUZES[keuze];
    vergeet();
    if (binnen()) poort!.checkIn();
    poort!.piep(true, bezoek.r.houding);
    poort!.bijBericht(bericht);
    bezoek.rondAf(zegt);
  }

  return {
    alle: [bezoek.r],
    aanwezig: (): readonly Reiziger[] => (bezoek.r.aanwezig ? [bezoek.r] : []),
    /** Je ging zonder kaart door een poortje. */
    bijAlarm(hoe: Zonderkaart) {
      if (!poort || poort.ingecheckt()) return;
      verdacht = true;
      bezoek.begin(VRAAG[hoe], SCHRIK_S);
    },
    /** Weet de NS nog dat je zonder kaart naar binnen ging? Dan vraagt de conducteur ernaar. */
    verdacht: () => verdacht && !poort!.ingecheckt(),
    vergeet,
    /** De knoppen bij de medewerker, zolang die voor je staat. */
    dingen: (): Bedienbaar[] | null => (bezoek.wacht() ? [knoppen(bezoek.r, binnen, kies)] : null),
    ververs(sec: number, beeld: Beeld) {
      if (bezoek.gaatOverJou() && poort!.ingecheckt()) {
        vergeet();
        bezoek.rondAf(AL_GOED);
      }
      bezoek.ververs(sec, beeld);
    },
  };
}
