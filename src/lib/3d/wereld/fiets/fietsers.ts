import { FIETSSOORTEN, volgRijroute, type Fietstype, type Rijdbaar, type Routefietser } from '../../fiets';
import type { Werk } from '../../navigatie/werk';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import { maakPadzoeker, type Punt } from '../../spoor/spoorpad';
import type { Houding, Plaats } from '../typen';
import { ligtDeel, volgVal } from '../val';
import { maakFietsersbeeld } from './fietsersbeeld';
import { maakStraatkaart } from './straatkaart';

/** Wie er rondrijden: genoeg om de straat te laten leven, weinig genoeg voor een telefoon. */
const SOORTEN: readonly Fietstype[] = ['stadsfiets', 'moederfiets', 'stadsfiets', 'bakfiets', 'sportfiets', 'stadsfiets'];
export const AANTAL = SOORTEN.length;
/** Hier rijdt een ouder op. */
const GEZIN: readonly Fietstype[] = ['moederfiets', 'bakfiets'];
const WERK_MS = 1.5;
/** Bomen en lantaarns staan er even later dan de straat; pas daarna lezen we waar je kunt rijden. */
const NA_STRAAT_S = 4;
/** Dichterbij verschijnt en verdwijnt niemand. */
const UIT_BEELD_M = 60;
const TUSSEN_M = 6;
/** Wie zo lang niet vooruitkomt, begint ergens anders opnieuw. */
const VAST_S = 15;
/** Lager dan dit ben je bij de treinen en zie je de straat niet. */
const DIEP_M = -3;
/** Zo schuin ligt een omgevallen fiets. */
const OP_ZIJ = 1.25;
const KOUD = [10, 11, 0, 1, 2];

interface Opzet {
  rijdbaar: Rijdbaar;
  straal: number;
  /** Hoe hoog de straat ergens ligt; laat weg als alles vlak is. */
  grond?: Straathoogte;
  ligt: () => boolean;
  /** Weinig beweging: dan rijdt er niemand rond. */
  rustig: boolean;
  toeval?: () => number;
}

interface Omgeving {
  /** De mensen op straat. */
  mensen: readonly Houding[];
  oog: Plaats;
}

interface Rijder {
  rit: Routefietser;
  eind: Punt;
  verst: number;
  stil: number;
  houding: Houding | null;
}

function maakMensen(toeval: () => number) {
  const koud = KOUD.includes(new Date().getMonth());
  return SOORTEN.map((soort) => {
    const uiterlijk = willekeurigUiterlijk(toeval, { koud, leeftijd: !GEZIN.includes(soort) && toeval() < 0.3 ? 'tiener' : 'volwassen' });
    Object.assign(uiterlijk.accessoires, { koffer: null, stok: false, inHand: 'niets' });
    return { soort, uiterlijk };
  });
}

/** Zoekt per beeld een paar milliseconden verder naar een weg voor de volgende fietser. */
function maakWegzoeker(begin: (ik: Plaats) => Werk<Punt[] | null> | null) {
  let zoekt: Werk<Punt[] | null> | null = null;
  return (ik: Plaats): Punt[] | null => {
    zoekt ??= begin(ik);
    const tot = performance.now() + WERK_MS;
    while (zoekt && performance.now() < tot) {
      const stap = zoekt.next();
      if (!stap.done) continue;
      zoekt = null;
      return stap.value;
    }
    return null;
  };
}

