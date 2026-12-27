import { maakToeval } from '@/lib/rekenen/toeval';
import { maakWegwijzer } from '../../personage/beweging/wijzen/wegwijzer';
import { maakBaliewerk, type Baliebezoek } from '../../personage/beweging/zitten/balie';
import { balieUiterlijk } from '../../personage/werkkleding';
import type { Gemeentehal } from '../../station/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { ver } from '../plek/meten';
import type { Plekken } from '../plek/plekken';
import { GEMEENTE, type Reiziger } from '../typen';
import { bezoekVan, neemDienst, werkVerder, type Medewerker } from './dienst';

const [WIE, WIE_ONTVANGST] = [7_302_000, 7_302_100];
/** Zoveel bezoekers zijn er hooguit tegelijk in de hal. */
const BEZOEKERS = 4;
/** Sta je zo dicht voor een balie, dan kijkt de medewerker op. */
const ZIET_JE_M = 1.1;
/** Ben jij aan de beurt, dan rondt wie daar zit zijn vraag af. */
const NOG_EVEN_S = 5;

const staatBij = (ik: Plaats, loket: Plaats) => Math.abs(ik.y - loket.y) < 1 && ver(ik, loket) < ZIET_JE_M;

interface Opzet {
  hal: Gemeentehal | undefined;
  plekken: Plekken;
  /** Het eerste vrije nummer in de tekening. */
  vanaf: number;
  teken: (plek: Plaats) => boolean;
  rustig: boolean;
}

function maakMensen({ balies, ontvangst, blad }: Gemeentehal, vanaf: number) {
  const neem = (nr: number, wie: number, soort: 'gemeentebalie' | 'ontvangstbalie', plek: Stand, loket: Stand) => neemDienst({
    nr, wie, dienst: 'gemeente', soort, plek, loket, zit: soort === 'gemeentebalie', uiterlijk: balieUiterlijk(maakToeval(wie)),
    werk: soort === 'gemeentebalie' ? maakBaliewerk({ ...plek, blad }, wie) : maakWegwijzer(plek),
  });
  const zitters = balies.map(({ nummer, zit, loket }, i) => neem(vanaf + i, WIE + nummer, 'gemeentebalie', zit, loket));
  return { zitters, staander: neem(vanaf + balies.length, WIE_ONTVANGST, 'ontvangstbalie', ontvangst.sta, ontvangst.loket) };
}

/** De publiekshal van de gemeente: wie er werkt, en welke bezoeker bij welke balie zit. Zonder die hal gebeurt er niets. */
export function maakGemeente({ hal, plekken, vanaf, teken, rustig }: Opzet) {
  const mensen = hal && maakMensen(hal, vanaf);
  const alle: readonly Medewerker[] = mensen ? [...mensen.zitters, mensen.staander] : [];
  /** Welke bezoeker (nummer) naar welke balie (volgorde) is. */
  const klanten = new Map<number, number>();
  let [bezoekers, was, net] = [0, false, false];
  /** De balie waar jij voor staat of mag komen: daar schuift niemand meer aan. */
  let vanJou = -1;
  const isOpen = () => hal !== undefined && hal.staatEr() && hal.open();

  function telBezoek(reizigers: readonly Reiziger[]) {
    bezoekers = reizigers.filter(({ aanwezig, reisdoel }) => aanwezig && reisdoel === 'gemeente').length;
    for (const [nr, i] of klanten) {
      const { aanwezig, stap } = reizigers[nr]!;
      if (!aanwezig || !stap?.zitje || !hal!.balies[i]!.stoelen.includes(stap.zitje.id)) klanten.delete(nr);
    }
  }

  const klantVan = (i: number, reizigers: readonly Reiziger[]): Reiziger | null =>
    reizigers.find(({ nr, fase, zit }) => klanten.get(nr) === i && fase === 'is er' && zit > 0.9) ?? null;

  function doeWerk(mens: Medewerker, i: number, sec: number, ik: Plaats, reizigers: readonly Reiziger[]) {
    const { r } = mens;
    const balie = hal!.balies[i];
    const klant = balie ? klantVan(i, reizigers) : null;
    const beurt = hal!.jouwBeurt();
    const isJouw = balie !== undefined && beurt?.balie === balie.nummer;
    let bezoek: Baliebezoek = bezoekVan(r, klant, null);
    if (!bezoek.bezoek && staatBij(ik, r.balie!.loket)) {
      bezoek = { bezoek: ik, praat: isJouw && beurt!.praat };
    }
    werkVerder(mens, sec, bezoek, rustig);
    r.balie!.bezet = klant !== null;
    if (klant && isJouw) klant.nog = Math.min(klant.nog, NOG_EVEN_S);
  }

  return {
    alle: alle.map(({ r }) => r),
    aanwezig: () => alle.map(({ r }) => r).filter((r) => r.aanwezig),
    /** Kan er nu een bezoeker bij? */
    trekt: () => was && bezoekers < BEZOEKERS,
    /** De hal is er net: dan mogen er meteen al mensen zitten. */
    isNet: () => net,
    /** Een stoel aan een vrije balie; null als ze allemaal bezet zijn. */
    stoel(nr: number) {
      if (!hal || !isOpen()) return null;
      const bezet = new Set(klanten.values());
      const vrij = hal.balies.map((_, i) => i).filter((i) => !bezet.has(i) && i !== vanJou);
      const zitje = plekken.zitje(nr, GEMEENTE, undefined, (id) => vrij.some((i) => hal.balies[i]!.stoelen.includes(id)));
      if (zitje) klanten.set(nr, vrij.find((i) => hal.balies[i]!.stoelen.includes(zitje.zitje.id))!);
      return zitje;
    },
    /** Zonder inrichting is er niets om op te zitten, en tekenen we er ook niemand. */
    teken: (plek: Plaats) => teken(plek) && (!hal?.binnen(plek) || hal.staatEr()),
    ververs(sec: number, ik: Plaats, reizigers: readonly Reiziger[], beeld: Beeld) {
      if (!hal) return;
      [net, was] = [isOpen() && !was, isOpen()];
      telBezoek(reizigers);
      vanJou = hal.balies.findIndex(({ nummer, loket }) => nummer === hal.jouwBeurt()?.balie || staatBij(ik, loket));
      alle.forEach((mens, i) => {
        const { r } = mens;
        if (!r.aandacht) r.aanwezig = was;
        if (r.aanwezig) doeWerk(mens, i, sec, ik, reizigers);
        beeld.zet(r, sec, teken(r.houding));
      });
    },
  };
}

export type Gemeente = ReturnType<typeof maakGemeente>;
