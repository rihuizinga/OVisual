import {
  bewaarVoortgang, geefAanwijzing, isEinde, leesVoortgang, rondleidingBij, type Aanwijzing, type Halte, type Rondleiding,
} from '@/lib/rondleiding';
import { magBewegen } from '@/lib/beweging';
import type { Reizigers } from '../../reizigers';
import { kanErlangs } from '../../reizigers/gang/lopen';
import { plekVoorJe } from '../../reizigers/hulp/toelopen';
import { stap } from '../../reizigers/plek/meten';
import { maakProjectie } from '../../spoor/wereld';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Bestemming, Bestemmingsgroep } from '../spel/bestemmingen';
import type { Speler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { maakPijlen } from './pijlen';
import { maakRoutewijzer } from './routewijzer';

/** Waar je in de rondleiding bent, voor het scherm. */
export interface Tourstand {
  /** Met lidwoord: "het Prinsenhof". */
  naar: string;
  nummer: number;
  aantal: number;
  /** Null als er nog geen weg is. */
  aanwijzing: Aanwijzing | null;
  /** Ben je er, en kun je met de gids praten? */
  bij: boolean;
}

/** De weg op het ronde kaartje, in meters vanaf het station. */
export interface Tourlijn {
  punten: readonly Pick<Plaats, 'x' | 'z'>[];
  doel: Pick<Plaats, 'x' | 'z'>;
}

interface Opzet {
  code: string;
  station: Pick<Stationsplaats, 'midden' | 'navigatie' | 'straat'>;
  speler: Pick<Speler, 'stand' | 'bezig' | 'rijdt'>;
  gids: Reizigers['gids'];
  /** Kijk je naar deze kant; 0 is noord. */
  kijkt: () => number;
  /** Loop je hier rond, en rijd je niet in een trein of vlieg je ergens anders? */
  isHier: () => boolean;
  loopNaar: (bestemming: Bestemming, zonderTrappen: boolean) => void;
}

/** Zo dicht bij een halte ben je er; pas verder weg wijzen de pijlen je weer terug. */
const [ER_M, WEER_WEG_M] = [9, 22];
/** De gids staat schuin voor je, zodat je langs die heen het gebouw ziet. */
const [BIJ_HALTE_M, BIJ_BEGIN_M] = [2.1, 2.2];
/** Samen wandel je; stuur je zelf, dan mag het harder. */
const WANDEL_MS = 2.3;
/** Pas als je zo dichtbij bent, ligt de straat er en weten we waar plaats is. */
const DICHTBIJ_M = 70;
/** Schuin voor je, rechts of links: recht voor je zou je eigen personage de gids verbergen. */
const KANTEN = [0.5, -0.5, 0.7, -0.7, 0.95, -0.95] as const;
const LIJF_M = 0.3;
/** Zo vaak per tel rekenen we de aanwijzing uit. */
const REKEN_S = 0.2;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Een vrije plek waar je de gids goed ziet staan. */
function plekVoorGids(navigatie: Stationsplaats['navigatie'], ik: Stand, afstand: number): Stand {
  // Is het krap, dan staat de gids wat dichterbij.
  for (const meters of [afstand, afstand * 0.8, afstand * 0.65]) {
    for (const kant of KANTEN) {
      const wil = stap({ ...ik, hoek: ik.hoek + kant }, meters);
      const plek = navigatie.stap(ik, wil.x - ik.x, wil.z - ik.z);
      if (ver(plek, wil) < 0.25 && !navigatie.botst(plek, LIJF_M)) return { ...plek, hoek: wil.hoek + Math.PI };
    }
  }
  return plekVoorJe(ik, ik.hoek, { navigatie });
}

function maakStand({ plek, kijk }: Pick<Halte, 'plek' | 'kijk'>, midden: Stationsplaats['midden']): Stand {
  const [[x, z], [kx, kz]] = [plek, kijk].map(maakProjectie(midden)) as [[number, number], [number, number]];
  return { x, y: 0, z, hoek: Math.atan2(kx - x, z - kz) };
}

const maakDoelen = (haltes: readonly Halte[], midden: Stationsplaats['midden']): Bestemming[] =>
  haltes.map((halte) => ({ id: `halte:${halte.id}`, naam: halte.naam, plekken: [maakStand(halte, midden)], tempo: WANDEL_MS }));

/** Zet de weg van nu om in wat je op het scherm leest en op het kaartje ziet. */
function maakWijzer(haltes: readonly Halte[]) {
  let [stand, lijn, over]: [Tourstand | null, Tourlijn | null, number] = [null, null, 0];
  return {
    stand: () => stand,
    lijn: () => lijn,
    wis: () => void ([stand, lijn, over] = [null, null, 0]),
    werk(sec: number, halte: number, bij: boolean, punten: Tourlijn['punten'], doel: Plaats, kijkt: number) {
      over -= sec;
      if (over > 0 && stand?.nummer === halte + 1 && stand.bij === bij) return;
      over = REKEN_S;
      const aanwijzing = !bij && punten.length > 1 ? geefAanwijzing(punten, kijkt) : null;
      if (stand?.nummer !== halte + 1 || stand.bij !== bij || stand.aanwijzing?.tekst !== aanwijzing?.tekst) {
        stand = { naar: haltes[halte]!.naam, nummer: halte + 1, aantal: haltes.length, aanwijzing, bij };
      }
      lijn = bij ? null : { punten, doel };
    },
  };
}

type Verloop = { halte: number | null; bij: boolean };

/** Zet de gids en het groepje op hun plek: bij het begin of een halte met een verhaal, en onderweg om jou heen. */
function maakGidsleiding(
  { station: { navigatie, straat, midden }, gids, vooruit }: {
    station: Opzet['station']; gids: NonNullable<Opzet['gids']>; vooruit: (meters: number) => Plaats | null;
  },
  { begin: welkom, haltes, waar, vanaf }: Rondleiding, doelen: readonly Bestemming[], bijEinde: (knoop: string) => void,
) {
  let plek: Stand | null = null;
  const begin = maakStand(vanaf, midden);
  const klaar = () => straat.weg(begin) === 'klaar';
  return {
    vergeet: () => void (plek = null),
    stuur({ halte, bij }: Verloop, ik: Plaats) {
      const staat = halte === null || bij;
      const daar = halte === null ? begin : doelen[halte]!.plekken[0]!;
      if (staat && !plek && ver(ik, daar) < DICHTBIJ_M && klaar() && navigatie.vloerBij(daar)) {
        plek = plekVoorGids(navigatie, daar, halte === null ? BIJ_BEGIN_M : BIJ_HALTE_M);
      }
      gids.zet(!staat ? { soort: 'mee', vooruit } : plek && { soort: 'staat', plek });
      gids.r.taak = staat && plek ? { verhaal: halte === null ? welkom : haltes[halte]!.verhaal, bijEinde } : undefined;
    },
    /** In de lijst "Loop naar": de gids, of de halte waar je heen op weg bent. */
    bestemmingen({ halte }: Verloop): Bestemmingsgroep[] {
      const wacht = klaar() ? {} : { wacht: true };
      const kop = 'Rondleiding';
      if (halte !== null) return [{ kop, bestemmingen: [{ ...doelen[halte]!, naam: `Verder naar ${haltes[halte]!.naam}`, ...wacht }] }];
      return [{ kop, bestemmingen: [{ id: 'gids', naam: `De stadsgids ${waar}`, plekken: [begin], ...wacht }] }];
    },
  };
}

/** De rondleiding die bij dit station begint: wie waar staat, wat er verteld wordt en hoe je er komt. Null op andere stations. */
export function maakRondleiding({ code, station, speler, gids, kijkt, isHier, loopNaar }: Opzet) {
  const tour = rondleidingBij(code);
  if (!tour || !gids) return null;
  const { haltes } = tour;
  const { navigatie, straat } = station;
  const doelen = maakDoelen(haltes, station.midden);
  const wijzer = maakWijzer(haltes);
  const pijlen = maakPijlen(navigatie, !magBewegen());
  const route = maakRoutewijzer({
    // Een rolstoel houdt de gevonden weg aan: een rechte lijn kan over een stoeprand gaan.
    recht: (van, naar) => !speler.rijdt() && kanErlangs(van, naar, navigatie),
    zoek: (van, naar) => straat.zoekTocht(van, naar, { metKaart: true, ...(speler.rijdt() && { rolstoel: true as const }) }),
  });
  let halte = leesVoortgang(code, haltes.length);
  let [bij, volgende]: [boolean, (() => void) | null] = [false, null];
  const leiding = maakGidsleiding({ station, gids, vooruit: route.verderop }, tour, doelen, bijEinde);

  function zetHalte(nieuw: number | null) {
    halte = nieuw !== null && nieuw < haltes.length ? nieuw : null;
    bewaarVoortgang(code, halte);
    bij = false;
    leiding.vergeet();
    route.vergeet();
    wijzer.wis();
  }
  function bijEinde(knoop: string) {
    if (!isEinde(knoop)) return;
    const naar = knoop === 'verder' ? (halte ?? -1) + 1 : null;
    // Eerst het gesprek uit; dan pas op weg.
    volgende = () => {
      zetHalte(naar);
      if (halte !== null) loopNaar(doelen[halte]!, speler.rijdt());
    };
  }

  return {
    groep: pijlen.groep,
    opruimen: pijlen.opruimen,
    bestemmingen: () => leiding.bestemmingen({ halte, bij }),
    stand: wijzer.stand,
    lijn: wijzer.lijn,
    /** Ophouden kan altijd, ook zonder iets te zeggen. */
    stop: () => zetHalte(null),
    pijlen: pijlen.aantal,
    ververs(sec: number) {
      if (volgende && !gids.r.aandacht) {
        volgende();
        volgende = null;
      }
      const [ik, hier] = [speler.stand(), isHier() && speler.bezig() !== 'vliegen'];
      const doel = halte === null ? null : doelen[halte]!.plekken[0]!;
      if (doel) bij = hier && ver(ik, doel) < (bij ? WEER_WEG_M : ER_M);
      if (hier) leiding.stuur({ halte, bij }, ik);
      else gids.zet(null);
      if (!doel || !hier) {
        if (!doel) wijzer.wis();
        return pijlen.ververs(sec, { lijn: null, op: 0 });
      }
      if (!bij) route.ververs(sec, ik, doel);
      pijlen.ververs(sec, bij ? { lijn: null, op: 0 } : route.nu());
      wijzer.werk(sec, halte!, bij, bij ? [] : route.vooruit(), doel, kijkt());
    },
  };
}

export type RondleidingInWereld = NonNullable<ReturnType<typeof maakRondleiding>>;