/** Andere fietsers in de buurt: ze rijden dwars door de wijk, houden rechts en stoppen voor jou en voor voetgangers. */
export function maakFietsers({ rijdbaar, straal, grond = () => 0, ligt, rustig, toeval = Math.random }: Opzet) {
  const kaart = maakStraatkaart(rijdbaar, straal, grond);
  const { straat } = kaart;
  const beeld = maakFietsersbeeld(maakMensen(toeval));
  const rijders: Rijder[] = [];
  let wacht = NA_STRAAT_S;
  const ver = (a: Pick<Plaats, 'x' | 'z'>, b: Pick<Plaats, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);

  // Aan het eind wacht iemand: niet waar jij het ziet, en niet waar een ander al staat.
  const zoekWeg = maakWegzoeker((ik) => kaart.rit(toeval, ik, ([x, z]) => ver({ x, z }, ik) > UIT_BEELD_M
    && rijders.every(({ eind }) => Math.hypot(eind[0] - x, eind[1] - z) > TUSSEN_M)));
  function nieuweRit(ik: Plaats, plek: number): Rijder | null {
    const route = zoekWeg(ik);
    if (!route) return null;
    const { basis } = FIETSSOORTEN[SOORTEN[plek]!];
    const [begin, tempo] = [3 + toeval() * route.length * 0.5, 3.8 + toeval() * 1.4];
    const { x, z } = maakPadzoeker(route)(begin);
    const rit = volgRijroute(route, { begin, tempo, basis, hoogte: grond(x, z) });
    const hier = rit.stand();
    const vrij = straat(hier) && ver(hier, ik) > UIT_BEELD_M && rijders.every((ander) => ver(ander.rit.stand(), hier) > TUSSEN_M);
    return vrij ? { rit, eind: route.at(-1)!, verst: rit.langs(), stil: 0, houding: null } : null;
  }

  function rijd(rijder: Rijder, sec: number, ik: Houding, mensen: readonly Houding[]) {
    const anderen = rijders.filter((ander) => ander !== rijder).map(({ rit }) => rit.alsWeggebruiker());
    const lopers = mensen.map((mens) => ({ plek: mens, soort: 'voetganger' as const }));
    const speler = { plek: ik, hoek: ik.hoek, snelheid: ik.snelheid, soort: 'speler' as const };
    rijder.rit.ververs(sec, straat, [speler, ...anderen, ...lopers]);
    const verder = rijder.rit.langs() > rijder.verst + 0.5;
    [rijder.stil, rijder.verst] = verder ? [0, rijder.rit.langs()] : [rijder.stil + sec, rijder.verst];
  }

  return {
    groep: beeld.groep,
    zetLicht: beeld.zetLicht,
    /** Fietser `i` zoals je hem hoort; `null` als hij er niet is of klaar is met zijn rit. */
    rijdend(i: number) {
      const rit = rijders[i]?.rit;
      return rit && beeld.groep.visible && !rit.klaar() ? rit.stand() : null;
    },
    mensen: () => rijders.flatMap(({ houding }) => (houding ? [{ houding }] : [])),
    ververs(sec: number, ik: Houding, { mensen, oog }: Omgeving) {
      beeld.groep.visible = ik.y - grond(ik.x, ik.z) > DIEP_M;
      if (rustig || !ligt() || (wacht -= sec) > 0 || !kaart.werk(WERK_MS) || !beeld.groep.visible) return;
      // Hooguit één nieuwe rit per keer, en in hapjes: een weg zoeken kost tijd.
      const weg = rijders.findIndex(({ rit, stil }) => (rit.klaar() || stil > VAST_S) && ver(rit.stand(), ik) > UIT_BEELD_M);
      const plek = weg >= 0 ? weg : rijders.length;
      const nieuw = plek < AANTAL ? nieuweRit(ik, plek) : null;
      if (nieuw) rijders[plek] = nieuw;
      const opStraat = mensen.filter(({ x, y, z }) => Math.abs(y - grond(x, z)) < 1);
      rijders.forEach((rijder, i) => {
        const val = rijder.houding?.val;
        const gevallen = val && volgVal(val, sec) ? val : undefined;
        const klaar = rijder.rit.klaar() || gevallen !== undefined;
        // Ook wie klaar is, gaat opzij als er een bus op zijn plek komt.
        if (!klaar || !straat(rijder.rit.stand())) rijd(rijder, sec, ik, opStraat);
        // Aan het eind van de rit wacht iemand met een voet aan de grond, tot je uit de buurt bent.
        const stand = rijder.rit.stand();
        const ligt = gevallen ? { helling: OP_ZIJ * ligtDeel(gevallen.sinds) } : {};
        rijder.houding = beeld.zet(i, klaar ? { ...stand, snelheid: 0, ...ligt } : stand, rijder.houding ? sec : 0);
        rijder.houding.val = gevallen;
      });
      beeld.klaar(oog, rijders.length);
    },
    opruimen: beeld.opruimen,
  };
}

export type Fietsers = ReturnType<typeof maakFietsers>;
