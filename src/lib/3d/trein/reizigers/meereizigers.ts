import { klem, kortsteDraai, meng, vloeiend } from '@/lib/rekenen/getal';
import { DUUR } from '../../personage/beweging/overgang';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats, Stand } from '../../wereld/typen';
import type { TreinZitplek } from '../loopvlakken';
import type { Spoorbocht, TreinPlek } from '../vorm/spoorbocht';
import type { Binnenkaart } from './binnenkaart';
import { kijkOpzij, type Inzittende } from './figuren';
import { maakPassagier } from './passagier';
import { BEZIG, zitgedrag } from './zitgedrag';

/** Iemand die op het station is ingestapt, op het moment dat de trein wegrijdt. */
export interface Instapper {
  wie: number;
  uiterlijk: Uiterlijk;
  plek: TreinPlek;
  /** Kijkrichting in de trein. */
  hoek: number;
  /** De stoel die iemand op het oog heeft. */
  stoel: TreinPlek | null;
  /** 0 staat, 1 zit. */
  zit: number;
}

interface Mens extends Inzittende {
  plek: Plaats;
  hoek: number;
  weg: Plaats[];
  /** Null is blijven staan, met het gezicht naar `kijkt`. */
  stoel: TreinZitplek | null;
  kijkt: number;
  zit: number;
  snelheid: number;
  wacht: number;
  /** Loopt langs iedereen heen: anders blijven twee mensen in een smal gangpad voor elkaar staan. */
  dringt: boolean;
}

const [LOOP_MS, DRAAI_PER_S, GEDRAAID] = [1.05, 4, 0.1];
/** Zo dicht achter een ander blijf je staan, en zo lang voor je een andere stoel zoekt. */
const [RUIM_M, GEDULD_S] = [0.65, 4];
const DEZELFDE_M = 0.3;
/** Zoveel stoelen probeert iemand voor hij blijft staan. */
const POGINGEN = 4;
/** Een andere verdieping is verder dan het lijkt. */
const TREDE_M = 4;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * TREDE_M;
const inTrein = ({ langs, opzij, hoogte }: TreinPlek): Plaats => ({ x: langs, y: hoogte, z: opzij });
const hoekNaar = (van: Plaats, naar: Plaats) => Math.atan2(naar.x - van.x, van.z - naar.z);

/** Zet iemand in de wereld neer, waar de trein nu is. */
function houd({ plek, stoel, zit, snelheid, hoek, passagier: { houding, nummer } }: Mens, bocht: Spoorbocht, tijd: number) {
  const deel = stoel ? vloeiend(zit) : 0;
  const [langs, opzij] = [meng(plek.x, stoel?.x ?? 0, deel), meng(plek.z, stoel?.z ?? 0, deel)];
  const { gebaar, kijkt } = zitgedrag(
    { stoel: nummer, bezig: BEZIG[nummer % BEZIG.length]!, maat: null, eigen: (nummer * 0.618) % 1 }, tijd,
  );
  const buiten = bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]);
  Object.assign(houding, {
    ...bocht.naarWereld({ langs, opzij, hoogte: plek.y }), hoek: buiten, zit: zit > 0, snelheid,
    gebaar: snelheid > 0 ? 'lopen' : zit === 0 && gebaar === 'zitten' ? 'staan' : gebaar,
    blik: kijkt && zit === 1 ? kijkOpzij(bocht, langs, buiten, opzij) : 0,
  });
}

function draai(mens: Mens, naar: number, sec: number): boolean {
  const over = kortsteDraai(naar - mens.hoek);
  mens.hoek += klem(over, -DRAAI_PER_S * sec, DRAAI_PER_S * sec);
  return Math.abs(over) < GEDRAAID;
}

/** Zoekt een stoel of een plek om te staan, en de weg ernaartoe. */
function maakPlekzoeker({ navigatie, stoelen, neem, geefTerug, staplekken }: Binnenkaart, mensen: readonly Mens[]) {
  function gaNaar(mens: Mens, doel: TreinZitplek | Stand): boolean {
    const stoel = 'gang' in doel ? doel : null;
    const route = navigatie.route(mens.plek, stoel?.gang ?? doel);
    if (!route) return false;
    if (mens.stoel) geefTerug(mens.stoel);
    if (stoel) neem(stoel);
    Object.assign(mens, { stoel, kijkt: doel.hoek, weg: route.slice(1), wacht: 0 });
    return true;
  }

  /** `past` zegt welke stoelen kunnen; `wens` is de stoel die iemand al op het oog had. */
  function gaZitten(mens: Mens, past: (stoel: TreinZitplek) => boolean, wens: Plaats | null = null): boolean {
    const hoeVer = (stoel: TreinZitplek) => (wens && ver(stoel, wens) < DEZELFDE_M ? -1 : ver(stoel.gang, mens.plek));
    const vrij = stoelen().filter(past).sort((a, b) => hoeVer(a) - hoeVer(b)).slice(0, POGINGEN);
    return vrij.some((stoel) => gaNaar(mens, stoel));
  }

  const isVrij = (plek: Plaats, mens: Mens) =>
    mensen.every((ander) => ander === mens || ver(ander.weg.at(-1) ?? ander.plek, plek) > RUIM_M);

  /** Geen stoel: naar een paal, en anders blijft iemand staan waar hij is. */
  const gaStaan = (mens: Mens) =>
    staplekken.filter((plek) => isVrij(plek, mens)).sort((a, b) => ver(a, mens.plek) - ver(b, mens.plek)).slice(0, POGINGEN)
      .some((plek) => gaNaar(mens, plek));

  return { gaZitten, gaStaan };
}

