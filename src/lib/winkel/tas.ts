import type { Afvalsoort } from '../3d/wereld/afval/afval';
import { metHoofdletter, product, zoekProduct } from './producten';

export interface Tasding {
  id: number;
  product: string;
  /** Happen of slokken die er nog in zitten. */
  over: number;
  /** Suiker erin gedaan. */
  suiker?: true;
}

export interface Tasinhoud {
  dingen: readonly Tasding[];
  /** Leeg en klaar voor de prullenbak. */
  afval: readonly Afvalsoort[];
}

export const LEGE_TAS: Tasinhoud = { dingen: [], afval: [] };
const [MEESTE_DINGEN, MEESTE_AFVAL] = [24, 24];
const AFVALSOORTEN: readonly string[] = ['beker', 'blikje', 'flesje', 'krant', 'bonnetje', 'zakje', 'wikkel'] satisfies Afvalsoort[];

const isGetal = (waarde: unknown): waarde is number => typeof waarde === 'number' && Number.isInteger(waarde) && waarde > 0;

function leesDing(waarde: unknown): Tasding | null {
  if (typeof waarde !== 'object' || waarde === null) return null;
  const { id, product: naam, over, suiker } = waarde as Record<string, unknown>;
  const soort = typeof naam === 'string' ? zoekProduct(naam) : null;
  if (!soort || !isGetal(id) || !isGetal(over)) return null;
  return { id, product: soort.id, over: Math.min(over, soort.happen), ...(suiker === true && { suiker }) };
}

/** Leest een bewaarde tas. Wat niet klopt valt weg; de rest blijft. */
export function leesTas(waarde: unknown): Tasinhoud {
  if (typeof waarde !== 'object' || waarde === null || (waarde as { versie?: unknown }).versie !== 1) return LEGE_TAS;
  const { dingen, afval } = waarde as Record<string, unknown>;
  const gezien = new Set<number>();
  const goed = (Array.isArray(dingen) ? dingen : []).map(leesDing)
    .filter((ding): ding is Tasding => ding !== null && !gezien.has(ding.id) && Boolean(gezien.add(ding.id)));
  const rest = (Array.isArray(afval) ? afval : []).filter((soort): soort is Afvalsoort => AFVALSOORTEN.includes(soort));
  return { dingen: goed.slice(0, MEESTE_DINGEN * 2), afval: rest.slice(0, MEESTE_AFVAL) };
}

export const schrijfTas = (tas: Tasinhoud) => ({ versie: 1, ...tas });

/** Wat je hebt gekocht. Eten en drinken gaat in happen en slokken; daarna houd je afval over. */
export function maakTas(begin: Tasinhoud = LEGE_TAS, bijWijziging?: (tas: Tasinhoud) => void) {
  let tas = begin;
  let volgend = Math.max(0, ...begin.dingen.map(({ id }) => id)) + 1;
  const zet = (nieuw: Tasinhoud) => {
    tas = nieuw;
    bijWijziging?.(tas);
  };
  const zoek = (id: number) => tas.dingen.find((ding) => ding.id === id) ?? null;
  const zonder = (id: number) => tas.dingen.filter((ding) => ding.id !== id);

  return {
    inhoud: () => tas,
    vol: () => tas.dingen.length >= MEESTE_DINGEN,
    /** Hoeveel er nog bij past; vraag dit voordat iemand betaalt. */
    ruimte: () => Math.max(0, MEESTE_DINGEN - tas.dingen.length),
    /** Stopt aankopen in je tas. Wat betaald is gaat er altijd in: er verdwijnt nooit iets. */
    stop(...producten: string[]) {
      const nieuw = producten.map((id) => ({ id: volgend++, product: id, over: product(id).happen }));
      zet({ ...tas, dingen: [...tas.dingen, ...nieuw] });
    },
    /** Eén hap of slok. Is het op, dan komt het afval vrij. */
    neemHap(id: number): { op: boolean; afval: Afvalsoort | null } | null {
      const ding = zoek(id);
      if (!ding || product(ding.product).manier === 'bewaren') return null;
      if (ding.over > 1) {
        zet({ ...tas, dingen: tas.dingen.map((een) => (een === ding ? { ...ding, over: ding.over - 1 } : een)) });
        return { op: false, afval: null };
      }
      const { afval } = product(ding.product);
      zet({ dingen: zonder(id), afval: afval ? [...tas.afval, afval].slice(-MEESTE_AFVAL) : tas.afval });
      return { op: true, afval };
    },
    /** Suiker in iets warms te drinken. */
    zoet: (id: number) => zet({ ...tas, dingen: tas.dingen.map((ding) => (ding.id === id ? { ...ding, suiker: true } : ding)) }),
    /** Weggeven; geeft het product terug voor wie het krijgt. */
    geefWeg(id: number): string | null {
      const ding = zoek(id);
      if (ding) zet({ ...tas, dingen: zonder(id) });
      return ding?.product ?? null;
    },
    /** Het bonnetje, of een uitgelezen krant. */
    houdAfval: (soort: Afvalsoort) => zet({ ...tas, afval: [...tas.afval, soort].slice(-MEESTE_AFVAL) }),
    /** Haalt één stuk afval uit je tas, om in je hand te nemen. */
    pakAfval(): Afvalsoort | null {
      const [eerste, ...rest] = tas.afval;
      if (eerste) zet({ ...tas, afval: rest });
      return eerste ?? null;
    },
  };
}

export type Tas = ReturnType<typeof maakTas>;

/** Hoe vol het nog is, van 0 tot 1; zo krimpt het in je hand. */
export const deelOver = ({ product: id, over }: Tasding) => over / product(id).happen;

export function hapnaam({ product: id, suiker }: Tasding): string {
  const { manier, naam: gewoon } = product(id);
  const naam = suiker ? `${gewoon} met suiker` : gewoon;
  return manier === 'drinken' ? `Slok ${naam}` : manier === 'eten' ? `Hap ${naam}` : metHoofdletter(naam);
}
