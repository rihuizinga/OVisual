import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { seizoenOp } from './seizoen';

/** Hoeveel mensen er per uur op één stukje terras zitten, vanaf middernacht. Geschat; niemand telt dit. */
const PER_UUR = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 5, 5, 4, 4, 5, 6, 7, 7, 6, 5, 3, 0] as const;

/** Zo druk klinkt een terras op dit moment. In de winter half zo druk, en als het regent zit er niemand. */
export function terrasdrukte(nu: number, nat: number): number {
  if (nat > 0) return 0;
  const uur = Number(nederlandseTijd(new Date(nu)).tijd.slice(0, 2));
  return Math.ceil(PER_UUR[uur]! / (seizoenOp(nu).winter ? 2 : 1));
}
