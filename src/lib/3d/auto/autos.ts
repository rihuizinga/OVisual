import * as THREE from 'three';
import type { Grond } from '../../wegen/grond';
import type { Werk } from '../navigatie/werk';
import type { Buitenspullen } from '../omgeving/spullen/typen';
import type { Punt } from '../spoor/spoorpad';
import { maakProjectie } from '../spoor/wereld';
import type { Stationsplaats } from '../wereld/plaats/stationsplaats';
import type { Hindernis, Plaats } from '../wereld/typen';
import { werkAutobeeld, type Autobeeld } from './beeld/maakAutobeeld';
import { LAADPAAL } from './model/laadpaal';
import { hindernisVan, werkGeparkeerd, zonderBotsing } from './plek/parkeer';
import type { Geparkeerd } from './typen';

/** Zoveel milliseconden per beeld werken we aan nieuwe auto's. */
const WERK_MS = 2;
/** Zoveel auto's per beeld gaan er in de navigatie. */
const TEGELIJK = 12;
/** Vlak bij jou zetten we geen auto neer; anders sta je er ineens in. */
const NIET_OP_JOU_M = 4;

/** Dingen op straat waar een auto niet tegenaan mag staan. */
const IN_DE_WEG = ['boom', 'lantaarn', 'paaltje', 'bank', 'fietsenrek', 'afvalbak', 'bloembak'] as const;

interface Opzet {
  station: Pick<Stationsplaats, 'midden' | 'navigatie' | 'straat' | 'grond'>;
  /** Waar het station en de bussen al staan. */
  bezet: readonly (readonly Punt[])[];
  /** Waar bussen en trams rijden. */
  routes: readonly (readonly Punt[])[];
}

/** De paal en de auto zelf staan in de weg. */
function hindernissenVan(auto: Geparkeerd): Hindernis[] {
  if (!auto.laadt) return [hindernisVan(auto)];
  const { x, z, half, hoog } = LAADPAAL;
  const [s, c] = [Math.sin(auto.hoek), Math.cos(auto.hoek)];
  // Vooruit is (s, -c) en rechts is (c, s).
  const op = (r: number, v: number): Punt => [auto.x + r * c + v * s, auto.z + r * s - v * c];
  const vlak = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => op(x + a!, -z + b!));
  return [hindernisVan(auto), { vlak, van: auto.y, tot: auto.y + hoog }];
}

/** Zet geparkeerde auto's in de navigatie, een paar per beeld, en haalt ze weer weg. */
function maakVloer({ navigatie }: Opzet['station']) {
  const staat = new Map<string, () => void>();
  let rij: Geparkeerd[] = [];
  return {
    zet(autos: readonly Geparkeerd[]) {
      const nieuw = new Set(autos.map(({ id }) => id));
      for (const [id, weg] of staat) {
        if (nieuw.has(id)) continue;
        weg();
        staat.delete(id);
      }
      rij = autos.filter(({ id }) => !staat.has(id));
    },
    werk(ik: Plaats) {
      const later: Geparkeerd[] = [];
      for (const auto of rij.splice(0, TEGELIJK)) {
        if (Math.hypot(auto.x - ik.x, auto.z - ik.z) < NIET_OP_JOU_M) later.push(auto);
        else staat.set(auto.id, navigatie.voegToe({ vloeren: [], hindernissen: hindernissenVan(auto) }));
      }
      rij.push(...later);
    },
    opruimen() {
      rij = [];
      for (const weg of staat.values()) weg();
      staat.clear();
    },
  };
}

/** Geparkeerde auto's rond een station. Ze staan er zodra de straten er liggen. */
export function maakAutos({ station, bezet, routes }: Opzet) {
  const naar = maakProjectie(station.midden);
  const groep = new THREE.Group();
  const vloer = maakVloer(station);
  let [kaart, dingen]: [Pick<Grond, 'wegdelen'> | null, Punt[]] = [null, []];
  let [autos, opnieuw]: [Geparkeerd[], boolean] = [[], false];
  let beeld: Autobeeld | null = null;
  let werk: Werk<void> | null = null;

  function* bereid(nieuw: Pick<Grond, 'wegdelen'>): Werk<void> {
    const alle = yield* werkGeparkeerd({ kaart: nieuw, naar, bezet, routes, grond: station.grond });
    autos = zonderBotsing(alle, dingen);
    yield;
    if (!beeld && autos.length > 0) groep.add((beeld = yield* werkAutobeeld()).groep);
    vloer.zet(autos);
    opnieuw = true;
  }
  const begin = () => void (werk = kaart && bereid(kaart));

  return {
    groep,
    autos: (): readonly Geparkeerd[] => autos,
    /** Mag vaker: de kaart van het centrum komt later dan die van het station. */
    zetKaart(nieuw: Pick<Grond, 'wegdelen'>) {
      kaart = nieuw;
      begin();
    },
    /** Bomen en palen: daar staat geen auto tegenaan. */
    zetSpullen(spullen: Buitenspullen) {
      dingen = IN_DE_WEG.flatMap((soort) => spullen[soort] ?? []).map((plek) => naar(plek));
      begin();
    },
    /** Elk beeld een klein stukje. */
    ververs(ik: Plaats, oog: Plaats) {
      if (!station.straat.ligt()) return;
      const tot = performance.now() + WERK_MS;
      while (werk && performance.now() < tot) if (werk.next().done) werk = null;
      if (werk) return;
      vloer.werk(ik);
      // Onder de grond zie je de straat niet.
      groep.visible = oog.y > station.grond(oog.x, oog.z) - 1;
      beeld?.ververs(autos, oog, opnieuw);
      opnieuw = false;
    },
    opruimen() {
      werk = null;
      vloer.opruimen();
      beeld?.opruimen();
      groep.clear();
    },
  };
}
export type Autos = ReturnType<typeof maakAutos>;