/** Wie er vlak voor je in het gangpad staat. Voor de speler wacht iedereen altijd. */
function inDeWeg(mens: Mens, naar: Plaats, ik: Plaats, mensen: readonly Mens[]): Plaats | undefined {
  const anderen = mens.dringt ? [] : mensen.filter((ander) => ander !== mens && ander.zit === 0).map(({ plek }) => plek);
  return [ik, ...anderen].find((ander) => ver(ander, naar) < RUIM_M && ver(ander, naar) < ver(ander, mens.plek));
}

/** Mensen die niet op een vaste stoel begonnen: ze lopen naar een vrije stoel en gaan zitten, of blijven bij een paal staan. */
export function maakMeereizigers(bocht: Spoorbocht, kaart: Binnenkaart) {
  const mensen: Mens[] = [];
  const zoek = maakPlekzoeker(kaart, mensen);
  /** Stoelen van wie nog bij het station hoort. */
  let vergeven: readonly Plaats[] = [];
  const isVrij = (stoel: TreinZitplek, ik: Plaats) => [ik, ...vergeven].every((plek) => ver(stoel, plek) > RUIM_M / 2);

  function voegToe(nummer: number, uiterlijk: Uiterlijk, begin: Pick<Mens, 'plek' | 'hoek' | 'zit' | 'stoel'>): Mens {
    const mens: Mens = {
      ...begin, passagier: maakPassagier(0, nummer, uiterlijk),
      kijkt: begin.hoek, weg: [], snelheid: 0, wacht: 0, dringt: false, voorrang: true,
      waar: () => ({ langs: mens.plek.x, hoogte: mens.plek.y }),
      houd: (tijd) => houd(mens, bocht, tijd),
    };
    mensen.push(mens);
    mens.houd(0);
    return mens;
  }

  function loop(mens: Mens, sec: number, ik: Plaats) {
    const [doel] = mens.weg as [Plaats];
    const { x, y, z } = mens.plek;
    const weg = Math.hypot(doel.x - x, doel.z - z);
    const deel = weg <= LOOP_MS * sec ? 1 : (LOOP_MS * sec) / weg;
    const naar = { x: meng(x, doel.x, deel), y: meng(y, doel.y, deel), z: meng(z, doel.z, deel) };
    const ander = inDeWeg(mens, naar, ik, mensen);
    if (ander) {
      mens.wacht += sec;
      // Blijft het gangpad dicht, dan is een stoel aan deze kant ook goed.
      const dezeKant = (stoel: TreinZitplek) => (stoel.x - ander.x) * (x - ander.x) > 0 && isVrij(stoel, ik);
      if (mens.wacht > GEDULD_S && !zoek.gaZitten(mens, dezeKant)) [mens.wacht, mens.dringt] = [0, true];
      return;
    }
    if (weg > 0.01) draai(mens, hoekNaar(mens.plek, doel), sec);
    mens.plek = { ...naar, y: kaart.navigatie.vloerBij(naar)?.hoogte(naar.x, naar.z) ?? naar.y };
    [mens.snelheid, mens.wacht] = [LOOP_MS, 0];
    if (deel === 1) mens.weg.shift();
  }

  function leef(mens: Mens, sec: number, ik: Plaats) {
    mens.snelheid = 0;
    // Wie met jou praat, blijft daar even voor staan.
    if (mens.passagier.aandacht()) return void (mens.zit === 0 && draai(mens, hoekNaar(mens.plek, ik), sec));
    if (mens.weg.length > 0) return loop(mens, sec, ik);
    if (mens.zit > 0 || (draai(mens, mens.kijkt, sec) && mens.stoel)) mens.zit = Math.min(1, mens.zit + sec / DUUR.zitten);
  }

  return {
    mensen: mensen as readonly Inzittende[],
    /** Neemt iemand van het station over, precies zoals die daar stond of zat. */
    neemMee({ wie, uiterlijk, plek, hoek, stoel, zit }: Instapper, speler: TreinPlek, anderen: readonly TreinPlek[]): Inzittende {
      vergeven = anderen.map(inTrein);
      const [wens, ik] = [stoel && inTrein(stoel), inTrein(speler)];
      const zitje = zit > 0 && wens ? kaart.stoelen().find((een) => ver(een, wens) < DEZELFDE_M) ?? null : null;
      if (zitje) kaart.neem(zitje);
      const mens = voegToe(wie, uiterlijk, { plek: inTrein(plek), hoek, zit: zitje ? zit : 0, stoel: zitje });
      if (!zitje && !zoek.gaZitten(mens, (een) => isVrij(een, ik), wens)) zoek.gaStaan(mens);
      return mens;
    },
    /** In de spits staan er ook mensen; `plek` is een van de staplekken. */
    zetNeer: (nummer: number, uiterlijk: Uiterlijk, { hoek, ...plek }: Stand) =>
      void voegToe(nummer, uiterlijk, { plek, hoek, zit: 0, stoel: null }),
    ververs(sec: number, ik: TreinPlek) {
      const hier = inTrein(ik);
      for (const mens of mensen) leef(mens, sec, hier);
    },
  };
}

export type Meereizigers = ReturnType<typeof maakMeereizigers>;
