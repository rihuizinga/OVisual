import { leesUiterlijk, STANDAARD, type Uiterlijk } from './uiterlijk';

const SLEUTEL = 'ovisual.personage';

function leesBewaard(): Uiterlijk | null {
  try {
    return leesUiterlijk(JSON.parse(localStorage.getItem(SLEUTEL) ?? 'null'));
  } catch {
    return null;
  }
}

/** Je eigen personage, alleen op dit toestel. Klopt er iets niet, dan krijg je het gewone. */
export const leesPersonage = (): Uiterlijk => leesBewaard() ?? STANDAARD;

/** Of er al een personage gekozen is. */
export const heeftPersonage = (): boolean => leesBewaard() !== null;

/** Zit jouw personage in een rolstoel? */
export const inRolstoel = (): boolean => Boolean(leesPersonage().accessoires.rolstoel);

export function bewaarPersonage(uiterlijk: Uiterlijk) {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(uiterlijk));
  } catch {
    // Zonder opslag geldt de keuze alleen voor nu.
  }
}
