import type { Houding, Plaats } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import { randVan } from '../plek/neergezet';
import { kiesKleur, kiesSoort } from '../plek/wagenpark';
import type { Autogrond } from '../rijden/ondergrond';
import type { Geparkeerd } from '../typen';
import { maakKeuring, type Keurmeester } from './keuring';
import { steektOver } from './oversteek';
import type { Padstuk } from './pad';
import { plekIn, type Rijnet } from './rijnet';
import { totRood, type Stopstrepen } from './stoplicht';
import { maakVoorrang, type Voorrang } from './voorrang';
import { maakWagen, type Wagen } from './wagen';
import { HARD_MS2, remsnelheid, snelheidVoor, type Mens, type Voertuig } from './zicht';

/** Hier komt een auto op straat, en verder weg rijdt niemand. */
const [KOMT_MIN_M, KOMT_MAX_M, WEG_M] = [70, 140, 165];
/** Zo dichtbij zie je hem ook om een hoek; verder weg alleen als je die kant op kijkt. */
const DICHTBIJ_M = 45;
/** Bij aankomst mogen auto's ook dichterbij beginnen, zoveel pogingen lang. */
const EERSTE_POGINGEN = 200;
const KIJKHOEK = Math.cos((55 * Math.PI) / 180);
/** Zo veel weg heeft een auto altijd voor zich liggen. */
const VOORUIT_M = 60;
/** Hier stopt hij voor een kruising of oversteek, en zo veel ruimte moet er na een kruising zijn. */
const [STREEP_M, NA_KRUISING_M] = [1.2, 2.5];
/** Zo lang wacht hij op een bus die ook wacht, en na zo lang stilstaan gaat hij weg als jij het niet ziet. */
const [ONGEDULD_S, VAST_S] = [8, 25];
/** Zo lang sta je voor hem voordat hij toetert. */
const TOETER_S = 5;
const TUSSEN_M = 14;
const STAP_S = 0.1;
/** Een strook die zo kort is, hoort bij een kruising. */
const KORT_M = 20;
/** Zo lang moet een strook zijn om er met een hele auto op te wachten. */
const WACHT_M = 7;
const KEREN = -0.75;

export interface Kijk extends Plaats {
  /** Waar de camera heen kijkt, plat en met lengte 1. */
  naar: readonly [number, number];
}

export interface Verkeersopzet {
  net: Rijnet;
  grond: Autogrond;
  /** Hoogte van het wegdek waar de kaart niets weet. */
  anders: (x: number, z: number) => number;
  isOversteek: (x: number, z: number) => boolean;
  /** Iedereen op straat: jij, voetgangers en fietsers. */
  mensen: () => readonly Mens[];
  /** Bussen, trams en de auto's die jij verplaatste. */
  voertuigen: () => readonly Voertuig[];
  toeter: (plek: Plaats) => void;
  toeval?: () => number;
  /** Stoplichten per strook; leeg als we ze niet kennen. */
  strepen?: Stopstrepen;
}

/** Kom je zo binnen een paar meter weer terug op de andere weghelft? Dan keer je om, en sta je tegen je eigen file aan. */
function keertOm(vanaf: number, naar: number, net: Rijnet, { verder }: Keurmeester): boolean {
  const { punten, lengte } = net.stroken[naar]!;
  if (Math.cos(plekIn(punten, 0).hoek - vanaf) < KEREN) return true;
  return lengte < KORT_M && verder(naar).every((volgende) => Math.cos(plekIn(net.stroken[volgende]!.punten, 0).hoek - vanaf) < KEREN);
}

/** Verlengt de route, en kiest op elke kruising een kant. */
function kiesVerder({ pad, langs }: Wagen, net: Rijnet, keuring: Keurmeester, toeval: () => number) {
  const { verder } = keuring;
  while (pad.eind() - langs() < VOORUIT_M) {
    const hier = pad.stukken().at(-1)!.stuk.naar;
    const open = verder(hier);
    // Liever niet een straat in die verderop dicht is.
    const vanaf = pad.plekOp(Math.max(pad.stukken()[0]!.van, pad.eind() - KORT_M * 1.5)).hoek;
    const goed = open.filter((naar) => verder(naar).length > 0 && !keertOm(vanaf, naar, net, keuring));
    const uit = goed.length > 0 ? goed : open;
    if (uit.length === 0) return;
    const naar = uit[Math.floor(toeval() * uit.length)]!;
    pad.voeg(net.bocht(hier, naar));
    pad.voeg(net.stroken[naar]!);
  }
}

/** Is er na de kruising plek? Anders blijft hij erop staan en kan niemand door. */
function naKruisingVrij(wagen: Wagen, tot: number, anderen: readonly Wagen[]): boolean {
  const naar = wagen.pad.stukOp(tot + 0.1).stuk;
  return !anderen.some((ander) => {
    if (ander === wagen || ander.snelheid() > 1.5) return false;
    const stuk = ander.pad.stukken().find((een) => een.stuk.id === naar.id);
    const achter = ander.langs() - ander.lang;
    return stuk !== undefined && achter > stuk.van - ander.lang && achter - stuk.van < wagen.lang + NA_KRUISING_M;
  });
}

