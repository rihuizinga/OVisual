import * as THREE from 'three';
import type { Grond } from '../../wegen/grond';
import type { Werk } from '../navigatie/werk';
import type { Lichtplek } from '../omgeving/straatbeeld';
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
import { verkeerBij, type Straatopzet, type Straatverkeer } from './verkeer/straatverkeer';
import type { Kijk } from './verkeer/verkeer';
import { maakZelfRijden, type Rijopzet } from './rijden/zelfRijden';
import type { Geparkeerd } from './typen';

/** Zoveel milliseconden per beeld werken we aan nieuwe auto's. */
const WERK_MS = 2;

/** Dingen op straat waar een auto niet tegenaan mag staan. */
const IN_DE_WEG = ['boom', 'lantaarn', 'paaltje', 'bank', 'fietsenrek', 'afvalbak', 'bloembak', 'brievenbus', 'container'] as const;

interface Opzet {
  station: Pick<Stationsplaats, 'code' | 'midden' | 'navigatie' | 'straat' | 'grond'>;
  /** Het station zelf, en gaten in de straat zoals trappen naar beneden. */
  dicht: readonly (readonly Punt[])[];
  /** Hier parkeert niemand; zelf rijden mag er wel. */
  busbanen: readonly (readonly Punt[])[];
  /** Waar bussen en trams rijden. */
  routes: readonly (readonly Punt[])[];
}

type Kaart = Pick<Grond, 'wegdelen' | 'terrein'>;

/** Leest de kaart in kleine hapjes: waar auto's staan, en waar je kunt rijden. */
function maakKaartwerk({ station, dicht, busbanen, routes }: Opzet, klaar: (autos: Geparkeerd[], zoekers: Zoeker[]) => Werk<void>) {
  const naar = maakProjectie(station.midden);
  let [kaart, dingen]: [Kaart | null, Punt[]] = [null, []];
  let werk: Werk<void> | null = null;
  function* bereid(nieuw: Kaart): Werk<void> {
    const alle = yield* werkGeparkeerd({ kaart: nieuw, naar, bezet: [...dicht, ...busbanen], routes, grond: station.grond });
    const zoekers = yield* werkGrondkaart(nieuw, naar);
    yield* klaar(zonderBotsing(alle, dingen), zoekers);
  }
  const begin = () => void (werk = kaart && bereid(kaart));
  return {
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
    /** Even verder; geeft waar als alles klaar is. */
    doe(): boolean {
      const tot = performance.now() + WERK_MS;
      while (werk && performance.now() < tot) if (werk.next().done) werk = null;
      return werk === null;
    },
    stop: () => void (werk = null),
  };
}

/** De auto's in de straten rond een station, en de auto waar jij in rijdt. Ze staan er zodra de straten er liggen. */
export function maakAutos(opzet: Opzet) {
  const { station, dicht, routes } = opzet;
  const groep = new THREE.Group();
  const plaats = maakParkeerplaats(station, routes);
  let zoekers: Zoeker[] = [];
  let beeld: Autobeeld | null = null;
  let zelf: ReturnType<typeof maakZelfRijden> | null = null;
  let verkeer: Straatverkeer | null = null;
  let lichten: readonly Lichtplek[] = [];
  const kaartwerk = maakKaartwerk(opzet, function* klaar(alle, nieuw) {
    zoekers = nieuw;
    if (!beeld && alle.length > 0) groep.add((beeld = yield* werkAutobeeld()).groep);
    plaats.vul(alle, zelf?.mijn() ?? null);
    verkeer?.opnieuw();
  });
  const autogrond = (navigatie: Grondopzet['station']['navigatie']) =>
    maakAutogrond({ station: { ...station, navigatie }, dicht, kaart: () => zoekers });

  return {
    groep,
    autos: (): readonly Geparkeerd[] => plaats.autos(),
    /** Vanaf nu kun je instappen en zelf rijden. `navigatie` kent ook de bussen en trams die rijden. */
    laatRijden(rest: Omit<Rijopzet, 'grond'> & { navigatie: Grondopzet['station']['navigatie'] }) {
      return (zelf = maakZelfRijden({ ...rest, grond: station.grond }, { ...plaats, autogrond: autogrond(rest.navigatie) }));
    },
    /** Vanaf nu rijdt er verkeer, als we de wegen hier kennen. */
    laatVerkeerRijden({ voertuigen, ...rest }: Pick<Straatopzet, 'mensen' | 'voertuigen' | 'toeter' | 'opStraat'>) {
      verkeer = verkeerBij(station, {
        ...rest, grond: () => autogrond(station.navigatie), lichten: () => lichten,
        voertuigen: () => [...voertuigen(), ...(zelf?.voertuig() ?? []), ...plaats.voertuigen()],
      });
    },
    /** Auto's die nu rijden, om niet tegenaan te lopen. */
    rijdende: () => verkeer?.voertuigen() ?? [],
    /** De auto's in het verkeer, de dichtstbijzijnde eerst. */
    dichtstbij: () => verkeer?.dichtstbij() ?? [],
    /** De rand van de auto waar jij in rijdt en van wat je ergens neerzette: daar remmen bus, tram en fietser voor. */
    rondom: (): readonly { houding: Houding }[] => [...(zelf?.rondom() ?? []), ...plaats.rondom(), ...(verkeer?.rondom() ?? [])],
    zetLampen: (sterkte: number) => beeld?.zetLampen(sterkte),
    zetKaart: kaartwerk.zetKaart,
    zetSpullen: kaartwerk.zetSpullen,
    /** Stoplichten waar het verkeer op let. */
    zetLichten: (plekken: readonly Lichtplek[]) => void (lichten = plekken),
    /** Elk beeld een klein stukje. */
    ververs(sec: number, ik: Plaats, oog: Kijk, inBus: boolean) {
      if (!station.straat.ligt()) return;
      if (kaartwerk.doe()) {
        plaats.ververs(ik, inBus);
        if (zoekers.length > 0) verkeer?.ververs(sec, ik, oog);
      }
      // Onder de grond zie je de straat niet.
      groep.visible = oog.y > station.grond(oog.x, oog.z) - 1;
      const mijn = zelf?.mijn();
      const rijdt = [...(mijn ? [mijn] : []), ...(verkeer?.autos() ?? [])];
      beeld?.ververs([...rijdt, ...plaats.autos()], oog, plaats.isNieuw() || rijdt.length > 0);
    },
    opruimen() {
      kaartwerk.stop();
      plaats.opruimen();
      verkeer?.opruimen();
      beeld?.opruimen();
      groep.clear();
    },
  };
}
export type Autos = ReturnType<typeof maakAutos>;
