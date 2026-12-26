export interface Bank {
  /** Map en bestand van de Piper-stem. */
  model: string;
  /** Keer zo hoog als de stem zelf. */
  toon: number;
  /** Klankkleur: hoger dan 1 klinkt als een kleiner hoofd. Zonder dit wordt een hoge stem een tekenfilmstem. */
  hoofd: number;
  tempo: number;
}

/**
 * De stemmen waarmee we inspreken. Alleen een stem waarvan de opnames én het model eronder in een openbare app mogen.
 * `rdh` is vanaf nul getraind op vrije opnames (CC0). De andere Nederlandse Piper-stemmen (nathalie, pim, ronnie) zijn verder getraind op
 * de Engelse stem "lessac", en de opnames daarvan zijn alleen voor onderzoek vrijgegeven; die gebruiken we dus niet.
 */
export const BANKEN = {
  laag: { model: 'nl_BE-rdh', toon: 1, hoofd: 1, tempo: 1 },
  hoog: { model: 'nl_BE-rdh', toon: 1.8, hoofd: 1.16, tempo: 1.02 },
} as const satisfies Record<string, Bank>;

export type Banknaam = keyof typeof BANKEN;
export const ALLE_BANKEN = Object.keys(BANKEN) as Banknaam[];
