import type { Stand } from './motor';

/** Wat je afspreekt met de NS, een agent of de eigenaar van een fiets. Zo heet ook de knoop waar het gesprek eindigt. */
export const UITKOMSTEN = {
  zwartrijden: ['inchecken', 'kaartje', 'boete', 'smoes'],
} as const;
export type Uitkomst = (typeof UITKOMSTEN)[keyof typeof UITKOMSTEN][number];

const ALLE: readonly string[] = Object.values(UITKOMSTEN).flat();

/** Wat er nu moet gebeuren, of null zolang jullie nog praten. Bij `smoes` kom je er zonder iets vanaf. */
export function uitkomstVan({ knoop, klaar }: Pick<Stand, 'knoop' | 'klaar'>): Uitkomst | null {
  return klaar === 'einde' && ALLE.includes(knoop) ? (knoop as Uitkomst) : null;
}
