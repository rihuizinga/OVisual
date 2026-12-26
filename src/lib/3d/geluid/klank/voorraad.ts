import { SOORTEN, type Soortnaam } from '../soorten/alle';
import { bronsklok, carillonklok } from './buiten';
import type { Ondergrond } from '../typen';
import type { Golf } from './dsp';
import { luchtstoot } from './ding';
import { babbel, geroezemoes, koffertik, rolkoffer, schrik, voetstap } from './mensen';
import { liftmotor, roltrap, stationsgong, treingong, ventilatie } from './station';
import { gerommel, lasklap, railzang, rempiep, rollen, stationair } from './trein';
import { druppels, regenruis, vogel, wind } from './weer';
import { isPijp, pijpklank, slagklank, type Register } from '../orgel/pijp';
import { pianotoon } from '../piano/snaar';

/** Lager dan de geluidskaart: dit scheelt geheugen en rekentijd, en boven 8 of 12 kHz zit er toch niets. */
const [LAAG, NORMAAL] = [16_000, 24_000];

interface Recept {
  rate: number;
  /** Een lus speelt door; de rest klinkt één keer. */
  lus: boolean;
  maak: (rate: number) => Golf;
}
const lus = (rate: number, maak: Recept['maak']): Recept => ({ rate, lus: true, maak });
const kort = (rate: number, maak: Recept['maak']): Recept => ({ rate, lus: false, maak });
const stap = (ondergrond: Ondergrond, zaad: number) => kort(NORMAAL, (rate) => voetstap(rate, ondergrond, zaad));
const lettergreep = (klinker: number) => kort(LAAG, (rate) => babbel(rate, klinker));
const fluit = (soort: number) => kort(NORMAAL, (rate) => vogel(rate, soort));

const RECEPTEN = {
  mensenWeinig: lus(LAAG, (rate) => geroezemoes(rate, 4)), mensenVeel: lus(LAAG, (rate) => geroezemoes(rate, 18)),
  koffer: lus(NORMAAL, rolkoffer), roltrap: lus(LAAG, roltrap), liftmotor: lus(LAAG, liftmotor), ventilatie: lus(LAAG, ventilatie),
  wind: lus(LAAG, wind), regenruis: lus(NORMAAL, regenruis), druppels: lus(NORMAAL, druppels),
  rollen: lus(LAAG, rollen), gerommel: lus(LAAG, gerommel), stationair: lus(LAAG, stationair), rempiep: lus(NORMAAL, rempiep),
  railzang: lus(NORMAAL, railzang), koffertik: kort(NORMAAL, koffertik), remlucht: kort(NORMAAL, (rate) => luchtstoot(rate, 1.6)),
  lasklap: kort(LAAG, lasklap), bronsklok: kort(LAAG, bronsklok), carillonklok: kort(LAAG, carillonklok),
  stationsgong: kort(NORMAAL, stationsgong), treingong: kort(NORMAAL, treingong),
  steen1: stap('steen', 1), steen2: stap('steen', 2), steen3: stap('steen', 3),
  tegel1: stap('tegel', 1), tegel2: stap('tegel', 2), tegel3: stap('tegel', 3),
  metaal1: stap('metaal', 1), metaal2: stap('metaal', 2), metaal3: stap('metaal', 3),
  asfalt1: stap('asfalt', 1), asfalt2: stap('asfalt', 2), asfalt3: stap('asfalt', 3),
  hout1: stap('hout', 1), hout2: stap('hout', 2), hout3: stap('hout', 3),
  gras1: stap('gras', 1), gras2: stap('gras', 2), gras3: stap('gras', 3),
  grind1: stap('grind', 1), grind2: stap('grind', 2), grind3: stap('grind', 3),
  sneeuw1: stap('sneeuw', 1), sneeuw2: stap('sneeuw', 2), sneeuw3: stap('sneeuw', 3),
  klinker1: stap('klinker', 1), klinker2: stap('klinker', 2), klinker3: stap('klinker', 3),
  zand1: stap('zand', 1), zand2: stap('zand', 2), zand3: stap('zand', 3),
  tapijt1: stap('tapijt', 1), tapijt2: stap('tapijt', 2), tapijt3: stap('tapijt', 3),
  babbel0: lettergreep(0), babbel1: lettergreep(1), babbel2: lettergreep(2), babbel3: lettergreep(3), babbel4: lettergreep(4),
  schrik0: kort(LAAG, (rate) => schrik(rate, 0)), schrik1: kort(LAAG, (rate) => schrik(rate, 1)),
  vogel0: fluit(0), vogel1: fluit(1), vogel2: fluit(2), vogel3: fluit(3),
} satisfies Record<string, Recept>;

type Vast = keyof typeof RECEPTEN;
/** Een vaste klank, of een uitvoering van een soort: naam, welke klank ervan en welke variant. */
export type Klanknaam = Vast | Pianoklank | Orgelklank | `${Soortnaam}/${number}/${number}`;
/** Eén snaar van de piano; zie `piano/snaar.ts`. */
type Pianoklank = `piano/${number}`;
/** Eén pijp, trom of bel van het draaiorgel; zie `orgel/pijp.ts`. */
type Orgelklank = `orgel/${Register}/${number}`;

