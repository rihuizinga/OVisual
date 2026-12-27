import type { Bedienbaar } from '../typen';

const EERST_NEER = 'Een fiets mag niet mee in de bus of tram. Zet eerst je fiets neer.';

/** Met een fiets bij je kun je hier niet in: wie het toch probeert, hoort waarom. Je hoeft er niet voor te lopen. */
export const metFiets = (deuren: readonly Bedienbaar[], bijMelding: (tekst: string) => void): Bedienbaar[] => deuren.map((deur) => ({
  ...deur, sta: undefined,
  handelingen: () => deur.handelingen().map(({ id, naam }) => ({ id, naam, doe: () => bijMelding(EERST_NEER) })),
}));

/** Zo langzaam loop je als je bij de deur wacht, en niet alleen langsloopt. */
const STIL_MS = 0.3;

/**
 * Met een fiets kijk je langs je stuur, en dan valt de deur van de bus vaak buiten beeld. Sta je ernaast, dan zeggen we het
 * daarom vanzelf, één keer per deur.
 */
export function maakFietsmelding(bijMelding: (tekst: string) => void) {
  let gezegd = '';
  return ([deur]: readonly Bedienbaar[], snelheid: number) => {
    if (!deur || deur.id === gezegd || Math.abs(snelheid) > STIL_MS) return;
    gezegd = deur.id;
    bijMelding(EERST_NEER);
  };
}
