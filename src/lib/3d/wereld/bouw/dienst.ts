import type { Omgeving } from '@/lib/gesprek';
import type { Poortgang } from '@/lib/3d/wereld/gebruik/poortgang';
import type { Vervoer } from './vervoer';

/** Wat de conducteur onderweg van je weet. */
export const dienstomgeving = (halte: Vervoer, { ingecheckt }: Poortgang, controle = false): Partial<Omgeving> => {
  const rit = halte.rit();
  if (!rit) return {};
  return { rijdt: true, volgendeStop: rit.volgende.naam, ingecheckt: ingecheckt(), ...(controle && { gebeurt: ['kaartcontrole'] }) };
};
