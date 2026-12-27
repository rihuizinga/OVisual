import type { Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { metOphoging, voegRustigToe, werkStraatVloeren, type RustigeNavigatie, type Werk } from '../../navigatie';
import { brugbolling } from '../../omgeving/bijzonder/stationsplein/brug';
import { naarHoek } from '../../omgeving/bijzonder/stationsplein/kies';
import { pleinvloeren } from '../../omgeving/bijzonder/stationsplein/pleinvloeren';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { maakBeurt } from '../../navigatie/werk';
import { maakProjectie } from '../../spoor/wereld';
import type { Speler } from '../speler';
import type { Hindernis, Plaats, Vloer } from '../typen';
import { dichtstbij, zoekLandingRustig } from './landing';
import { werkPanden, type Gebied } from './panden';
import { OPEN_LUCHT, type Ruimte } from './ruimte';
import { maakStad, type Stad, type Wegstand } from './stad';

/** Zo ver rond het station ligt de straat er altijd; verder weg komt hij met je mee, zie `stad.ts`. */
export const STRAAT_M = 180;
/** Meer rekentijd per beeld zou je merken. */
const WERK_MS = 4;
/** Wacht je op een weg, dan mag het even iets meer zijn. */
const VRAAG_MS = 8;
/** Heb je de lijst open en staat de stad er nog niet in, dan gaat dat voor: je loopt nu toch niet. */
const [HAAST_MS, HAAST_DUURT_MS] = [16, 1500];
/** Kan de wissel hier niet, dan proberen we het pas weer als je zo ver verder bent. */
const OPNIEUW_NA_M = 3;
/** Vlak bij je zetten we niets neer waar je tegenaan loopt; anders sta je er ineens in. */
const NIET_OP_JOU_M = 1.2;

interface Opzet {
  plattegrond: Plattegrond;
  navigatie: RustigeNavigatie;
  /** Smalle paden die er liggen tot de echte straten er zijn. */
  paden: readonly Vloer[];
  haalPadenWeg: () => void;
  /** Gebouwen die het station zelf tekent. */
  vervangt: Punt[][];
  /** Hier ligt geen straat: het station zelf, en trappen en hellingen naar beneden. */
  openingen: Punt[][];
  /** Hoe hoog de stoep ergens ligt; naast station Delft loopt de grond af. */
  grond: Straathoogte;
  /** Van hieruit moet je overal kunnen komen. */
  begin: Plaats;
  /** Bekende plekken in de stad. */
  doelen?: readonly Plaats[];
  landingsplekken: readonly Plaats[];
  binnen: (plek: Plaats) => boolean;
}

type Wie = Pick<Speler, 'stand' | 'bezig' | 'onderweg'>;

/** Haalt de oude paden pas weg als jij ergens staat waar je daarna ook verder kunt. */
function maakWissel({ navigatie, paden, haalPadenWeg, begin }: Opzet) {
  let haalWeg = haalPadenWeg;
  let vorige: Plaats | null = null;
  let bezig = false;

  async function kanVerder(wie: Wie): Promise<boolean> {
    const ik = wie.stand();
    const vloer = wie.bezig() === 'vliegen' ? null : navigatie.vloerBij(ik);
    if (wie.bezig() !== 'vliegen' && !vloer) return false;
    return vloer?.soort !== 'straat' || (await navigatie.vraagRoute(ik, begin, { metKaart: true })) !== null;
  }

  /** Geeft waar zodra de paden weg zijn. */
  return async (wie: Wie): Promise<boolean> => {
    const ik = wie.stand();
    if (bezig || wie.onderweg() || (vorige && Math.hypot(ik.x - vorige.x, ik.z - vorige.z) < OPNIEUW_NA_M)) return false;
    [bezig, vorige] = [true, { ...ik }];
    haalWeg();
    const gelukt = await kanVerder(wie);
    if (!gelukt) haalWeg = navigatie.voegToe({ vloeren: paden });
    bezig = false;
    return gelukt;
  };
}

/**
 * Zoekt een weg voor de speler, en telt hoeveel er lopen. Zolang dat er een is, ligt het leggen van de straat stil:
 * elk nieuw stuk vloer zou het zoeken opnieuw laten beginnen.
 */
function telVragen({ vraagRoute }: RustigeNavigatie) {
  let bezig = 0;
  const zoekWeg: RustigeNavigatie['vraagRoute'] = async (...vraag) => {
    bezig++;
    try {
      return await vraagRoute(...vraag);
    } finally {
      bezig--;
    }
  };
  return { zoekWeg, vragen: () => bezig };
}

/** Zoveel bomen en bankjes gaan er tegelijk bij; het zijn er duizenden. */
const TEGELIJK = 40;

/** Zet een beeld lang dingen neer waar je op straat omheen loopt, en geeft terug wat er nog moet. */
function zetNeer(navigatie: RustigeNavigatie, spullen: readonly Hindernis[], ik: Plaats, ms: number): readonly Hindernis[] | null {
  const tot = performance.now() + ms;
  let klaar = 0;
  while (klaar < spullen.length && performance.now() < tot) {
    const nu = spullen.slice(klaar, (klaar += TEGELIJK));
    const hindernissen = nu.filter(({ vlak }) => vlak.every(([x, z]) => Math.hypot(x - ik.x, z - ik.z) > NIET_OP_JOU_M));
    navigatie.voegToe({ vloeren: [], hindernissen });
  }
  return klaar < spullen.length ? spullen.slice(klaar) : null;
}

/** Zet iets neer op de hoogte die de stoep daar heeft. */
const opGrond = (grond: Straathoogte) => (ding: Hindernis): Hindernis => {
  const [x, z] = ding.vlak[0] ?? [0, 0];
  const op = grond(x, z);
  return op === 0 ? ding : { ...ding, van: ding.van + op, tot: ding.tot + op };
};

/** Telt op hoeveel lange wandelingen iemand wacht. */
function telTochten() {
  let bezig = 0;
  return { wacht: () => bezig > 0, telTocht: <T>(tocht: Promise<T>) => (bezig++, tocht.finally(() => void bezig--)) };
}

/** Waar de kaart iets weet. Losse grote vlakken steken ver uit; huizen niet, dus die geven de rand aan. */
function gebiedVan(terrein: Grond['terrein'], naar: ReturnType<typeof maakProjectie>): Gebied {
  let [x1, z1, x2, z2] = [-STRAAT_M, -STRAAT_M, STRAAT_M, STRAAT_M];
  for (const { laag, randen } of terrein) {
    if (laag !== 'pand') continue;
    const [lat, lng] = randen[0]![0]!;
    const [x, z] = naar([lat, lng]);
    [x1, z1, x2, z2] = [Math.min(x1, x), Math.min(z1, z), Math.max(x2, x), Math.max(z2, z)];
  }
  return [x1, z1, x2, z2];
}

/** Het plein met de treden en de tuin ligt binnen dit bereik; de rest van de stad lezen zou je merken. */
const PLEIN_M = 260;
function bijPlein({ wegdelen, terrein }: Grond, naar: ReturnType<typeof maakProjectie>): Grond {
  const dichtbij = ({ randen }: Pick<Grond['terrein'][number], 'randen'>) => randen[0]!.some(([lat, lng]) => {
    const [x, z] = naar([lat, lng]);
    return Math.max(Math.abs(x), Math.abs(z)) < PLEIN_M;
  });
  return { wegdelen: wegdelen.filter(dichtbij), terrein: terrein.filter(dichtbij) };
}

/** In hapjes: wat er op de kaart aan straat en gebouwen ligt. */
function* leesKaart({ plattegrond, openingen: eigen, vervangt, grond }: Opzet, gegevens: Grond) {
  const { wegdelen, terrein, paden } = gegevens;
  const naar = maakProjectie(plattegrond.station);
  yield;
  // Treden, tuinpaden en een bolle brug hebben een eigen hoogte; daar gaat de vlakke stoep weg.
  const plein = pleinvloeren(bijPlein(gegevens, naar), plattegrond.station);
  yield;
  const openingen = [...eigen, ...(plein?.openingen ?? [])];
  const bolling = plein ? brugbolling(naarHoek(plattegrond.station)) : () => 0;
  const ophoging = (x: number, z: number) => grond(x, z) + bolling(x, z);
  const kaart = { wegdelen, terrein, plattegrond, paden, naar, openingen, ophoging, straal: STRAAT_M };
  const vloeren = [...(yield* werkStraatVloeren(kaart)), ...(plein?.vloeren ?? []).map(metOphoging(grond))];
  const gebied = gebiedVan(terrein, naar);
  return { kaart, vloeren, gebied, huizen: yield* werkPanden(terrein, naar, vervangt, gebied) };
}

/** Werkt een beeld lang door. */
function doe(werk: Werk<void>, ms: number) {
  const tot = performance.now() + ms;
  while (performance.now() < tot) if (werk.next().done) return;
}

/**
 * Hoeveel milliseconden er dit beeld aan de straat gewerkt mag worden. Komen de beelden traag, dan mag elk beeld meer doen; anders duurt
 * het op een trage telefoon minuten.
 */
function maakTempo() {
  const beurt = maakBeurt();
  let haastTot = -Infinity;
  return {
    haast: () => void (haastTot = performance.now() + HAAST_DUURT_MS),
    ms: () => beurt(performance.now() < haastTot ? HAAST_MS : WERK_MS),
  };
}

/** Zoekt in hapjes waar je straks kunt landen. */
function zoekLandingen({ navigatie, binnen, grond }: Opzet, klaar: (plekken: readonly Plaats[]) => void) {
  const landing = zoekLandingRustig(navigatie, STRAAT_M, grond, (plek) => !binnen(plek));
  return (_: Wie, ms: number) => {
    const plekken = landing(ms);
    if (plekken) klaar(plekken);
  };
}

/** De straat rond een station: eerst smalle paden, en zodra de kaart er is echte stoepen, pleinen en oversteekplaatsen. */
export function maakStraat(opzet: Opzet) {
  const { navigatie, begin, grond, doelen = [] } = opzet;
  const wissel = maakWissel(opzet);
  let { landingsplekken } = opzet;
  let panden: Ruimte = OPEN_LUCHT;
  let stad: Stad | null = null;
  let stap: ((wie: Wie, ms: number) => void) | null = null;
  let spullen: readonly Hindernis[] | null = null;
  let [ligt, gewisseld] = [false, false];
  const [tempo, { zoekWeg, vragen }, { wacht, telTocht }] = [maakTempo(), telVragen(navigatie), telTochten()];

  const wachtOpWissel = (wie: Wie) => {
    if (!gewisseld) void wissel(wie).then((klaar) => void (gewisseld ||= klaar));
  };
  const zoekLanding = () => zoekLandingen(opzet, (plekken) => {
    [landingsplekken, stap] = [plekken.length ? plekken : landingsplekken, wachtOpWissel];
  });

  /** Leest de kaart, en legt dan de straat neer. */
  function* bereid(gegevens: Grond): Werk<void> {
    const { kaart, vloeren, gebied, huizen } = yield* leesKaart(opzet, gegevens);
    if (vloeren.length === 0) return void (stap = null);
    panden = huizen;
    stad = maakStad({ kaart, vloeren, navigatie, zoekWeg, begin, doelen, gebied, grond });
    const toevoeging = voegRustigToe(navigatie, vloeren);
    stap = (_, ms) => {
      if (toevoeging.werk(ms)) [ligt, stap] = [true, zoekLanding()];
    };
  }

  return {
    /** Gebouwen langs de straat. */
    dicht: (x: number, y: number, z: number) => panden.dicht(x, y - grond(x, z), z),
    /** Liggen de echte straten er al? Tot die tijd zijn er alleen smalle paden. */
    ligt: () => ligt,
    landing: (plek: Plaats) => dichtstbij(landingsplekken, plek, (waar) => stad?.zitVast(waar) ?? true) ?? stad?.landing(plek) ?? null,
    /** Kun je hierheen lopen? Null als de plek niet op de kaart staat. Vraag je het en is de weg er nog niet, dan werken we even harder. */
    weg(plek: Plaats): Wegstand {
      const stand = stad && ligt ? stad.weg(plek) : 'bezig';
      if (stand === 'bezig') tempo.haast();
      return stand;
    },
    /** Ben je aan de rand van de kaart? Daarna houdt de straat op. */
    bijRand: (plek: Plaats) => stad?.bijRand(plek) ?? false,
    leg(gegevens: Grond) {
      if (stap) return;
      const werk = bereid(gegevens);
      stap = (_, ms) => doe(werk, ms);
    },
    /** Bomen, lantaarns en bankjes; ze staan er pas als de straat ligt. Die van het centrum komen er later bij. */
    zetSpullen: (nieuw: readonly Hindernis[]) => void (spullen = [...(spullen ?? []), ...nieuw.map(opGrond(grond))]),
    /** Een weg voor de speler, ook als die verder gaat dan de straat die er nu ligt. */
    zoekTocht: async (...vraag: Parameters<Stad['zoekTocht']>): ReturnType<Stad['zoekTocht']> => {
      if (stad && ligt) return telTocht(stad.zoekTocht(...vraag));
      const route = await zoekWeg(...vraag);
      return route && { route, verder: null };
    },
    /** Elk beeld een klein stukje verder werken. */
    ververs(wie: Wie) {
      const ms = tempo.ms();
      if (vragen() === 0) stap?.(wie, ms);
      if (vragen() === 0 && ligt && spullen) {
        spullen = zetNeer(navigatie, spullen, wie.stand(), ms);
        // Landen doe je niet in een boom of op een bankje.
        if (!spullen) stap = zoekLanding();
      }
      if (vragen() === 0 && ligt) stad?.ververs(wie, wacht() ? Math.max(VRAAG_MS, ms) : ms);
      navigatie.werk(Math.max(vragen() > 0 ? VRAAG_MS : WERK_MS, ms));
    },
  };
}

export type Straat = ReturnType<typeof maakStraat>;
