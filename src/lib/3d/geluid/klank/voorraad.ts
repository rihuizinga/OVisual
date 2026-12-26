import type { Golf } from './dsp';
import { fluitje, koffie, luchtstoot, telefoon } from './ding';
import { babbel, bank, geroezemoes, koffertik, rolkoffer, voetstap, type Ondergrond } from './mensen';
import { kaartpiep, liftbel, liftmotor, poortje, roltrap, stationsgong, treingong, ventilatie } from './station';
import { deurpiep, gerommel, lasklap, railzang, rempiep, rollen, schuifdeur, stationair } from './trein';
import { druppels, regenruis, vogel, wind } from './weer';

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
  fluitje: kort(NORMAAL, fluitje), telefoon: kort(NORMAAL, telefoon), koffie: kort(NORMAAL, koffie), bank: kort(NORMAAL, bank),
  lasklap: kort(LAAG, lasklap), deurpiep: kort(NORMAAL, deurpiep),
  deurOpen: kort(NORMAAL, (rate) => schuifdeur(rate, false)), deurDicht: kort(NORMAAL, (rate) => schuifdeur(rate, true)),
  liftbel: kort(NORMAAL, liftbel), kaartpiep: kort(NORMAAL, kaartpiep), poortje: kort(LAAG, poortje),
  stationsgong: kort(NORMAAL, stationsgong), treingong: kort(NORMAAL, treingong),
  steen1: stap('steen', 1), steen2: stap('steen', 2), steen3: stap('steen', 3),
  tegel1: stap('tegel', 1), tegel2: stap('tegel', 2), tegel3: stap('tegel', 3),
  metaal1: stap('metaal', 1), metaal2: stap('metaal', 2), metaal3: stap('metaal', 3),
  tapijt1: stap('tapijt', 1), tapijt2: stap('tapijt', 2), tapijt3: stap('tapijt', 3),
  babbel0: lettergreep(0), babbel1: lettergreep(1), babbel2: lettergreep(2), babbel3: lettergreep(3), babbel4: lettergreep(4),
  vogel0: fluit(0), vogel1: fluit(1), vogel2: fluit(2), vogel3: fluit(3),
} satisfies Record<string, Recept>;

export type Klanknaam = keyof typeof RECEPTEN;
export const KLANKNAMEN = Object.keys(RECEPTEN) as Klanknaam[];
export const recept = (naam: Klanknaam): Recept => RECEPTEN[naam];
export const maakKlank = (naam: Klanknaam): Golf => RECEPTEN[naam].maak(RECEPTEN[naam].rate);

/** Waar de klanken vandaan komen als iemand anders ze uitrekent; zie `rekenaar.ts`. */
export interface Aanvoer {
  /** Wat er sinds de vorige keer bij kwam. */
  klaar: () => [Klanknaam, Golf][];
  /** Waar zolang er nog klanken komen. */
  bezig: () => boolean;
}

/** Bewaart elke klank één keer. Zonder aanvoer rekent hij ze zelf uit, hoogstens één lus per beeld. */
export function maakVoorraad(ctx: BaseAudioContext, aanvoer: Aanvoer | null = null) {
  const klaar = new Map<Klanknaam, AudioBuffer>();
  const gevraagd = new Set<Klanknaam>();

  function bewaar(naam: Klanknaam, golf: Golf): AudioBuffer {
    const buffer = ctx.createBuffer(1, golf.length, recept(naam).rate);
    buffer.copyToChannel(golf, 0);
    klaar.set(naam, buffer);
    gevraagd.delete(naam);
    return buffer;
  }

  return {
    haal: (naam: Klanknaam): AudioBuffer => klaar.get(naam) ?? bewaar(naam, maakKlank(naam)),
    /** Waar als alles er is; anders komt het bij de volgende keren `werk`. */
    heeft(namen: readonly Klanknaam[]): boolean {
      const mist = namen.filter((naam) => !klaar.has(naam));
      mist.forEach((naam) => gevraagd.add(naam));
      return mist.length === 0;
    },
    werk() {
      aanvoer?.klaar().forEach(([naam, golf]) => bewaar(naam, golf));
      const [naam] = gevraagd;
      if (naam && !aanvoer?.bezig()) bewaar(naam, maakKlank(naam));
    },
  };
}

export type Voorraad = ReturnType<typeof maakVoorraad>;
