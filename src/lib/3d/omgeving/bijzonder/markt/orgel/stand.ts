import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { orgelstand, type Orgelstand } from '../../../../geluid/orgel/orgelstand';

/** Langer dan een echt draaiorgel: het is een uitje op de kaart, dus ook wie 's avonds speelt, hoort het. Alleen 's nachts is het stil. */
const [OPEN, DICHT] = [8, 23];

/** Welk wijsje het orgel nu speelt en op welke tel het is. Muziek en poppen lezen allebei dit. */
export function orgelNu(moment = Date.now()): Orgelstand {
  const uur = Number(nederlandseTijd(new Date(moment)).tijd.slice(0, 2));
  const stand = orgelstand(moment / 1000);
  return uur >= OPEN && uur < DICHT ? stand : { ...stand, speelt: false };
}
