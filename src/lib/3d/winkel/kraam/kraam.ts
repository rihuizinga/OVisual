import type { Bon } from '@/lib/winkel/kassa';
import { Winkelstaat, type Dienst, type Klank } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Plaats, Stand } from '../../wereld/typen';
import { maakBeurt } from '../bediening/beurt';
import { neemAfscheid } from '../bediening/bezoek';
import { balieBediening } from '../bediening/kassas';
import { IK } from '../bouwWinkel';
import { NAAR_VOREN, staVoor } from '../indeling/stelsel';
import type { Meubel } from '../indeling/typen';
import { dingNaarWereld, maakPlaatser } from '../plaatsWinkel';

/** Zo ver staat wie wacht achter wie aan de beurt is. */
const RIJ_M = 0.8;
const RIJPLEKKEN = 3;
/** Zo diep is de tafel. Die ligt achter de voorrand en de knoppen zweven erboven, zodat je ernaartoe kijkt en je niet omdraait. */
const TAFEL_M = 0.7;
/** Loop je verder weg dan dit, dan is je bezoek aan de kraam voorbij. */
const WEG_M = 4;
const NIET_BETAALD = 'Wat je niet had betaald, ligt weer op de kraam.';

export interface Kraamopties {
  /** Uniek in de wereld. */
  id: string;
  naam: string;
  /** Midden van de voorrand van de tafel, op de grond. `hoek` is de kant die een klant op kijkt. */
  plek: Stand;
  /** Id's uit `producten.ts`. */
  waren: readonly string[];
  /** Hoeveel er nog in de tas van de speler past; geef `tas.ruimte`. */
  tasruimte: () => number;
  /** Net als bij een winkel: met `bon` is er betaald, zonder krijg je iets in handen. */
  bijGekocht?: (wie: string, producten: readonly string[], bon: Bon | null) => void;
  bijBonnetje?: (wie: string) => void;
  bijKlank?: (klank: Klank) => void;
  bijDienst?: (actie: Dienst, wie: string) => void;
  bijMelding?: (tekst: string) => void;
}

/** Kopen aan een tafel op straat: dezelfde toonbank en kassa als in een winkel, zonder de winkel eromheen. */
export function maakKraam({ id, naam, plek, waren, tasruimte, bijGekocht, bijBonnetje, bijKlank, bijDienst, bijMelding }: Kraamopties) {
  const op = maakPlaatser(plek);
  const tafel: Meubel = { id: 'tafel', soort: 'toonbank', x: 0, z: -TAFEL_M, hoek: NAAR_VOREN, breed: 0.7, diep: TAFEL_M, hoog: 1 };
  const sta = staVoor(tafel, 0, tafel.diep + 0.42);
  const rij = Array.from({ length: RIJPLEKKEN }, (_, i) => ({ ...sta, z: sta.z + (i + 1) * RIJ_M }));
  const staat = new Winkelstaat({
    vakken: [], deuren: [], kassas: ['kassa-0'], poort: false, rijplekken: RIJPLEKKEN, bediend: true,
    tasruimte: (wie) => (wie === IK ? tasruimte() : Infinity),
    bijGekocht: (wie, bon, mee) => bijGekocht?.(wie, mee, bon),
    bijOpgehaald: (wie, product) => bijGekocht?.(wie, [product], null),
    ...(bijBonnetje && { bijBonnetje }),
    ...(bijDienst && { bijDienst }),
    bijKlank: (klank) => bijKlank?.(klank),
  });
  const beurt = maakBeurt({ kassa: [sta], rij }, staat, IK);
  const dingen = balieBediening(tafel, { kaart: waren, plekken: { ophalen: sta } }, staat, IK, { beurt, zeg: bijMelding });
  let [erbij, dicht] = [false, false];
  const gaWeg = () => {
    if (erbij) neemAfscheid(staat, IK, { bijGekocht, bijMelding }, NIET_BETAALD);
    erbij = false;
  };
  function zetOpen(open: boolean) {
    if (!open) gaWeg();
    dicht = !open;
  }
  return {
    staat,
    bedienbaar: dingen.map((ding): Bedienbaar => dingNaarWereld({
      ...ding, naam, handelingen: () => (dicht ? [] : ding.handelingen()), eerst: () => !dicht && ding.eerst!(),
      reden: () => (dicht ? 'De kraam is dicht' : ding.reden!()),
    }, op, `${id}-${ding.id}`)),
    /** Wat de verkoper nu voor je klaarmaakt, of je nu aanreikt. */
    pakt: () => staat.bereiding.nu()?.bestelling.product ?? null,
    geeft: () => staat.bereiding.voor(IK)[0]?.product ?? null,
    /** `ik` is waar de speler staat, in de wereld. */
    ververs(ik: Plaats, sec: number) {
      const hier = op.naarBinnen(ik);
      if (dicht) return;
      if (Math.hypot(hier.x - sta.x, hier.y, hier.z - sta.z) > WEG_M) gaWeg();
      else erbij = true;
      beurt.volg(hier, sec);
      staat.tik(sec);
    },
    /** De markt gaat dicht of weer open. Wat je al betaald had, krijg je bij het sluiten nog mee. */
    zetOpen,
    /** De kraam gaat weg, bijvoorbeeld omdat je ver weg bent. Een knop die nog even in beeld staat, doet dan niets meer. */
    opruimen: () => zetOpen(false),
  };
}
