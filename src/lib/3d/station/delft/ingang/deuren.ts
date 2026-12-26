import type { Punt } from '../../../spoor/spoorpad';

export interface Deur {
  id: string;
  /** Zo heet deze kant van het station in de lijst met bestemmingen. */
  naam: string;
  v: number;
  u: number;
  /** Kant naar buiten, in graden. */
  uit: number;
  /** Draaideur, of een gewone deur die je opendraait. Zonder opgave zijn het schuifdeuren. */
  soort?: 'draai' | 'gewoon';
}

export const DEUR_HALF = 1.4;
export const DEUR_HOOG = 2.7;
export const GEWOON_HALF = 0.6;

/** Schuine gevel aan de noordoostkant, met twee zijdeuren van de gang. */
export const SCHUIN: readonly [Punt, Punt] = [[12.3, -60.4], [-0.3, -91.2]];
const LENGTE = Math.hypot(SCHUIN[1][0] - SCHUIN[0][0], SCHUIN[1][1] - SCHUIN[0][1]);
/** Haaks op die gevel naar buiten. */
export const NAAR_BUITEN: Punt = [-(SCHUIN[1][1] - SCHUIN[0][1]) / LENGTE, (SCHUIN[1][0] - SCHUIN[0][0]) / LENGTE];
const SCHUIN_GRADEN = (Math.atan2(NAAR_BUITEN[0], -NAAR_BUITEN[1]) * 180) / Math.PI;

/** Hart van de gang door het stadskantoor: van de hal naar het noorden, over het voetpad van de kaart. */
export const gangHart = (u: number) => -4.4 + 0.0636 * (u + 44.8);
export const GANG_NOORD = -91.2;

/** Waar een zijgang die bij `u` begint de schuine gevel raakt. */
export function bijGevel(u: number): Punt {
  const [v, [a]] = [gangHart(u), SCHUIN];
  const ver = (a[0] - v) * NAAR_BUITEN[0] + (a[1] - u) * NAAR_BUITEN[1];
  return [v + NAAR_BUITEN[0] * ver, u + NAAR_BUITEN[1] * ver];
}
/** Hier takken de zijgangen af. */
export const ZIJGANGEN = [-57.7, -65.2] as const;

/**
 * Ingangen op de plekken waar de voetpaden van de kaart de gevel kruisen. De eerste is waar je begint. Dat de oostkant de
 * hoofdingang is, zegt geen bron met zoveel woorden: we leiden het af uit drie deuren naast elkaar aan het Stationsplein.
 * Dat juist die drie draaideuren zijn, komt van een foto van de eigenaar; de kaart zegt het niet. De plek van de gewone deur
 * ertussen is een schatting.
 */
export const DEUREN: readonly Deur[] = [
  { naam: 'Hoofdingang Stationsplein', id: 'oost-midden', v: 23.15, u: -4.1, uit: 90, soort: 'draai' },
  { naam: 'Hoofdingang Stationsplein', id: 'oost-noord', v: 23.2, u: -11.55, uit: 90, soort: 'draai' },
  { naam: 'Hoofdingang Stationsplein', id: 'oost-zuid', v: 23.12, u: 4.1, uit: 90, soort: 'draai' },
  { naam: 'Zuidingang', id: 'zuid-oost', v: 16.5, u: 13.62, uit: 180 },
  { naam: 'Zuidingang', id: 'zuid-west', v: -14.6, u: 13.7, uit: 180 },
  { naam: 'Noordingang Stadskantoor', id: 'noord', v: gangHart(GANG_NOORD), u: GANG_NOORD, uit: 0 },
  ...ZIJGANGEN.map((begin, i): Deur => {
    const [v, u] = bijGevel(begin);
    return { naam: 'Zijingang Stadskantoor', id: `zij-${i + 1}`, v, u, uit: SCHUIN_GRADEN };
  }),
  { naam: 'Gewone deur Stationsplein', id: 'oost-gewoon', v: 23.18, u: 0, uit: 90, soort: 'gewoon' },
];
