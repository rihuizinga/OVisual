import { spoorstroken, straatStukken, type RustigeNavigatie, type Straatkaart, type Straatstuk } from '../../navigatie';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { maakVerdeler } from '../../navigatie/werk';
import type { Speler } from '../speler';
import type { Loopwensen, Plaats, Vloer } from '../typen';
import { zoekPlekRond } from './landing';
import { maakOmstraat, ROND_M } from './omstraat';
import type { Gebied } from './panden';
import { maakStadskaart } from './stadskaart';
import { zoekUitweg } from './uitweg';
import { maakVerreWeg, type Tocht } from './verreweg';

/** Binnen dit vierkant ligt de straat er altijd. */
const THUIS_M = 170;
/** Tot zo ver van het midden van de gelegde straat zoeken we een weg; daarbuiten is misschien nog niet alles er. */
const ZOEK_M = ROND_M - 30;
/** Zo dicht bij de rand van de kaart zeggen we dat hij hier ophoudt. */
const RAND_M = 30;
/** Zo dicht bij een plek waar je niet weg kon, land je niet nog eens. */
const GESTRAND_M = 15;
/** Hoger vlieg je zo hard dat straat leggen voor niets is. */
const LAAG_M = 60;

interface Opzet {
  kaart: Straatkaart;
  /** De straat rond het station. */
  vloeren: readonly Vloer[];
  navigatie: RustigeNavigatie;
  zoekWeg: RustigeNavigatie['vraagRoute'];
  begin: Plaats;
  /** Hierheen zoeken we de weg alvast. */
  doelen: readonly Plaats[];
  gebied: Gebied;
  /** Hoe hoog de stoep ergens ligt. */
  grond: Straathoogte;
}

/** Is de weg naar een plek er al? Null: die plek staat niet op de kaart. */
export type Wegstand = 'klaar' | 'bezig' | null;

const thuis = ({ x, z }: Pick<Plaats, 'x' | 'z'>) => Math.max(Math.abs(x), Math.abs(z)) < THUIS_M;

/** Hoeveel meter het nog is tot de rand van de kaart; negatief is erbuiten. */
const totRand = ({ x, z }: Pick<Plaats, 'x' | 'z'>, [x1, z1, x2, z2]: Gebied) => Math.min(x - x1, z - z1, x2 - x, z2 - z);

/** Sta je op een los stukje stoep, dan eerst over een paadje naar de dichtstbijzijnde straat die wel verder gaat. */
function maakUitweg(
  { kaart, navigatie, zoekWeg, grond }: Pick<Opzet, 'kaart' | 'navigatie' | 'zoekWeg' | 'grond'>, zitVast: (plek: Punt) => boolean,
  zoek: ReturnType<typeof maakVerreWeg>,
) {
  return async (van: Plaats, naar: Plaats, wensen: Loopwensen): Promise<Tocht | null> => {
    const uitweg = zoekUitweg(kaart, van, ([x, z]) => zitVast([x, z]) && navigatie.vloerBij({ x, y: grond(x, z), z }) !== null, grond);
    if (!uitweg) return null;
    navigatie.voegToe({ vloeren: [uitweg.vloer] });
    const [eerst, verder] = [await zoekWeg(van, uitweg.eind, wensen), await zoek(uitweg.eind, naar, wensen)];
    return eerst && verder && { ...verder, route: [...eerst, ...verder.route] };
  };
}

