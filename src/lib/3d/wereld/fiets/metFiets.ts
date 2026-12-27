import type { Bedienbaar } from '../typen';

const EERST_NEER = 'Een fiets mag niet mee in de bus of tram. Zet eerst je fiets neer.';

/** Met een fiets bij je kun je hier niet in: wie het toch probeert, hoort waarom. Je hoeft er niet voor te lopen. */
export const metFiets = (deuren: readonly Bedienbaar[], bijMelding: (tekst: string) => void): Bedienbaar[] => deuren.map((deur) => ({
  ...deur, sta: undefined,
  handelingen: () => deur.handelingen().map(({ id, naam }) => ({ id, naam, doe: () => bijMelding(EERST_NEER) })),
}));
