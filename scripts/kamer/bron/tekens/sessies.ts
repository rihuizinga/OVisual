import type { Draait } from '../../typen.ts';

export interface Sessies {
  tijd: string;
  rollen: Record<string, Draait>;
}
export const GEEN_SESSIES: Sessies = { tijd: '', rollen: {} };

const WOORDEN: Record<Draait, 1> = { ja: 1, nee: 1, uit: 1 };

/** Leest `bus=ja schoonmaak=uit`. Meer dan een rol en één woord past er niet in, dus lekt er ook niets mee. */
export function leesSessies(delen: string[], nu: string): Sessies {
  const paren = delen.map((deel) => {
    const [, rol, woord] = /^([a-z0-9][a-z0-9-]{0,30})=([a-z]+)$/.exec(deel) ?? [];
    if (!rol || !woord || !Object.hasOwn(WOORDEN, woord)) throw new Error('Schrijf per rol: naam=ja, naam=nee of naam=uit.');
    return [rol, woord as Draait] as const;
  });
  return { tijd: nu, rollen: Object.fromEntries(paren) };
}
