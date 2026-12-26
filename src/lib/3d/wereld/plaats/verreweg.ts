import type { Overzicht, RustigeNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import type { Loopwensen, Plaats } from '../typen';

/** Zo lang is een stuk van een lange wandeling hoogstens. */
const ETAPPE_M = 70;
/** Zo vaak proberen we een andere straat voor we zeggen dat er geen weg is. */
const POGINGEN = 8;
/** Loopt een stuk veel verder om dan dit, dan klopt de grove kaart hier niet. */
const [OM_FACTOR, OM_M] = [2.2, 40];
const KIJK_Y = 0.3;

/** Een stuk weg, en hoe je aan het volgende komt. Null als je er dan bent. */
export interface Tocht {
  route: Plaats[];
  verder: (() => Promise<Tocht | null>) | null;
}

interface Opzet {
  zoekWeg: RustigeNavigatie['vraagRoute'];
  overzicht: Pick<Overzicht, 'zoek' | 'blokkeer'>;
  vloerBij: RustigeNavigatie['vloerBij'];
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

/** Zoekt een weg die verder gaat dan de straat die er ligt: eerst grof over de hele stad, dan stuk voor stuk precies. */
export function maakVerreWeg({ zoekWeg, overzicht, vloerBij, begin, thuis, ligt, bereikbaar }: Opzet) {
  const opStraat = ([x, z]: Punt): Plaats | null => {
    // Iets hoger kijken, want een bolle brug ligt in het midden een halve meter boven de straat.
    const vloer = vloerBij({ x, y: KIJK_Y, z });
    return vloer?.soort === 'straat' ? { x, y: vloer.hoogte(x, z), z } : null;
  };

  /** Het verste punt van de lijn dat je in één keer kunt zoeken, en als dat niet lukt een punt dichterbij. */
  async function zoekStuk(vanaf: Plaats, lijn: readonly Punt[], wensen: Loopwensen): Promise<{ route: Plaats[]; bij: number } | null> {
    let bij = 0;
    for (let [i, meters] = [1, ver(vanaf, { x: lijn[0]![0], y: 0, z: lijn[0]![1] })]; i < lijn.length; i++) {
      const [[ax, az], [bx, bz]] = [lijn[i - 1]!, lijn[i]!];
      meters += Math.hypot(ax - bx, az - bz);
      const plek = { x: bx, y: 0, z: bz };
      if (thuis(vanaf) && thuis(plek) ? true : meters < ETAPPE_M && bereikbaar(plek)) bij = i;
      else break;
    }
    for (; bij > 0; bij = Math.floor(bij / 2)) {
      while (bij > 0 && !opStraat(lijn[bij]!)) bij--;
      // Bij punt nul sta je al: dat is geen stap verder.
      if (bij === 0) return null;
      const doel = opStraat(lijn[bij]!);
      const route = doel && (await zoekWeg(vanaf, doel, wensen));
      if (route && (thuis(vanaf) || lengte(route) < ver(vanaf, doel) * OM_FACTOR + OM_M)) return { route, bij };
    }
    return null;
  }

  async function zoek(vanaf: Plaats, naar: Plaats, wensen: Loopwensen, oud: readonly Punt[] | null): Promise<Tocht | null> {
    await ligt();
    if ((thuis(vanaf) && thuis(naar)) || (ver(vanaf, naar) < ETAPPE_M && bereikbaar(naar))) {
      const route = await zoekWeg(vanaf, naar, wensen);
      return route && { route, verder: null };
    }
    let lijn = oud;
    for (let poging = 0; poging < POGINGEN; poging++) {
      // Op een perron of in de hal weet de grove kaart niets; die begint en eindigt voor de deur.
      const buiten = (plek: Plaats) => punt(thuis(plek) && vloerBij(plek)?.soort !== 'straat' ? begin : plek);
      lijn ??= await overzicht.zoek(buiten(vanaf), buiten(naar));
      if (!lijn || lijn.length < 2) return null;
      const stuk = await zoekStuk(vanaf, lijn, wensen);
      if (stuk) {
        const rest = lijn.slice(stuk.bij);
        return { route: stuk.route, verder: () => zoek(stuk.route.at(-1)!, naar, wensen, rest.length > 1 ? rest : null) };
      }
      overzicht.blokkeer(lijn.slice(1, 4));
      lijn = null;
    }
    return null;
  }

  return (van: Plaats, naar: Plaats, wensen: Loopwensen = {}) => zoek(van, naar, wensen, null);
}