/** De bochten van één kruising: is de strook ertussen te kort om op te wachten, dan hoort de volgende bocht erbij. */
function kruising(stukken: readonly Padstuk[], i: number): Padstuk[] {
  const uit = [stukken[i]!];
  for (let j = i; (stukken[j + 1]?.stuk.lengte ?? Infinity) < WACHT_M && stukken[j + 2]; j += 2) uit.push(stukken[j + 2]!);
  return uit;
}

/** Rijdt er op deze strook nog iemand voor hem, dan is hij nog niet aan de beurt op de kruising. */
const isVoorop = (wagen: Wagen, strook: string, van: number, anderen: readonly Wagen[]) => !anderen.some((ander) => {
  if (ander === wagen) return false;
  const daar = ander.pad.stukken().find(({ stuk, tot }) => stuk.id === strook && tot >= ander.langs());
  return daar !== undefined && ander.langs() > daar.van && ander.langs() - daar.van > wagen.langs() - van;
});

/** Hoe hard hij mag door de weg zelf: bochten, kruisingen en oversteken. */
function snelheidOpWeg(
  wagen: Wagen, voorrang: Voorrang, { keur }: Keurmeester, mensen: readonly Mens[], anderen: readonly Wagen[],
  strepen: Stopstrepen,
): number {
  const langs = wagen.langs();
  const zicht = 8 + wagen.snelheid() * 2.5;
  let top = Infinity;
  const stukken = wagen.pad.stukken();
  for (const [i, { stuk, van, tot }] of stukken.entries()) {
    if (tot < langs - wagen.lang - 1) continue;
    if (van - langs > zicht) break;
    top = Math.min(top, remsnelheid(van - langs, stuk.top));
    const eerder = stukken[i - 1];
    const rood = stuk.bocht ? null : totRood(strepen(stuk.id), langs - van, wagen.snelheid());
    if (rood !== null && rood <= zicht) {
      // Wie voor rood staat, houdt de kruising niet bezet.
      for (const later of stukken.slice(i + 1)) voorrang.geefVrij(wagen.id, later.stuk.id);
      return Math.min(top, remsnelheid(rood - 0.2));
    }
    // Kan hij niet meer stoppen, dan rijdt hij door: de kruising was al van hem.
    const teLaat = van - langs < wagen.snelheid() ** 2 / HARD_MS2 + 0.5 && voorrang.heeft(wagen.id, stuk.id);
    const samen = kruising(stukken, i);
    if (stuk.bocht && eerder && van > langs && !teLaat && !(isVoorop(wagen, eerder.stuk.id, eerder.van, anderen)
      && naKruisingVrij(wagen, samen.at(-1)!.tot, anderen)
      && voorrang.vraag(wagen.id, samen.map((een) => een.stuk), wagen.stil()))) {
      // Wat hij verderop al had gevraagd, mag een ander nu gebruiken.
      for (const later of stukken.slice(i)) voorrang.geefVrij(wagen.id, later.stuk.id);
      return Math.min(top, remsnelheid(van - langs - 0.3));
    }
    for (const oversteek of keur(stuk).oversteken) {
      const ruimte = van + oversteek.van - langs;
      if (ruimte < 0 || ruimte > zicht || !mensen.some((mens) => steektOver(oversteek, mens))) continue;
      top = Math.min(top, remsnelheid(ruimte - STREEP_M, 0, ruimte < 10 ? HARD_MS2 : undefined));
    }
  }
  return Math.min(top, remsnelheid(wagen.pad.eind() - langs - 1));
}

const zietJe = ({ x, z, naar }: Kijk, plek: Pick<Plaats, 'x' | 'z'>) => {
  const [dx, dz] = [plek.x - x, plek.z - z];
  const ver = Math.hypot(dx, dz);
  return ver < DICHTBIJ_M || (ver < WEG_M && dx * naar[0] + dz * naar[1] > ver * KIJKHOEK);
};

/** Zet een nieuwe auto neer, buiten beeld en niet boven op een ander of vlak voor iemand op straat. */
function komtErbij(
  nr: number, ik: Kijk, eerste: boolean, { net, grond, anders, toeval = Math.random }: Verkeersopzet, keuring: Keurmeester,
  bezet: readonly Pick<Plaats, 'x' | 'z'>[],
): Wagen | null {
  const strook = net.stroken[Math.floor(toeval() * net.stroken.length)];
  if (!strook) return null;
  const punt = strook.punten[Math.floor(toeval() * strook.punten.length)]!;
  const plek = { x: punt[0], z: punt[1] };
  const ver = Math.hypot(plek.x - ik.x, plek.z - ik.z);
  // Kom je net aan, dan rijdt er al verkeer; daarna komt het van buiten beeld.
  if (ver > KOMT_MAX_M || ver < (eerste ? DICHTBIJ_M / 2 : KOMT_MIN_M) || (!eerste && zietJe(ik, plek))) return null;
  if (bezet.some(({ x, z }) => Math.hypot(x - plek.x, z - plek.z) < TUSSEN_M)) return null;
  if (!keuring.keur(strook).vrij || keuring.verder(strook.naar).length === 0) return null;
  const soort = kiesSoort(toeval());
  const uiterlijk = { id: `verkeer-${nr}`, soort, kleur: kiesKleur(soort, toeval()), kenteken: Math.floor(toeval() * 1e6) };
  const langs = strook.punten.indexOf(punt) / (strook.punten.length - 1) * strook.lengte;
  // Zijn achterkant moet ook op de strook passen.
  if (langs < MATEN[soort].lang) return null;
  return maakWagen(uiterlijk, strook, langs, (x, z) => grond.hoogte(x, z) ?? anders(x, z));
}