/** Alles voorbij het station: de straat die met je meekomt, en de weg naar plekken die nog niet geladen zijn. */
export function maakStad(opzet: Opzet) {
  const { kaart, vloeren, navigatie, zoekWeg, begin, doelen, gebied, grond } = opzet;
  const lezen = straatStukken(kaart);
  let [gelezen, klaar] = [false, false];
  const [stukken, gestrand]: [Straatstuk[], Plaats[]] = [[], []];
  const omstraat = maakOmstraat(navigatie, stukken);
  const overzicht = maakStadskaart({ gebied, vloeren, stukken, spoor: spoorstroken(kaart), begin });
  const langsUitweg = maakUitweg(opzet, (plek) => overzicht.zitVast(plek) === true, (...tocht) => zoek(...tocht));
  const wachtend: (() => void)[] = [];
  const verdeel = maakVerdeler();
  /** Zit deze plek met straat vast aan het station? Zolang we dat niet weten: ja. */
  const zitVast = ({ x, z }: Pick<Plaats, 'x' | 'z'>) => overzicht.zitVast([x, z]) !== false
    && gestrand.every((plek) => Math.hypot(plek.x - x, plek.z - z) > GESTRAND_M);
  const landing = zoekPlekRond(navigatie, zitVast, grond);
  const zoek = maakVerreWeg({
    zoekWeg, overzicht, vloerBij: navigatie.vloerBij, begin, thuis, grond,
    ligt: () => new Promise((klaar) => wachtend.push(klaar)),
    bereikbaar: (plek) => thuis(plek) || omstraat.ver(plek) < ZOEK_M,
  });

  /** Meet wat er vastzit en loopt de wegen naar bekende plekken na: de eerste keer duurt dat seconden, daarna bijna niets. */
  async function warmOp() {
    await overzicht.meetVast([begin.x, begin.z]);
    for (const doel of doelen) await zoek(begin, doel, { metKaart: true });
    klaar = true;
  }

  /** Leest de kaart in hapjes; geeft waar zodra dat klaar is. */
  function lees(ms: number): boolean {
    const tot = performance.now() + ms;
    while (!gelezen && performance.now() < tot) {
      const { done, value } = lezen.next();
      if (!done) continue;
      gelezen = true;
      for (const stuk of value) stukken.push(stuk);
      void warmOp();
    }
    return gelezen;
  }

  async function zoekTocht(van: Plaats, naar: Plaats, wens?: Loopwensen): Promise<Tocht | null> {
    const wensen = { ...wens, overGrond: true as const };
    const tocht = await zoek(van, naar, wensen);
    if (tocht) return tocht;
    // Onderweg bleek misschien waar je niet door kunt; met wat we nu weten, kan deze plek toch los liggen.
    if (overzicht.zitVast([van.x, van.z]) !== false) await overzicht.meetVast([begin.x, begin.z]);
    if (overzicht.zitVast([van.x, van.z]) === false) return langsUitweg(van, naar, wensen);
    // Ligt het aan het doel, of kun je hier nergens heen? Een hek staat niet op de grove kaart.
    if (!(await zoek(van, begin, wensen))) gestrand.push(van);
    return null;
  }

  return {
    zoekTocht,
    zitVast,
    landing: (plek: Plaats) => (thuis(plek) ? null : landing(plek)),
    /** Liggen er echte straten onder deze plek? */
    straatOnder: ({ x, z }: Plaats) => overzicht.erin([x, z]),
    bijRand: (plek: Plaats) => totRand(plek, overzicht.gebied()) < RAND_M,
    /** Klaar pas na het opwarmen: dan is een weg erheen er meteen. */
    weg: (plek: Pick<Plaats, 'x' | 'z'>): Wegstand => (totRand(plek, overzicht.gebied()) > 0 ? (klaar ? 'klaar' : 'bezig') : null),
    /** Zet er een stuk stad bij, of haalt het met null weer weg. */
    breidUit: overzicht.breidUit,
    /** Elk beeld, behalve terwijl er een weg gezocht wordt. */
    ververs(wie: Pick<Speler, 'stand' | 'bezig'>, ms: number) {
      if (!lees(ms)) return;
      const ik = wie.stand();
      const laag = wie.bezig() !== 'vliegen' || ik.y < LAAG_M;
      verdeel([(over) => void (laag && omstraat.werk(ik, over)), (over) => overzicht.werk(over, klaar)], ms);
      if (omstraat.klaar()) for (const klaar of wachtend.splice(0)) klaar();
    },
  };
}

export type Stad = ReturnType<typeof maakStad>;