export const soortklank = (soort: Soortnaam, klank = 0, variant = 0): Klanknaam => `${soort}/${klank}/${variant}`;

/** Alle uitvoeringen van alle klanken van een soort. */
export function klankenVan(soort: Soortnaam): Klanknaam[] {
  const { klanken, varianten } = SOORTEN[soort];
  return klanken.flatMap((_, klank) => Array.from({ length: varianten }, (__, variant) => soortklank(soort, klank, variant)));
}

export const KLANKNAMEN: readonly Klanknaam[] = [
  ...(Object.keys(RECEPTEN) as Vast[]), ...(Object.keys(SOORTEN) as Soortnaam[]).flatMap(klankenVan),
];

function orgelrecept(naam: string): Recept {
  const [, register, nr] = naam.split('/') as [string, Register, string];
  if (!isPijp(register)) return kort(NORMAAL, (rate) => slagklank(rate, register, Number(nr)));
  return kort(register === 'zang' ? NORMAAL : LAAG, (rate) => pijpklank(rate, register, Number(nr)));
}

export function recept(naam: Klanknaam): Recept {
  if (naam in RECEPTEN) return RECEPTEN[naam as Vast];
  if (naam.startsWith('piano/')) return kort(NORMAAL, (rate) => pianotoon(rate, Number(naam.slice(6))));
  if (naam.startsWith('orgel/')) return orgelrecept(naam);
  const [soort, klank, variant] = naam.split('/') as [Soortnaam, string, string];
  const { klanken, rate, aard } = SOORTEN[soort];
  return { rate, lus: aard === 'lus' || aard === 'rijdend', maak: (hz) => klanken[Number(klank)]!(hz, Number(variant)) };
}

export function maakKlank(naam: Klanknaam): Golf {
  const { rate, maak } = recept(naam);
  return maak(rate);
}

/** Wie de klanken op de achtergrond uitrekent; zie `rekenaar.ts`. */
export interface Aanvoer {
  /** Onwaar als het niet lukt; dan rekent de voorraad zelf. */
  werkt: () => boolean;
  vraag: (naam: Klanknaam) => void;
  /** Wat er sinds de vorige keer klaar is. */
  klaar: () => [Klanknaam, Golf][];
}

/** Zoveel geluid blijft bewaard; wat het langst niet klonk, gaat er als eerste uit. */
export const MAX_BYTES = 16 * 1024 * 1024;

/** Rekent een klank pas uit als hij voor het eerst nodig is, en bewaart hem zolang er plaats is. */
export function maakVoorraad(ctx: BaseAudioContext, aanvoer: Aanvoer | null = null, maxBytes = MAX_BYTES) {
  // Een Map onthoudt de volgorde: vooraan staat wat het langst niet gebruikt is.
  const klaar = new Map<Klanknaam, AudioBuffer>();
  const onderweg = new Set<Klanknaam>();
  let bytes = 0;
  const grootte = (buffer: AudioBuffer) => buffer.length * 4;

  function maakPlaats() {
    for (const [naam, buffer] of klaar) {
      if (bytes <= maxBytes || klaar.size === 1) return;
      klaar.delete(naam);
      bytes -= grootte(buffer);
    }
  }

  function bewaar(naam: Klanknaam, golf: Golf): AudioBuffer {
    const buffer = ctx.createBuffer(1, golf.length, recept(naam).rate);
    buffer.copyToChannel(golf, 0);
    onderweg.delete(naam);
    if (klaar.has(naam)) return klaar.get(naam)!;
    klaar.set(naam, buffer);
    bytes += grootte(buffer);
    maakPlaats();
    return buffer;
  }

  function vraag(naam: Klanknaam) {
    if (onderweg.has(naam)) return;
    onderweg.add(naam);
    if (aanvoer?.werkt()) aanvoer.vraag(naam);
  }

  return {
    haal(naam: Klanknaam): AudioBuffer {
      const buffer = klaar.get(naam);
      if (!buffer) return bewaar(naam, maakKlank(naam));
      klaar.delete(naam);
      klaar.set(naam, buffer);
      return buffer;
    },
    /** Waar als alles er is; wat mist, wordt vanaf nu uitgerekend. */
    heeft(namen: readonly Klanknaam[]): boolean {
      const mist = namen.filter((naam) => !klaar.has(naam));
      mist.forEach(vraag);
      return mist.length === 0;
    },
    /** Elk beeld: haalt op wat klaar is, of rekent er zelf hoogstens één uit. */
    werk() {
      aanvoer?.klaar().forEach(([naam, golf]) => bewaar(naam, golf));
      if (aanvoer?.werkt()) return;
      // Wat het laatst gevraagd is, is het dringendst.
      const naam = [...onderweg].at(-1);
      if (naam) bewaar(naam, maakKlank(naam));
    },
    bytes: () => bytes,
  };
}

export type Voorraad = ReturnType<typeof maakVoorraad>;