/** Auto's die rondrijden in de buurt van waar jij bent. Ze stoppen voor jou, voor voetgangers, fietsers, bussen, trams en elkaar. */
export function maakVerkeer(opzet: Verkeersopzet) {
  const { net, grond, isOversteek, toeval = Math.random, strepen = () => [] } = opzet;
  const [voorrang, keuring] = [maakVoorrang(), maakKeuring(net, grond, isOversteek)];
  const getoeterd = new Set<string>();
  let wagens: Wagen[] = [];
  let [nr, pogingen] = [0, 0];

  function rijd(wagen: Wagen, sec: number, mensen: readonly Mens[], voertuigen: ReadonlyMap<Wagen | null, readonly Voertuig[]>) {
    kiesVerder(wagen, net, keuring, toeval);
    const achter = wagen.langs() - wagen.lang;
    for (const { stuk, tot } of wagen.pad.stukken()) if (stuk.bocht && tot < achter) voorrang.geefVrij(wagen.id, stuk.id);
    const anderen = [...voertuigen].flatMap(([wie, lijst]) => (wie === wagen ? [] : lijst));
    const stil = wagen.stil();
    const kijker = {
      pad: wagen.pad, langs: wagen.langs(), snelheid: wagen.snelheid(),
      halfBreed: wagen.halfBreed, lang: wagen.lang, ongeduldig: stil > ONGEDULD_S,
    };
    const opStraat = mensen.filter(({ y }) => Math.abs(y - wagen.auto.y) < 2);
    const vrij = snelheidVoor(kijker, opStraat, anderen);
    wagen.rijd(sec, Math.min(vrij, snelheidOpWeg(wagen, voorrang, keuring, opStraat, wagens, strepen)));
    if (stil < 1) getoeterd.delete(wagen.id);
    if (stil < TOETER_S || getoeterd.has(wagen.id) || snelheidVoor(kijker, opStraat, []) > 0.3) return;
    getoeterd.add(wagen.id);
    opzet.toeter(wagen.auto);
  }

  function ruimOp(ik: Kijk) {
    wagens = wagens.filter((wagen) => {
      const ver = Math.hypot(wagen.auto.x - ik.x, wagen.auto.z - ik.z);
      const aanHetEind = wagen.stil() > 1 && wagen.pad.eind() - wagen.langs() < 3;
      const blijft = ver < (aanHetEind ? DICHTBIJ_M : WEG_M) && (wagen.stil() < VAST_S || zietJe(ik, wagen.auto));
      if (!blijft) voorrang.vergeet(wagen.id);
      return blijft;
    });
  }

  return {
    autos: (): readonly Geparkeerd[] => wagens.map(({ auto }) => auto),
    wagens: (): readonly Wagen[] => wagens,
    voertuigen: (): readonly Voertuig[] => wagens.map((wagen) => wagen.voertuig()),
    /** De randen van alle rijdende auto's, voor wie er te voet of met de bus langs wil. */
    rondom: (): { houding: Houding }[] => wagens.flatMap((wagen) => randVan(wagen.auto, wagen.snelheid())),
    keurOpnieuw: keuring.opnieuw,
    /** `aantal` is hoeveel auto's er nu horen te rijden. */
    ververs(sec: number, ik: Kijk, aantal: number) {
      ruimOp(ik);
      const [mensen, buiten] = [opzet.mensen(), opzet.voertuigen()];
      keuring.vooruit(ik);
      const eerste = pogingen < EERSTE_POGINGEN;
      for (let i = 0; i < (eerste ? 6 : 3) && wagens.length < aantal; i++, pogingen++) {
        const nieuw = komtErbij(nr, ik, eerste, opzet, keuring, [...mensen, ...buiten, ...wagens.map(({ auto }) => auto)]);
        if (nieuw) [wagens, nr] = [[...wagens, nieuw], nr + 1];
      }
      for (let over = Math.min(sec, 1); over > 0; over -= STAP_S) {
        const alle = new Map<Wagen | null, readonly Voertuig[]>([[null, buiten]]);
        for (const wagen of wagens) alle.set(wagen, [wagen.voertuig()]);
        for (const wagen of wagens) rijd(wagen, Math.min(STAP_S, over), mensen, alle);
      }
    },
  };
}
export type Verkeer = ReturnType<typeof maakVerkeer>;
