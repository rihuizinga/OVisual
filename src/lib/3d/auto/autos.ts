import * as THREE from 'three';
import type { Grond } from '../../wegen/grond';
import type { Werk } from '../navigatie/werk';
import type { Buitenspullen } from '../omgeving/spullen/typen';
import type { Punt } from '../spoor/spoorpad';
import { maakProjectie } from '../spoor/wereld';
import type { Stationsplaats } from '../wereld/plaats/stationsplaats';
import type { Houding, Plaats } from '../wereld/typen';
import { werkAutobeeld, type Autobeeld } from './beeld/maakAutobeeld';
import type { Zoeker } from '../omgeving/straat/kaart/zoekGrond';
import { werkGeparkeerd, zonderBotsing } from './plek/parkeer';
import { maakParkeerplaats } from './plek/parkeerplaats';
import { maakAutogrond, werkGrondkaart, type Grondopzet } from './rijden/ondergrond';
import { maakZelfRijden, type Rijopzet } from './rijden/zelfRijden';
import type { Geparkeerd } from './typen';

/** Zoveel milliseconden per beeld werken we aan nieuwe auto's. */
const WERK_MS = 2;

/** Dingen op straat waar een auto niet tegenaan mag staan. */
const IN_DE_WEG = ['boom', 'lantaarn', 'paaltje', 'bank', 'fietsenrek', 'afvalbak', 'bloembak'] as const;

interface Opzet {
  station: Pick<Stationsplaats, 'midden' | 'navigatie' | 'straat' | 'grond'>;
  /** Het station zelf, en gaten in de straat zoals trappen naar beneden. */
  dicht: readonly (readonly Punt[])[];
  /** Hier parkeert niemand; zelf rijden mag er wel. */
  busbanen: readonly (readonly Punt[])[];
  /** Waar bussen en trams rijden. */
  routes: readonly (readonly Punt[])[];
}

type Kaart = Pick<Grond, 'wegdelen' | 'terrein'>;

/** De auto's in de straten rond een station, en de auto waar jij in rijdt. Ze staan er zodra de straten er liggen. */
export function maakAutos({ station, dicht, busbanen, routes }: Opzet) {
  const naar = maakProjectie(station.midden);
  const groep = new THREE.Group();
  const plaats = maakParkeerplaats(station, routes);
  let [kaart, dingen]: [Kaart | null, Punt[]] = [null, []];
  let zoekers: Zoeker[] = [];
  let beeld: Autobeeld | null = null;
  let werk: Werk<void> | null = null;
  let zelf: ReturnType<typeof maakZelfRijden> | null = null;

  function* bereid(nieuw: Kaart): Werk<void> {
    const alle = yield* werkGeparkeerd({ kaart: nieuw, naar, bezet: [...dicht, ...busbanen], routes, grond: station.grond });
    zoekers = yield* werkGrondkaart(nieuw, naar);
    if (!beeld && alle.length > 0) groep.add((beeld = yield* werkAutobeeld()).groep);
    plaats.vul(zonderBotsing(alle, dingen), zelf?.mijn() ?? null);
  }
  const begin = () => void (werk = kaart && bereid(kaart));

  return {
    groep,
    autos: (): readonly Geparkeerd[] => plaats.autos(),
    /** Vanaf nu kun je instappen en zelf rijden. `navigatie` kent ook de bussen en trams die rijden. */
    laatRijden(opzet: Omit<Rijopzet, 'grond'> & { navigatie: Grondopzet['station']['navigatie'] }) {
      const autogrond = maakAutogrond({ station: { ...station, navigatie: opzet.navigatie }, dicht, kaart: () => zoekers });
      zelf = maakZelfRijden({ ...opzet, grond: station.grond }, { ...plaats, autogrond });
      return zelf;
    },
    /** De rand van de auto waar jij in rijdt en van wat je ergens neerzette: daar remmen bus, tram en fietser voor. */
    rondom: (): readonly { houding: Houding }[] => [...(zelf?.rondom() ?? []), ...plaats.rondom()],
    /** Mag vaker: de kaart van het centrum komt later dan die van het station. */
    zetKaart(nieuw: Kaart) {
      kaart = nieuw;
      begin();
    },
    /** Bomen en palen: daar staat geen auto tegenaan. */
    zetSpullen(spullen: Buitenspullen) {
      dingen = IN_DE_WEG.flatMap((soort) => spullen[soort] ?? []).map((plek) => naar(plek));
      begin();
    },
    /** Elk beeld een klein stukje. */
    ververs(ik: Plaats, oog: Plaats, inBus: boolean) {
      if (!station.straat.ligt()) return;
      const tot = performance.now() + WERK_MS;
      while (werk && performance.now() < tot) if (werk.next().done) werk = null;
      if (!werk) plaats.ververs(ik, inBus);
      // Onder de grond zie je de straat niet.
      groep.visible = oog.y > station.grond(oog.x, oog.z) - 1;
      const [mijn, autos] = [zelf?.mijn(), plaats.autos()];
      beeld?.ververs(mijn ? [mijn, ...autos] : autos, oog, plaats.isNieuw() || Boolean(mijn));
    },
    opruimen() {
      werk = null;
      plaats.opruimen();
      beeld?.opruimen();
      groep.clear();
    },
  };
}
export type Autos = ReturnType<typeof maakAutos>;
