import type { Toetsuitslag } from '../typen.ts';

// eslint-disable-next-line no-control-regex
const KLEURCODES = /\u001b\[[0-9;]*m/g;

/** Leest de slotregel van Vitest: "Tests  2 failed | 120 passed (122)". Niet duidelijk: `undefined`. */
export function leesToetsuitslag(uitvoer: string): Toetsuitslag | undefined {
  const regels = uitvoer.replace(KLEURCODES, '').match(/^\s*Tests\s+.*\(\d+\)\s*$/gm);
  const laatste = regels?.at(-1);
  if (!laatste) return undefined;
  const aantal = (woord: string) => Number(new RegExp(`(\\d+) ${woord}`).exec(laatste)?.[1] ?? 0);
  return { geslaagd: aantal('passed'), mislukt: aantal('failed') };
}
