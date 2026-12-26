import type { Golf } from '../klank/dsp';
import type { Bereik } from '../mix/plaatsing';
import type { Zone } from '../typen';

/** Een klank uit een rekenrecept. Een ander `zaad` geeft dezelfde klank net iets anders. */
export type Recept = (rate: number, zaad: number) => Golf;

export type Aard =
  /** Klinkt één keer. */
  | 'kort'
  /** Speelt door zolang het ding aan staat. */
  | 'lus'
  /** Af en toe, zolang het ding er is: een meeuw, een hamer. */
  | 'soms'
  /** Een voertuig: stilstaan en rijden klinken anders. */
  | 'rijdend';

export interface Soort {
  aard: Aard;
  /** In gewone taal: wat je hoort. */
  uitleg: string;
  /** Wat er in de wereld gebeurt als dit klinkt. */
  bij: string;
  klanken: readonly Recept[];
  /** Zoveel uitvoeringen, zodat je niet steeds precies hetzelfde hoort. */
  varianten: number;
  /** Hertz; laag scheelt geheugen als er geen hoge tonen in zitten. */
  rate: number;
  bereik: Bereik;
  volume: number;
  belang: number;
  zone: Zone;
  /** Alleen bij `soms`: kortste en langste stilte ertussen, in seconden. */
  stilte?: readonly [number, number];
  /** Een signaal moet altijd gelijk klinken, zoals een piep of bel. */
  vast?: boolean;
  /** Alleen bij `rijdend`: snelheid waarbij het op zijn hardst is, in meters per seconde. */
  top?: number;
  /** Hoeveel hoger een motor gaat draaien, of bij een `lus` hoeveel sneller hij klinkt als `sterkte` stijgt. */
  toeren?: number;
}

type Extra = Partial<Pick<Soort, 'varianten' | 'rate' | 'belang' | 'zone' | 'vast' | 'stilte' | 'top' | 'toeren'>>;
export const [LAAG, NORMAAL] = [16_000, 24_000];
/** [van dichtbij, niet meer te horen, volume] */
type Hoorbaar = readonly [dichtbij: number, ver: number, volume: number];

function soort<A extends Aard>(aard: A, varianten: number, belang: number) {
  return (
    uitleg: string, bij: string, [dichtbij, ver, volume]: Hoorbaar, klank: Recept | readonly Recept[], extra: Extra = {},
  ): Soort & { aard: A } => ({
    aard, uitleg, bij, klanken: typeof klank === 'function' ? [klank] : klank, varianten: extra.vast ? 1 : varianten,
    rate: NORMAAL, bereik: { dichtbij, ver }, volume, belang, zone: 'station', ...extra,
  });
}

export const kort = soort('kort', 3, 1);
export const lus = soort('lus', 1, 0.9);
export const soms = soort('soms', 3, 0.9);
export const rijdend = soort('rijdend', 1, 1.3);
