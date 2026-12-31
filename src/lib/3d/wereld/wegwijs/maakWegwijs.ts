import { magBewegen } from '@/lib/beweging';
import { geefAanwijzing, type Aanwijzing } from '@/lib/rondleiding';
import type { Wegen } from '@/services/omgeving/zoekkaart';
import type { Coordinaat } from '@/services/ov/types';
import { kanErlangs } from '../../reizigers/gang/lopen';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Tocht } from '../plaats/verreweg';
import type { Tourlijn } from '../rondleiding/maakRondleiding';
import { maakPijlen } from '../rondleiding/pijlen';
import { maakRoutewijzer } from '../rondleiding/routewijzer';
import type { Speler } from '../speler';
import type { Plaats } from '../typen';
import { maakPadennet, type Padennet } from './padennet';
import { maakSpeld } from './speld';

/** Waar je op de kaart naartoe wilt. */
export interface Wegdoel {
  land?: boolean;
  id: string;
  /** Zoals je het in een zin zegt: "Gamma" of "de brievenbus". */
  naam: string;
  plek: Coordinaat;
}

/** De weg naar je doel, voor het scherm. */
export interface Wegstand {
  naar: string;
  /** Hoeveel meter het nog is; null als we de weg nog zoeken. */
  meters: number | null;
  aanwijzing: Aanwijzing | null;
}

interface Opzet {
  code: string;
  station: Pick<Stationsplaats, 'midden' | 'navigatie' | 'straat' | 'begin' | 'grond'>;
  speler: Pick<Speler, 'stand' | 'bezig' | 'rijdt'>;
  kijkt: () => number;
  /** Ben je hier op straat of in het station, en niet in een trein of bus? */
  isHier: () => boolean;
  haalWegen: (code: string) => Promise<Wegen | null>;
  bijBericht: (tekst: string) => void;
}

/** Is de weg nog maar zo lang, of sta je zo dicht bij het doel zelf, dan ben je er. */
const [ER_M, BIJ_M] = [8, 6];
/** De lijn loopt over het midden van de straat; op een brede straat loop je daar een eind naast. */
const NAAST_M = 20;
/** Staat je doel zo dicht bij de straat, dan zweeft de speld erboven; anders op straat, waar je naar binnen kunt. */
const SPELD_BIJ_M = 14;
const REKEN_S = 0.2;
/** Iets boven de grond, zodat een bolle brug ook telt. */
const KIJK_Y = 0.3;

const ver = (a: Pick<Plaats, 'x' | 'z'>, b: Pick<Plaats, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);
const lengte = (punten: Tourlijn['punten']) => punten.slice(1).reduce((som, punt, i) => som + ver(punten[i]!, punt), 0);

/** Haalt het wegennet pas op als je ergens heen wilt, en daarna nooit meer. */
function maakNet({ code, station: { midden }, haalWegen }: Pick<Opzet, 'code' | 'station' | 'haalWegen'>) {
  let net: Promise<Padennet | null> | null = null;
  return () => (net ??= haalWegen(code).then((wegen) => wegen && maakPadennet(wegen, maakProjectie(midden)), () => ((net = null), null)));
}

/** Zoekt de hele weg: in het station eerst precies naar buiten, en dan over de straten van de stad. */
function maakZoeker({ station, speler, ...rest }: Pick<Opzet, 'code' | 'station' | 'speler' | 'haalWegen'>) {
  const { navigatie, straat, begin, grond } = station;
  const net = maakNet({ station, ...rest });
  const opGrond = ([x, z]: Punt): Plaats => ({ x, y: grond(x, z) + KIJK_Y, z });
  return async (van: Plaats, naar: Plaats): Promise<Tocht | null> => {
    const paden = await net();
    if (!paden) return null;
    const binnen = navigatie.vloerBij(van)?.soort !== 'straat';
    const wensen = { metKaart: true, ...(speler.rijdt() && { rolstoel: true as const }) };
    const eruit = binnen ? await straat.zoekTocht(van, begin, wensen) : null;
    const buiten = eruit ? begin : van;
    const weg = paden.zoek([buiten.x, buiten.z], [naar.x, naar.z], speler.rijdt());
    return weg && { route: [...(eruit?.route ?? []), ...weg.map(opGrond)], verder: null };
  };
}

/** Wijst de weg naar een plek die je op de kaart koos: pijlen op straat, een speld boven je doel en een aanwijzing in beeld. */
export function maakWegwijs(opzet: Opzet) {
  const { station, speler, kijkt, isHier, bijBericht } = opzet;
  const { navigatie, midden, grond } = station;
  const [pijlen, speld] = [maakPijlen(navigatie, !magBewegen()), maakSpeld(!magBewegen())];
  const route = maakRoutewijzer({
    naast: NAAST_M, zoek: maakZoeker(opzet), recht: (van, naar) => !speler.rijdt() && kanErlangs(van, naar, navigatie),
  });
  let [doel, plek]: [Wegdoel | null, Plaats | null] = [null, null];
  let [stand, lijn, over]: [Wegstand | null, Tourlijn | null, number] = [null, null, 0];

  let stip: Tourlijn | null = null;
  function zet(nieuw: Wegdoel | null) {
    route.vergeet();
    [doel, plek, lijn, over] = [nieuw, null, null, 0];
    stand = nieuw && { naar: nieuw.naam, meters: null, aanwijzing: null };
    if (!nieuw) return;
    const [x, z] = maakProjectie(midden)([nieuw.plek.lat, nieuw.plek.lng]);
    plek = { x, y: grond(x, z), z };
    stip = { doel: plek, punten: [] };
  }

  /** Rekent uit wat je op het scherm leest. Geeft waar zodra je er bent. */
  function werk({ naam }: Wegdoel, naar: Plaats, ik: Plaats): boolean {
    const punten = route.vooruit();
    // Eén punt over: je staat precies op het eind.
    const meters = punten.length > 0 ? lengte(punten) : null;
    if (ver(ik, naar) < BIJ_M || (meters !== null && meters < ER_M)) return true;
    stand = { naar: naam, meters, aanwijzing: meters === null ? null : geefAanwijzing(punten, kijkt()) };
    lijn = meters === null ? null : { punten, doel: naar };
    return false;
  }

  function speldplek(naar: Plaats): Plaats {
    const eind = lijn?.punten.at(-1);
    return !eind || ver(eind, naar) < SPELD_BIJ_M ? naar : { ...eind, y: grond(eind.x, eind.z) };
  }

  return {
    delen: [pijlen, speld] as const,
    zet,
    doel: () => doel,
    stand: () => stand,
    lijn: () => lijn,
    kaartlijn: () => doel && (speler.bezig() === 'vliegen' ? stip : lijn ?? stip),
    ververs(sec: number) {
      const [ik, hier] = [speler.stand(), isHier() && speler.bezig() !== 'vliegen'];
      if (doel && plek && hier) {
        route.ververs(sec, ik, plek);
        over -= sec;
        if (over <= 0) {
          over = REKEN_S;
          if (werk(doel, plek, ik)) {
            bijBericht(`Je bent er: ${doel.naam}.`);
            zet(null);
          }
        }
      }
      pijlen.ververs(sec, doel && hier ? route.nu() : { lijn: null, op: 0 });
      speld.ververs(sec, doel && plek && speldplek(plek), ik);
    },
  };
}

export type Wegwijs = ReturnType<typeof maakWegwijs>;
