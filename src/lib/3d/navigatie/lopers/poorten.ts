import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { isSmalPoortje } from '../rolstoel/rolstoel';
import { opzij, poortmaat, voorbij, type Poortmaat } from '../vloeren/poort';
import type { Drukte } from './drukte';
import type { Loper, Voortgang } from './loper';
import { isSchacht } from './liftrit';
import { draaiNaar, loopNaar } from './lopen';

/** Zo ver vooruit kies je een poortje, en zo ver opzij wil je er een ander nemen. */
const KIJK_M = 4;
const KIJKSTAP_M = 0.2;
const NAAST_M = 4;
const ZELFDE_RIJ_M = 0.5;
/** Zo ver voor de ingang wacht je tot hij opengaat, en zo ver erachter sta je niemand meer in de weg. */
const VOOR_M = 0.45;
const NA_M = 0.4;
const BIJ_M = 0.25;
/** Staan er mensen in de weg, dan steek je na een paar seconden je arm uit naar de lezer. */
const REIK_M = 0.7;
const REIK_SEC = 4;
/** In de rij: afstand tot wie voor je staat. Bij een poortje voor twee kanten blijft er plek over voor wie eruit komt. */
const RIJ_M = 0.75;
const RUIMTE_M = 0.9;
const LANGSTE_RIJ = 16;
/** Komt de rij tot in een lift, dan staat de rest naast het midden: opzij, en hoeveel plekken naar achteren. */
const NAAST_RIJ = [[0.85, 0], [-0.85, 0], [0.85, 1], [-0.85, 1]] as const;
/** Wie voor je staat telt als zoveel meter omlopen, en iemand van de andere kant als meer. */
const WACHT_M = 2.5;
const TEGEN_M = 4;
const OPNIEUW_SEC = 20;
/** Staat iemand niet meer in de wereld, dan schuift de rij na zo lang door. */
const WEG_SEC = 1;
const PARDON_SEC = 2;
/** Schiet je zo lang niet op en ben je nog zo ver van je plek in de rij, dan staat er iets tussen. */
const [KLEM_SEC, KLEM_M] = [5, 1.5];

/** Iemand in de rij voor een poortje; de voorste is aan de beurt. */
interface Beurt {
  loper: Loper;
  /** 1 met de looprichting mee, -1 ertegenin; dat laatste kan alleen als hij twee kanten op werkt. */
  kant: 1 | -1;
  /** Seconden niets meer gehoord, volgens wie erachter staat. */
  weg: number;
}

interface Poort {
  vloer: Vloer;
  maat: Poortmaat;
  rij: Beurt[];
}

export interface Poortgang {
  poort: Poort;
  beurt: Beurt;
  fase: 'rij' | 'open' | 'door';
  route: readonly Plaats[];
  gewacht: number;
  /** Zoveel plekken lang kan de rij recht naar achteren staan, tot aan een muur of een lift. */
  lengte: number;
}

export interface Poorten {
  /** Regelt alles rond een poortje op de route. Null betekent: loop gewoon verder. */
  loop: (navigatie: Navigatie, loper: Loper, sec: number, drukte?: Drukte) => Voortgang | null;
}

/** Wat er bij een poortje moet gebeuren: kaart ervoor, piep, scherm en deurtjes. */
export type Bijpoort = (poort: Vloer, loper: Loper) => void;

const plekBij = ({ x, z, rx, rz }: Poortmaat, verder: number, y: number): Plaats => ({ x: x + rx * verder, y, z: z + rz * verder });
const erin = (maat: Poortmaat, plek: Plaats, rek = 0) =>
  Math.abs(voorbij(maat, plek)) < maat.diep + rek && Math.abs(opzij(maat, plek)) < maat.breed + rek;
