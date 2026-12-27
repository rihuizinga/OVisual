import type { Stationswereld } from '../../station/typen';

/** Stations met alleen een algemene hal waar we de echte straten hebben nagelopen; bij de rest loop je nog over smalle paden. */
const NAGELOPEN = new Set(['GV', 'GVC']);

/** Komen hier echte straten te liggen zodra de kaart er is? Een uitgewerkt gebouw past er altijd tussen. */
export const krijgtStraten = (code: string, { vervangt }: Pick<Stationswereld, 'vervangt'>) => vervangt.length > 0 || NAGELOPEN.has(code);
