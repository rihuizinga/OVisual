import type { Stand } from './motor';

/** Wat je afspreekt met wie iets van je wil, van de NS tot een toerist. Zo heet ook de knoop waar het gesprek eindigt. */
export const UITKOMSTEN = {
  zwartrijden: ['inchecken', 'kaartje', 'boete', 'smoes'],
  fietsdiefstal: ['teruggeven', 'geleend', 'doorfietsen'],
  fietsTerug: ['teruggeven', 'geleend', 'doorfietsen'],
  kinderwagenTrap: ['tillen', 'lift', 'door'],
  wegvraag: ['goed', 'fout', 'onbekend'],
  verloren: ['terug', 'hou'],
  zitplaats: ['opstaan', 'blijven'],
} as const;
export type Uitkomst = (typeof UITKOMSTEN)[keyof typeof UITKOMSTEN][number];

const ALLE: readonly string[] = Object.values(UITKOMSTEN).flat();

/**
 * Wat er nu moet gebeuren, of null zolang jullie nog praten. Bij `smoes` kom je er zonder iets vanaf.
 * `door`: je helpt niet en loopt verder. `goed` en `fout`: zo wees je de weg.
 * `geleend`: je mag nog een klein stukje en brengt de fiets dan zelf terug.
 */
export function uitkomstVan({ knoop, klaar }: Pick<Stand, 'knoop' | 'klaar'>): Uitkomst | null {
  return klaar === 'einde' && ALLE.includes(knoop) ? (knoop as Uitkomst) : null;
}