const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** De route vanaf waar je net het poortje uit bent. Precies dat punt: vanaf een andere plek loop je zo tegen een paal. */
function naPoort(maat: Poortmaat, kant: 1 | -1, route: readonly Plaats[]): Plaats[] {
  const eruit = maat.diep + NA_M;
  const na = route.findIndex((punt, i) => i > 0 && voorbij(maat, punt) * kant >= eruit);
  if (na < 0) {
    // Vlak achter het poortje de hoek om, of je bent er al.
    const buiten = route.findIndex((punt, i) => i > 0 && voorbij(maat, punt) * kant >= maat.diep);
    return route.slice(buiten < 0 ? -1 : buiten);
  }
  const [van, naar] = [route[na - 1]!, route[na]!];
  const [a, b] = [voorbij(maat, van) * kant, voorbij(maat, naar) * kant];
  const t = b > a ? Math.max(0, (eruit - a) / (b - a)) : 1;
  return [{ x: van.x + (naar.x - van.x) * t, y: van.y + (naar.y - van.y) * t, z: van.z + (naar.z - van.z) * t }, ...route.slice(na)];
}

/** Gaat de route zelf door dit poortje, of loop je er alleen vlak langs? Van de route geduwd snijdt je lijn soms een hoek ervan af. */
function gaatErdoor(maat: Poortmaat, { route, volgende }: Loper): boolean {
  if (erin(maat, route.at(-1)!)) return true;
  return route.slice(volgende).some((naar, i) => {
    const van = route[volgende + i - 1] ?? naar;
    const [a, b] = [voorbij(maat, van), voorbij(maat, naar)];
    if (a * b > 0 || a === b) return false;
    const [links, rechts] = [opzij(maat, van), opzij(maat, naar)];
    return Math.abs(links + ((rechts - links) * a) / (a - b)) < maat.breed;
  });
}

/** Het eerste poortje op de route, en hoe de route daarna verdergaat. */
function volgendePoort(poorten: readonly Poort[], loper: Loper): { poort: Poort; kant: 1 | -1; rest: Plaats[] } | null {
  const { plek, route, volgende } = loper;
  const dichtbij = poorten.filter(({ maat, vloer }) =>
    ver(plek, { ...maat, y: 0 }) < KIJK_M + maat.diep && Math.abs(vloer.hoogte(maat.x, maat.z) - plek.y) < 1.5 && !erin(maat, plek)
    && gaatErdoor(maat, loper));
  let [van, over] = [plek, KIJK_M];
  for (let i = volgende; dichtbij.length > 0 && i < route.length && over > 0; i++) {
    const naar = route[i]!;
    const lang = ver(van, naar);
    for (let m = 0; m <= Math.min(lang, over); m += KIJKSTAP_M) {
      const hier = { x: van.x + ((naar.x - van.x) * m) / (lang || 1), y: van.y, z: van.z + ((naar.z - van.z) * m) / (lang || 1) };
      const poort = dichtbij.find(({ maat }) => erin(maat, hier));
      if (!poort) continue;
      // De kant volgt uit de route: op weg erheen loop je er soms eerst langs.
      const kant = voorbij(poort.maat, van) < voorbij(poort.maat, naar) ? 1 : -1;
      // Nog naast het poortje? Loop dan eerst de route af tot je ervoor staat; rechtdoor zit er glas tussen.
      if (voorbij(poort.maat, plek) * kant > -poort.maat.diep) return null;
      return { poort, kant, rest: naPoort(poort.maat, kant, route.slice(i - 1)) };
    }
    [van, over] = [naar, over - lang];
  }
  return null;
}

const magDoor = ({ vloer }: Poort, richting: Poortmaat, { rx, rz }: Poortmaat, kant: number) => {
  const mee = (richting.rx * rx + richting.rz * rz) * kant;
  return vloer.poort?.beide ? Math.abs(mee) > 0.99 : mee > 0.99;
};

/** Het poortje in dezelfde rij waar je het snelst doorheen bent. */
function kiesPoort(poorten: readonly Poort[], eigen: Poort, kant: 1 | -1, plek: Plaats): { poort: Poort; kant: 1 | -1 } {
  const wissel = (ander: Poort) => (ander.maat.rx * eigen.maat.rx + ander.maat.rz * eigen.maat.rz > 0 ? kant : -kant) as 1 | -1;
  const kosten = (een: Poort) => een.rij.reduce((som, wie) => som + (wie.kant === wissel(een) ? WACHT_M : TEGEN_M), 0)
    + ver(plek, plekBij(een.maat, -wissel(een) * (een.maat.diep + VOOR_M), 0));
  const kansen = poorten.filter((een) => magDoor(een, een.maat, eigen.maat, kant)
    && Math.abs(voorbij(eigen.maat, een.maat)) < ZELFDE_RIJ_M && Math.abs(opzij(eigen.maat, een.maat)) < NAAST_M
    && Math.abs(een.vloer.hoogte(een.maat.x, een.maat.z) - plek.y) < 1.5);
  const beste = kansen.reduce((a, b) => (kosten(b) < kosten(a) - 0.01 ? b : a), eigen);
  return { poort: beste, kant: wissel(beste) };
}

