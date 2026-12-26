import type { Prio, Priotaak } from '../typen.ts';

export const MAX_WENS = 140;
export const MAX_WENSEN = 40;

export interface Wens {
  id: string;
  tekst: string;
  tijd: string;
}
/** Wat de eigenaar koos. Staat in de database als `prio/<rol>`. */
export interface Keuze {
  volgorde: string[];
  wensen: Wens[];
  gewijzigd: string;
}
export interface Regel extends Priotaak {
  /** Zelf toegevoegd door de eigenaar, en nog niet door de agent overgenomen. */
  wens: boolean;
}

export const GEEN_KEUZE: Keuze = { volgorde: [], wensen: [], gewijzigd: '' };

/** Zo heet de rol in bestandsnamen en in de database. De Code Keurmeester heet daar kortweg `code`. */
export const prioSleutel = (rol: string) =>
  rol
    .toLowerCase()
    .replace(/[ -]?keurmeester$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * De lijst van de agent in de volgorde van de eigenaar. Wat de eigenaar nog niet zag, komt achteraan;
 * wat niet meer bestaat, telt niet mee. Neemt een agent een wens over, dan geldt wat de agent erover zegt.
 */
export function ordenen({ taken }: Pick<Prio, 'taken'>, { volgorde, wensen }: Keuze): { lijst: Regel[]; klaar: Regel[] } {
  const bekend = new Set(taken.map(({ id }) => id));
  const eigen = wensen.filter(({ id }) => !bekend.has(id)).map(({ id, tekst }): Regel => ({ id, tekst, stand: 'open', wens: true }));
  const alles = [...taken.map((taak): Regel => ({ ...taak, wens: false })), ...eigen];
  const plek = new Map(volgorde.map((id, i) => [id, i]));
  const rang = ({ id }: Regel) => plek.get(id) ?? volgorde.length;
  return {
    lijst: alles.filter(({ stand }) => stand !== 'klaar').sort((a, b) => rang(a) - rang(b)),
    klaar: alles.filter(({ stand }) => stand === 'klaar'),
  };
}

/** Wat de agent al overnam, staat in diens eigen lijst; de wens zelf is dan niet meer nodig. */
export const openWensen = ({ taken }: Pick<Prio, 'taken'>, { wensen }: Keuze): Wens[] =>
  wensen.filter(({ id }) => !taken.some((taak) => taak.id === id));

export function verplaats(ids: string[], id: string, naar: number): string[] {
  const rest = ids.filter((ander) => ander !== id);
  return rest.toSpliced(Math.max(0, Math.min(rest.length, naar)), 0, id);
}

export const metWens = (keuze: Keuze, wens: Wens, ids: string[]): Keuze => ({
  ...keuze,
  volgorde: [...ids, wens.id],
  wensen: [...keuze.wensen, wens],
});
export const zonderWens = (keuze: Keuze, id: string, ids: string[]): Keuze => ({
  ...keuze,
  volgorde: ids.filter((ander) => ander !== id),
  wensen: keuze.wensen.filter((wens) => wens.id !== id),
});

const isTekst = (waarde: unknown, max: number): waarde is string =>
  typeof waarde === 'string' && waarde.length > 0 && waarde.length <= max;
const isTijd = (waarde: unknown): waarde is string => typeof waarde === 'string' && !Number.isNaN(Date.parse(waarde));

function keurWens(waarde: unknown): Wens[] {
  const { id, tekst, tijd } = (waarde ?? {}) as Partial<Record<keyof Wens, unknown>>;
  return isTekst(id, 80) && isTekst(tekst, MAX_WENS) && isTijd(tijd) ? [{ id, tekst, tijd }] : [];
}

/** Keurt een keuze uit de database. Een kapotte wens valt weg; klopt het geheel niet, dan is er geen keuze. */
export function keurKeuze(gegevens: unknown): Keuze | undefined {
  const { volgorde, wensen, gewijzigd } = (gegevens ?? {}) as Partial<Record<keyof Keuze, unknown>>;
  if (!Array.isArray(volgorde) || !Array.isArray(wensen) || !isTijd(gewijzigd)) return undefined;
  return {
    volgorde: [...new Set(volgorde.filter((id): id is string => isTekst(id, 80)))].slice(0, 300),
    wensen: wensen.slice(0, MAX_WENSEN).flatMap(keurWens),
    gewijzigd,
  };
}
