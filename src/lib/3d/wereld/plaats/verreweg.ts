import type { Overzicht, RustigeNavigatie } from '../../navigatie';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import type { Loopwensen, Plaats } from '../typen';

/** Zo lang is een stuk van een lange wandeling hoogstens. */
const ETAPPE_M = 70;
/** Zo vaak zoeken we om een plek heen waar je niet door kunt, voor we zeggen dat er geen weg is. */
const POGINGEN = 60;
/** Loopt een stuk veel verder om dan dit, dan klopt de grove kaart hier niet. */
const [OM_FACTOR, OM_M] = [2.2, 40];
const KIJK_Y = 0.3;

/** Een stuk weg, en hoe je aan het volgende komt. Null als je er dan bent. */
export interface Tocht {
  route: Plaats[];
  verder: (() => Promise<Tocht | null>) | null;
  /** De grove lijn van het eind van `route` tot het doel, om te laten zien waar je straks langs komt. */
  rest?: readonly Punt[];
}

interface Stuk {
  route: Plaats[];
  /** Tot dit punt van de lijn. */
  bij: number;
}

interface Opzet {
  zoekWeg: RustigeNavigatie['vraagRoute'];
  overzicht: Pick<Overzicht, 'zoek' | 'blokkeer'>;
  vloerBij: RustigeNavigatie['vloerBij'];
  /** Hoe hoog de stoep ergens ligt. */
  grond?: Straathoogte;
  /** Voor de deur van het station: tussen hier en het spoor zoekt de gewone navigatie. */
  begin: Plaats;
  /** Dicht bij het station ligt altijd alles. */
  thuis: (plek: Plaats) => boolean;
  /** Wacht tot de straat rond de speler er is. */
  ligt: () => Promise<void>;
  /** Kun je nu al zoeken tot deze plek? */
  bereikbaar: (plek: Plaats) => boolean;
}

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
const lengte = (route: readonly Plaats[]) => route.slice(1).reduce((som, plek, i) => som + ver(plek, route[i]!), 0);
const punt = ({ x, z }: Plaats): Punt => [x, z];

/** Tot welk punt van de lijn we in één keer kunnen zoeken. */
function totWaar({ thuis, bereikbaar }: Pick<Opzet, 'thuis' | 'bereikbaar'>, vanaf: Plaats, lijn: readonly Punt[]): number {
  let bij = 0;
  for (let [i, meters] = [1, ver(vanaf, { x: lijn[0]![0], y: 0, z: lijn[0]![1] })]; i < lijn.length; i++) {
    const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
    meters += Math.hypot(ax - bx, az - bz);
    const plek = { x: bx, y: 0, z: bz };
    if (thuis(vanaf) && thuis(plek) ? true : meters < ETAPPE_M && bereikbaar(plek)) bij = i;
    else break;
  }
  return bij;
}

/** Zoekt een weg die verder gaat dan de straat die er ligt: eerst grof over de hele stad, dan stuk voor stuk precies. */
export function maakVerreWeg({ zoekWeg, overzicht, vloerBij, begin, thuis, ligt, bereikbaar, grond = () => 0 }: Opzet) {
  const opStraat = ([x, z]: Punt): Plaats | null => {
    // Iets hoger kijken, want een bolle brug ligt in het midden een halve meter boven de straat.
    const vloer = vloerBij({ x, y: grond(x, z) + KIJK_Y, z });
    return vloer?.soort === 'straat' ? { x, y: vloer.hoogte(x, z), z } : null;
  };

  /** De weg naar het verste punt van de lijn. Kom je daar niet, dan zoekt hij waar de lijn ophoudt: die punten zijn dan `dicht`. */
  async function zoekStuk(vanaf: Plaats, lijn: readonly Punt[], wensen: Loopwensen): Promise<Stuk | { dicht: Punt[] }> {
    const wegNaar = async (doel: Plaats) => {
      if (thuis(vanaf)) return zoekWeg(vanaf, doel, wensen);
      const hoogstens = ver(vanaf, doel) * OM_FACTOR + OM_M;
      const route = await zoekWeg(vanaf, doel, { ...wensen, hoogstens });
      return route && lengte(route) < hoogstens ? route : null;
    };
    const plekken = lijn.slice(0, totWaar({ thuis, bereikbaar }, vanaf, lijn) + 1).flatMap((plek, bij) => {
      const doel = bij > 0 && opStraat(plek);
      return doel ? [{ bij, doel }] : [];
    });
    const verste = plekken.at(-1);
    // Bij punt nul sta je al: dat is geen stap verder.
    if (!verste) return { dicht: lijn.slice(0, 2) };
    const route = await wegNaar(verste.doel);
    if (route) return { route, bij: verste.bij };
    let [wel, niet] = [-1, plekken.length - 1];
    while (niet - wel > 1) {
      const midden = (wel + niet) >> 1;
      if (await wegNaar(plekken[midden]!.doel)) wel = midden;
      else niet = midden;
    }
    return { dicht: lijn.slice(wel < 0 ? 0 : plekken[wel]!.bij, plekken[niet]!.bij + 1) };
  }

  async function zoek(vanaf: Plaats, naar: Plaats, wensen: Loopwensen, oud: readonly Punt[] | null): Promise<Tocht | null> {
    await ligt();
    const allebeiThuis = thuis(vanaf) && thuis(naar);
    if (allebeiThuis || (ver(vanaf, naar) < ETAPPE_M && bereikbaar(naar))) {
      const route = await zoekWeg(vanaf, naar, wensen);
      if (route) return { route, verder: null };
      if (allebeiThuis) return null;
      // Vlakbij, maar niet rechtstreeks: misschien loopt de weg om door straten die er nog niet liggen.
    }
    let lijn = oud;
    for (let poging = 0; poging < POGINGEN; poging++) {
      // Op een perron of in de hal weet de grove kaart niets; die begint en eindigt voor de deur.
      const buiten = (plek: Plaats) => punt(thuis(plek) && vloerBij(plek)?.soort !== 'straat' ? begin : plek);
      lijn ??= await overzicht.zoek(buiten(vanaf), buiten(naar));
      if (!lijn || lijn.length < 2) return null;
      const stuk = await zoekStuk(vanaf, lijn, wensen);
      if ('route' in stuk) {
        const rest = lijn.slice(stuk.bij);
        return { route: stuk.route, rest, verder: () => zoek(stuk.route.at(-1)!, naar, wensen, rest.length > 1 ? rest : null) };
      }
      overzicht.blokkeer(stuk.dicht);
      lijn = null;
    }
    return null;
  }

  return (van: Plaats, naar: Plaats, wensen: Loopwensen = {}) => zoek(van, naar, wensen, null);
}
