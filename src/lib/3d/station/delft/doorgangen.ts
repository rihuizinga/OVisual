import type { Punt } from '../../spoor/spoorpad';
import { POORT_DIEP_M } from '../poortjes/maten';
import { rechthoek } from '../basis/stelsel';

/** Lijn poortjes tussen de openbare hal en de roltrappen. Tussen twee kasten blijft 0,8 meter vrij, in de brede doorgang 1,1 meter. */
export const POORTEN = { u: -24.1, van: -7.7, tussen: 1, aantal: 13, breed: 1.3, kast: 0.2 };

/** Vrije ruimte van elke doorgang; de laatste is de brede. */
export const DOORGANGEN: readonly (readonly [van: number, tot: number])[] = Array.from({ length: POORTEN.aantal + 1 }, (_, i) => {
  const begin = POORTEN.van + i * POORTEN.tussen;
  return [begin, begin + (i === POORTEN.aantal ? POORTEN.breed : POORTEN.tussen)] as const;
});
/** Elke doorgang heeft een eigen vloer, zodat een reiziger er precies tussendoor loopt. */
const HALVLOEREN: Punt[][] = DOORGANGEN.map(([a, b]) =>
  rechthoek(a + POORTEN.kast / 2, POORTEN.u - POORT_DIEP_M, b - POORTEN.kast / 2, POORTEN.u + POORT_DIEP_M),
);

/**
 * De liften gaan van de openbare hal rechtstreeks naar het perron. Daarom staat voor elke lift één breed poortje, met glas eromheen.
 * Hoe dat in het echt is opgelost weten we niet; dit is onze keuze.
 */
export const LIFTPOORT = { v: 14.7, u: 4.2, half: 0.65, hok: 1.5, begin: 12.2 };
const LIFTVLOEREN: Punt[][] = [-1, 1].map((kant) => {
  const [a, b] = [kant * LIFTPOORT.v - POORT_DIEP_M, kant * LIFTPOORT.v + POORT_DIEP_M];
  const half = LIFTPOORT.half - POORTEN.kast / 2;
  return rechthoek(a, LIFTPOORT.u - half, b, LIFTPOORT.u + half);
});
/** Onder een poortje ligt alleen zijn eigen vloer, anders loop je over de halvloer langs een dicht poortje. */
export const POORTVLOEREN: Punt[][] = [...HALVLOEREN, ...LIFTVLOEREN];
