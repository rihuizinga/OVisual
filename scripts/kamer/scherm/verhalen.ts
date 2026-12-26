import { klokTijd } from '../logica/status.ts';
import { naambord } from '../tekening/rollen.ts';
import type { Verslag } from '../typen.ts';
import { veilig } from './onderdelen.ts';

const MAX = 20;

/** Wat de agents zelf vertellen, nieuwste boven, in hun eigen woorden. */
export const verhalen = (verslagen: Verslag[], moment: number): string =>
  verslagen
    .filter(({ tijd, doe, gelukt }) => Date.parse(tijd) <= moment && (doe || gelukt))
    .slice(-MAX)
    .reverse()
    .map(
      ({ tijd, rol, doe, gelukt }) => `<li><time>${klokTijd(tijd)}</time> <b>${veilig(naambord(rol))}</b> ${veilig(doe || gelukt)}</li>`,
    )
    .join('') || '<li>Nog niets verteld.</li>';