/** Sluit aan bij een poortje en legt de route daardoorheen. */
function sluitAan(navigatie: Navigatie, poorten: readonly Poort[], loper: Loper): Poortgang | null {
  const gevonden = volgendePoort(poorten, loper);
  if (!gevonden || (gevonden.kant < 0 && !gevonden.poort.vloer.poort?.beide)) return null;
  const { poort: eigen, kant: vooruit, rest } = gevonden;
  const kansen = loper.wensen?.rolstoel ? poorten.filter(({ vloer }) => !isSmalPoortje(vloer)) : poorten;
  const { poort, kant } = kiesPoort(kansen, eigen, vooruit, loper.plek);
  // Eerst recht het poortje uit, dan pas naar opzij: anders snij je de hoek van het kastje ernaast af.
  loper.route = [plekBij(poort.maat, kant * (poort.maat.diep + NA_M), loper.plek.y), ...rest];
  Object.assign(loper, { volgende: 1, stil: 0, terug: false });
  const beurt: Beurt = { loper, kant, weg: 0 };
  poort.rij.push(beurt);
  return { poort, beurt, fase: 'rij', route: loper.route, gewacht: 0, lengte: rijlengte(navigatie, poort, kant, loper.plek.y) };
}

function verlaat({ poort, beurt }: Poortgang) {
  const plek = poort.rij.indexOf(beurt);
  if (plek >= 0) poort.rij.splice(plek, 1);
}

/** Je plek in de rij. Wie verdwenen is, zonder het te zeggen, valt eruit. */
function plekInRij({ poort: { rij }, beurt }: Poortgang, sec: number): number {
  beurt.weg = 0;
  const voor = rij[rij.indexOf(beurt) - 1];
  if (voor && (voor.weg += sec) > WEG_SEC) rij.splice(rij.indexOf(voor), 1);
  return rij.indexOf(beurt);
}

const vrij = (navigatie: Navigatie, plek: Plaats) => {
  const vloer = navigatie.vloerBij(plek);
  return vloer !== null && !isSchacht(vloer);
};

const inRij = (maat: Poortmaat, kant: 1 | -1, y: number, ruimte = 0): Plaats => plekBij(maat, -kant * (maat.diep + VOOR_M + ruimte), y);

/** Hoeveel mensen er achter elkaar kunnen staan. Verder naar achteren sta je achter een muur, en daar kom je niet recht meer vandaan. */
function rijlengte(navigatie: Navigatie, { maat, vloer: { poort } }: Poort, kant: 1 | -1, y: number): number {
  const ruimte = poort?.beide ? RUIMTE_M : 0;
  let hier = inRij(maat, kant, y);
  for (let nummer = 0; nummer < LANGSTE_RIJ; nummer++) {
    const plek = inRij(maat, kant, y, ruimte + nummer * RIJ_M);
    hier = navigatie.stap(hier, plek.x - hier.x, plek.z - hier.z);
    if (ver(hier, plek) > BIJ_M || !vrij(navigatie, hier)) return nummer;
  }
  return LANGSTE_RIJ;
}

function wachtplek(navigatie: Navigatie, { poort: { maat, vloer, rij }, beurt: { kant }, lengte }: Poortgang, welke: number, y: number) {
  const voor = rij.slice(0, welke).filter((wie) => wie.kant === kant).length;
  const ruimte = welke > 0 && vloer.poort?.beide ? RUIMTE_M : 0;
  if (voor < Math.max(1, lengte)) return inRij(maat, kant, y, ruimte + voor * RIJ_M);
  const ernaast = NAAST_RIJ.map(([opzij, terug]) => {
    const { x, z } = plekBij(maat, -kant * (maat.diep + VOOR_M + terug * RIJ_M), y);
    return { x: x - maat.rz * opzij, y, z: z + maat.rx * opzij };
  }).filter((plek) => vrij(navigatie, plek));
  return ernaast[(voor - lengte) % ernaast.length] ?? inRij(maat, kant, y, ruimte);
}

