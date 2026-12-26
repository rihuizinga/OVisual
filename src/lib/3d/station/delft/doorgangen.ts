import type { Punt } from '../../spoor/spoorpad';
import { rechthoek } from '../basis/stelsel';

/** Lijn poortjes tussen de openbare hal en de roltrappen. Tussen twee kasten blijft 0,8 meter vrij, in de brede doorgang 1,1 meter. */
export const POORTEN = { u: -24.1, van: -7.7, tussen: 1, aantal: 13, breed: 1.3, kast: 0.2 };

/** Vrije ruimte van elke doorgang; de laatste is de brede. */
export const DOORGANGEN: readonly (readonly [van: number, tot: number])[] = Array.from({ length: POORTEN.aantal + 1 }, (_, i) => {
  const begin = POORTEN.van + i * POORTEN.tussen;
  return [begin, begin + (i === POORTEN.aantal ? POORTEN.breed : POORTEN.tussen)] as const;
});
/** Elke doorgang heeft een eigen vloer, zodat een reiziger er precies tussendoor loopt. */
export const POORTVLOEREN: Punt[][] = DOORGANGEN.map(([a, b]) =>
  rechthoek(a + POORTEN.kast / 2, POORTEN.u - 1.1, b - POORTEN.kast / 2, POORTEN.u + 1.1),
);
