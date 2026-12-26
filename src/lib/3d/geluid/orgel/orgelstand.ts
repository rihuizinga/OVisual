import { WIJSJES, type Wijsje } from './wijsjes';
import { zetVoorOrgel, type Zetting } from './zetting';

/** Zo lang is het stil tussen twee wijsjes; dan rammelt het mansbakje. */
export const PAUZE_S = 7;

const klaar = new Map<Wijsje, Zetting>();
/** Rekent een wijsje pas uit als het nodig is. */
export function zettingVan(nr: number): Zetting & { tempo: number } {
  const wijsje = WIJSJES[((nr % WIJSJES.length) + WIJSJES.length) % WIJSJES.length]!;
  const zetting = klaar.get(wijsje) ?? zetVoorOrgel(wijsje);
  klaar.set(wijsje, zetting);
  return { ...zetting, tempo: wijsje.tempo };
}

export interface Orgelstand {
  /** Welk wijsje van `WIJSJES`. */
  wijsje: number;
  speelt: boolean;
  /** Tellen sinds het begin van dit wijsje, met cijfers achter de komma: hierop bewegen de poppen. */
  maat: number;
}

const duurVan = (nr: number) => {
  const { tellen, tempo } = zettingVan(nr);
  return (tellen * 60) / tempo;
};

/** Waar het orgel is na zoveel seconden. Muziek en poppen lezen allebei dit, dus ze lopen altijd gelijk. */
export function orgelstand(sec: number): Orgelstand {
  const rondje = WIJSJES.reduce((som, _, nr) => som + duurVan(nr) + PAUZE_S, 0);
  let over = ((sec % rondje) + rondje) % rondje;
  let wijsje = 0;
  while (wijsje < WIJSJES.length - 1 && over >= duurVan(wijsje) + PAUZE_S) over -= duurVan(wijsje++) + PAUZE_S;
  const speelt = over < duurVan(wijsje);
  return { wijsje, speelt, maat: speelt ? (over * zettingVan(wijsje).tempo) / 60 : 0 };
}