function staStil(loper: Loper, doel: Plaats, sec: number) {
  [loper.vx, loper.vz, loper.stil] = [0, 0, 0];
  loper.hoek = draaiNaar(loper.hoek, Math.atan2(doel.x - loper.plek.x, loper.plek.z - doel.z), 3 * sec);
}

/** Voor wie geen poortje nodig heeft kost dit alleen een blik op de afstand. */
export function maakPoorten(vloeren: readonly Vloer[], gaDoor: Bijpoort, isDoor?: Bijpoort): Poorten {
  const poorten: Poort[] = vloeren.filter(({ poort }) => poort).map((vloer) => ({ vloer, maat: poortmaat(vloer), rij: [] }));

  function wacht(navigatie: Navigatie, loper: Loper, gang: Poortgang, sec: number, drukte?: Drukte): Voortgang | null {
    const { poort, beurt } = gang;
    const welke = plekInRij(gang, sec);
    const doel = wachtplek(navigatie, gang, welke, loper.plek.y);
    const erdoor = plekBij(poort.maat, beurt.kant * poort.maat.diep, loper.plek.y);
    if (loper.stil > KLEM_SEC && ver(loper.plek, doel) > KLEM_M) {
      // Hier kom je niet recht meer naartoe: uit de rij, en eromheen lopen.
      verlaat(gang);
      loper.poort = null;
      return null;
    }
    const ruimte = loper.stil > PARDON_SEC ? undefined : drukte;
    if (ver(loper.plek, doel) > BIJ_M) loopNaar(navigatie, loper, doel, sec, { drukte: ruimte, stop: true });
    else staStil(loper, erdoor, sec);
    if (welke > 0) return 'onderweg';
    if (gang.fase === 'rij' && ver(loper.plek, doel) <= (gang.gewacht > REIK_SEC ? REIK_M : BIJ_M)) {
      gang.fase = 'open';
      gaDoor(poort.vloer, loper);
    }
    if (gang.fase === 'open' && (poort.vloer.open?.() ?? true)) gang.fase = 'door';
    // Gaat hij niet open, dan is er iets met de kaart of het poortje: laat de rij niet staan.
    gang.gewacht += sec;
    if (gang.gewacht < OPNIEUW_SEC) return 'onderweg';
    verlaat(gang);
    loper.poort = null;
    return 'vast';
  }

  function door(navigatie: Navigatie, loper: Loper, gang: Poortgang, sec: number): Voortgang {
    const { poort, beurt } = gang;
    beurt.weg = 0;
    const { maat, vloer } = poort;
    const ver = voorbij(maat, loper.plek) * beurt.kant;
    // Ging hij dicht voor je er was, dan houd je je kaart er nog een keer voor.
    if (ver < -maat.diep && vloer.open?.() === false) gang.fase = 'rij';
    // Duwt de drukte je opzij, dan ga je eerst weer recht voor de opening staan: anders loop je het poortje ernaast in.
    const isNaast = ver < maat.diep && Math.abs(opzij(maat, loper.plek)) > (ver < -maat.diep ? BIJ_M : maat.breed);
    const doel = isNaast ? inRij(maat, beurt.kant, loper.plek.y) : plekBij(maat, beurt.kant * (maat.diep + NA_M), loper.plek.y);
    loopNaar(navigatie, loper, doel, sec, { stop: false });
    if (voorbij(maat, loper.plek) * beurt.kant < maat.diep + NA_M / 2) return 'onderweg';
    verlaat(gang);
    [loper.poort, loper.stil] = [null, 0];
    isDoor?.(vloer, loper);
    return 'onderweg';
  }

  return {
    loop(navigatie, loper, sec, drukte) {
      if (loper.poort && loper.poort.route !== loper.route) {
        // Iemand kreeg onderweg een ander doel.
        verlaat(loper.poort);
        loper.poort = null;
      }
      loper.poort ??= sluitAan(navigatie, poorten, loper);
      const gang = loper.poort;
      if (!gang) return null;
      return gang.fase === 'door' ? door(navigatie, loper, gang, sec) : wacht(navigatie, loper, gang, sec, drukte);
    },
  };
}
