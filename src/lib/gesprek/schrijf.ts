import type { Gebaar, Gezicht } from '@/lib/3d/wereld/typen';
import type { Gesprek, Keuze, Knoop, Kop } from './typen';

type Stemming = Gezicht | `${Gezicht}/${Gebaar}`;

/**
 * Korte schrijfwijze: eerst het gezicht, dan de tekstballonnen, en als laatste de antwoorden met de knoop waar ze heen gaan.
 * `'antwoord': ['knoop', 'reactie']` laat de ander eerst op dat antwoord reageren.
 * Een einde heeft geen antwoorden, maar soms `{ weerzien }`: wat iemand zegt als je hem later terugziet.
 */
export type RuweKnoop<K extends string> =
  | readonly [Stemming, ...string[]]
  | readonly [Stemming, ...string[], { weerzien: string }]
  | readonly [Stemming, ...string[], Readonly<Record<string, K | readonly [K, string]>>];

const keuze = ([tekst, doel]: [string, string | readonly [string, string]]): Keuze =>
  typeof doel === 'string' ? { tekst, naar: doel } : { tekst, naar: doel[0], reactie: doel[1] };

function pakUit(ruw: readonly (string | object)[]): Knoop {
  const [stemming, ...rest] = ruw;
  const [gezicht, gebaar] = (stemming as string).split('/') as [Gezicht, Gebaar?];
  const slot = rest.find((deel) => typeof deel === 'object') as
    Record<string, string | readonly [string, string]> | undefined;
  const zegt = rest.filter((deel) => typeof deel === 'string');
  const basis = { zegt, gezicht, ...(gebaar && { gebaar }) };
  if (!slot) return { ...basis, keuzes: [] };
  if ('weerzien' in slot) return { ...basis, keuzes: [], weerzien: slot.weerzien as string };
  return { ...basis, keuzes: Object.entries(slot).map(keuze) };
}

/** TypeScript controleert dat elk antwoord naar een bestaande knoop gaat. Elk gesprek begint bij `begin`. */
export function gesprek<K extends string>(
  id: string, kop: Kop, knopen: { begin: unknown } & Record<K, RuweKnoop<NoInfer<K>>>,
): Gesprek {
  const paren = Object.entries(knopen).map(([naam, ruw]) => [naam, pakUit(ruw as readonly (string | object)[])] as const);
  return { id, ...kop, knopen: Object.fromEntries(paren) };
}
