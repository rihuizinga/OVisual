import type { Toeval } from '@/lib/rekenen/toeval';
import type { Stoelplek } from '../plan/typen';

export type Bezigheid = 'telefoon' | 'koffie' | 'raam' | 'rust' | 'praat';

/** Iemand op een vaste stoel; `stoel` is het nummer in de indeling van de trein. */
export interface Zitter extends Pick<Stoelplek, 'langs' | 'opzij' | 'hoogte' | 'kijk'> {
  stoel: number;
  bezig: Bezigheid;
  /** De stoel van wie naast je zit en met je praat. */
  maat: number | null;
  /** Van 0 tot 1: zo doet niet iedereen op hetzelfde moment hetzelfde. */
  eigen: number;
}

/** Zoveel van de stoelen is bezet in een drukke spits; een schatting, en rustig genoeg om zelf altijd te kunnen zitten. */
const VOL = 0.3;
const MINSTE = 0.03;
/** Ook 's nachts zit er in elk stuk van de trein en op elke verdieping iemand, zodat je nooit door een lege wagon loopt. */
const [STUK_M, PER_STUK, STUK_STOELEN] = [9, 2, 6];
/** Zo vaak reist iemand met een ander. */
const SAMEN = 0.25;
/** Wie alleen reist, kiest liever geen stoel naast een ander. */
const LIEVER_ALLEEN = 0.85;
const NAAST_M = 0.75;
const ALLEEN: readonly Bezigheid[] = ['telefoon', 'telefoon', 'telefoon', 'raam', 'raam', 'rust', 'koffie'];

const zitNaast = (a: Stoelplek, b: Stoelplek) =>
  Math.abs(a.langs - b.langs) < 0.15 && Math.abs(a.hoogte - b.hoogte) < 0.1 && Math.abs(a.opzij - b.opzij) < NAAST_M &&
  a.kijk[0] === b.kijk[0] && a.kijk[1] === b.kijk[1];

/** Het stuk van de trein waar een stoel staat, op zijn eigen verdieping. */
const stukVan = ({ langs, hoogte }: Stoelplek) => `${Math.floor(langs / STUK_M)} ${Math.round(hoogte)}`;

/** De eerste stoelen van elk stuk, in de volgorde van `rij`; een paar losse stoelen tellen niet als stuk. */
function minstens(stoelen: readonly Stoelplek[], rij: readonly number[]): number[] {
  const stukken = new Map<string, number[]>();
  for (const stoel of rij) {
    const stuk = stukVan(stoelen[stoel]!);
    stukken.set(stuk, [...(stukken.get(stuk) ?? []), stoel]);
  }
  return [...stukken.values()].flatMap((stuk) => (stuk.length < STUK_STOELEN ? [] : stuk.slice(0, PER_STUK)));
}

/** Alle stoelen in een vaste, willekeurige volgorde. */
function schud(aantal: number, toeval: Toeval): number[] {
  const rij = Array.from({ length: aantal }, (_, i) => i);
  for (let i = aantal - 1; i > 0; i--) {
    const j = Math.floor(toeval() * (i + 1));
    [rij[i], rij[j]] = [rij[j]!, rij[i]!];
  }
  return rij;
}

/**
 * Verdeelt mensen over de stoelen. `drukte` loopt van 0 (nacht) tot 1 (spits) en is een schatting. Met hetzelfde toeval zitten altijd
 * dezelfde stoelen vol, dus wie wegloopt en terugkomt ziet dezelfde mensen.
 */
export function kiesZitters(stoelen: readonly Stoelplek[], drukte: number, toeval: Toeval): Zitter[] {
  const nodig = Math.round(stoelen.length * Math.max(MINSTE, Math.min(1, drukte) * VOL));
  const bezet = new Map<number, Zitter>();
  const zet = (stoel: number, bezig: Bezigheid, maat: number | null) => {
    const { langs, opzij, hoogte, kijk } = stoelen[stoel]!;
    bezet.set(stoel, { stoel, langs, opzij, hoogte, kijk, bezig, maat, eigen: toeval() });
  };
  const alleen = () => ALLEEN[Math.floor(toeval() * ALLEEN.length)]!;
  const rij = schud(stoelen.length, toeval);
  for (const stoel of minstens(stoelen, rij)) zet(stoel, alleen(), null);
  for (const stoel of rij) {
    if (bezet.size >= nodig) break;
    if (bezet.has(stoel)) continue;
    const ernaast = stoelen.findIndex((ander, i) => i !== stoel && zitNaast(stoelen[stoel]!, ander));
    if (bezet.has(ernaast) && toeval() < LIEVER_ALLEEN) continue;
    if (ernaast >= 0 && !bezet.has(ernaast) && nodig - bezet.size >= 2 && toeval() < SAMEN) {
      zet(stoel, 'praat', ernaast);
      zet(ernaast, 'praat', stoel);
    } else {
      zet(stoel, alleen(), null);
    }
  }
  return [...bezet.values()].sort((a, b) => a.langs - b.langs);
}
