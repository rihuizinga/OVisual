import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { orgelstand, type Orgelstand } from '../../../../geluid/orgel/orgelstand';

/** Van tien tot zes; daarbuiten staat het orgel stil. De tijden zijn geschat. */
const [OPEN, DICHT] = [10, 18];

/** Welk wijsje het orgel nu speelt en op welke tel het is. Muziek en poppen lezen allebei dit. */
export function orgelNu(moment = Date.now()): Orgelstand {
  const uur = Number(nederlandseTijd(new Date(moment)).tijd.slice(0, 2));
  const stand = orgelstand(moment / 1000);
  return uur >= OPEN && uur < DICHT ? stand : { ...stand, speelt: false };
}
