import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../../navigatie';
import { politieUiterlijk } from '../../../personage/werkkleding';
import type { Stationswereld } from '../../../station/typen';
import type { Bedienbaar, Plaats } from '../../../wereld/typen';
import type { Beeld } from '../../beeld';
import type { Loopwereld } from '../../gang/lopen';
import type { Reiziger } from '../../typen';
import { kiesBegin } from '../begin';
import { maakBezoek, WEG_M } from '../bezoek';
import { maakMedewerker, type Spraak } from '../medewerker';
import { maakVolger } from '../volgen';
import { kiesStraat } from './begin';
import { maakCollega } from './collega';
import { AL_TERUG, GEEFT_OP, KEUZES, ROEPT, VRAAG, type Keuze } from './zinnen';

/** Wat de politie van jou en de fiets moet weten. */
export interface Fietswacht {
  /** De fiets van een ander die nog niet terug is. */
  gestolen: () => string | null;
  /** Heb je nu een fiets bij je? */
  heeft: () => boolean;
  teruggeven: () => void;
  /** De kant die je op kijkt. */
  kijkt: () => number;
  bijBericht: (tekst: string) => void;
}

interface Opzet {
  /** De twee nummers van de agenten beginnen hier. */
  nr: number;
  station: Pick<Stationswereld, 'plekken' | 'informatie'>;
  wereld: Loopwereld;
  speler: Omstander;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  fiets: Fietswacht | undefined;
  rustig: boolean;
  spraak: () => Spraak | undefined;
}

const WIE = 7_602_000;
/** Zo lang duurt het voor er agenten op weg gaan; lopen duurt nog zo'n tien tellen. Lukt er geen plek, dan zoeken we later opnieuw. */
const [EERST_S, OPNIEUW_S] = [16, 6];
/** Ging je ervandoor, dan proberen ze het na een tijdje nog eens. Daarna laten ze het rusten. */
const [PAUZE_S, KEREN] = [60, 3];
/** Schuin voor je, want recht voor je staat het voorwiel. */
const PLEK = { opzij: 0.62, ver: 1.6 };
/** De knoppen hangen boven dit punt: zo blijft het gezicht vrij. */
const KNOP_M = 0.55;

function maakAgenten({ nr, station, wereld, speler, zicht, fiets, rustig, spraak }: Opzet) {
  const toeval = maakGemengdToeval(83);
  const agent = (n: number) => maakMedewerker({
    nr: nr + n, wie: WIE + n, dienst: 'politie', uiterlijk: politieUiterlijk(toeval), wereld, speler, teken: zicht.teken,
    spraak: n === 0 ? spraak : () => undefined,
  });
  const [wie, zelf] = [agent(0), agent(1)];
  const volger = maakVolger({ wie, wereld, speler, kijkt: () => fiets?.kijkt() ?? 0, rustig, roept: ROEPT, toeval, plek: PLEK });
  const vraag = { wereld, zicht: zicht.teken };
  const zoekPlek = async () =>
    (await kiesStraat({ ...vraag, speler, toeval })) ?? kiesBegin({ ...vraag, station, naar: { ...speler.plek } });
  return {
    bezoek: maakBezoek({ wie, volger, speler, rustig, zoekPlek, ziet: zicht.ziet, geeftOp: GEEFT_OP }),
    collega: maakCollega({ spreker: wie, zelf, wereld, speler, rustig }),
  };
}

/** Twee agenten komen vragen of dit jouw fiets is, als je die van een ander nam. Je kunt altijd gewoon doorfietsen. */
export function maakPolitie(opzet: Opzet) {
  const { fiets } = opzet;
  const { bezoek, collega } = maakAgenten(opzet);
  const alle = [bezoek.r, collega.r];
  let [over, keer, brutaal, was] = [Infinity, 0, false, false];

  function kies(keuze: Keuze) {
    if (keuze === 'doorfietsen') {
      brutaal = true;
      return bezoek.rondAf(KEUZES[keuze].zegt, false, 'komt');
    }
    const { zegt, bericht } = KEUZES[keuze];
    fiets!.teruggeven();
    fiets!.bijBericht(bericht);
    bezoek.rondAf(zegt);
  }
  /** Weten ze al dat hij niet van jou is, dan helpt een smoes niet meer. */
  const keuzes = (): Keuze[] => ['teruggeven', brutaal || keer > 1 ? 'boete' : 'geleend', 'doorfietsen'];
  const knoppen = (): Bedienbaar => ({
    id: 'politie', naam: 'Agent', bereik: WEG_M, laag: true, eerst: () => true,
    plek: () => ({ ...bezoek.r.houding, y: bezoek.r.houding.y + KNOP_M }),
    handelingen: () => keuzes().map((keuze) => ({ id: `politie-${keuze}`, naam: KEUZES[keuze].naam, doe: () => kies(keuze) })),
  });

  /** De fiets is terug, door jou of door hen: dan is alles weer gewoon. */
  function klaar() {
    [over, keer, brutaal] = [Infinity, 0, false];
    if (bezoek.gaatOverJou()) bezoek.rondAf(AL_TERUG);
    else bezoek.staak();
  }
  function letOp(sec: number) {
    if (bezoek.r.aanwezig) {
      if (!was) keer++;
      over = PAUZE_S;
    } else if (bezoek.vrij() && keer < KEREN && fiets!.heeft() && (over -= sec) <= 0) {
      over = OPNIEUW_S;
      bezoek.begin(VRAAG[keer === 0 ? 0 : 1], 0);
    }
    was = bezoek.r.aanwezig;
  }

  return {
    alle,
    aanwezig: (): readonly Reiziger[] => alle.filter((r) => r.aanwezig),
    /** Je pakte net de fiets van een ander. */
    bijDiefstal: () => void ([over, keer] = [EERST_S, 0]),
    /** De knoppen bij de agent, zolang die voor je staat. */
    dingen: (): Bedienbaar[] | null => (bezoek.wacht() ? [knoppen()] : null),
    ververs(sec: number, beeld: Beeld) {
      if (fiets && over < Infinity) {
        if (fiets.gestolen() === null) klaar();
        else letOp(sec);
      }
      bezoek.ververs(sec, beeld);
      collega.ververs(sec, beeld);
    },
  };
}
