type Span = readonly [van: number, tot: number];

/**
 * Een stationsgebouw naast de perrons, met een hal op straathoogte. Alle maten staan in het stelsel van het station: `v` dwars op de
 * sporen en `u` erlangs. De gevels en de deuren komen van de kaart (BGT); wat een schatting is, staat erbij. Het gebouw zelf, met de
 * muren en het dak, tekent de omgeving: wij doen alleen de binnenkant.
 */
export interface Voorhal {
  /** Buitenkant van de voorgevel. De straat ligt aan de kant van lage `v`. */
  voorgevel: number;
  /** Hoe ver de hal in dat gebouw loopt is een schatting. */
  hal: { v: Span; u: Span };
  /** Openingen in de voorgevel, met pilaren ertussen. */
  deuren: readonly Span[];
  /** Midden van de trappen naar de tunnel, langs het spoor. De bron tekent daar een schuin pad. */
  trapU: number;
  /** Trapje van de hal naar het perron ernaast; de plek is een schatting. */
  opstapU: number;
  /** Rij poortjes in de tunnel, voor wie van de andere kant komt. `graden` kijkt naar buiten; de plek is een schatting. */
  tunnelpoort?: { v: number; u: number; graden: number };
}

export const VOORHALLEN: Record<string, Voorhal | undefined> = {
  GV: {
    voorgevel: -54.1,
    hal: { v: [-53.6, -37.5], u: [-38, 14.6] },
    deuren: [[-19.9, -16.9], [-16.1, -13.3], [-12.4, -9.5]],
    trapU: -14.7,
    opstapU: 3,
    tunnelpoort: { v: 30.5, u: -3.5, graden: 129.3 },
  },
};
