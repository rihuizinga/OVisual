/** Zoveel klappen kan een auto hebben: elke kant van gaaf (0) tot helemaal in elkaar (3). */
export interface Schade { voor: number; achter: number }

const KMU = 1 / 3.6;
/** Vanaf deze snelheid deukt hij in, en per zoveel meter per seconde erbij een stap verder. */
const [DEUK_MS, STAP_MS] = [12 * KMU, 18 * KMU];
const MEEST = 3;
export const GAAF: Schade = { voor: 0, achter: 0 };

/** De auto na een klap met deze vaart, voorop of achterop. */
export function naKlap(schade: Schade, vaart: number, achterop: boolean): Schade {
  if (vaart < DEUK_MS) return schade;
  const erbij = 1 + Math.floor((vaart - DEUK_MS) / STAP_MS);
  const kant = achterop ? 'achter' : 'voor';
  return { ...schade, [kant]: Math.min(MEEST, schade[kant] + erbij) };
}

/** Helemaal in elkaar van voren: dan doet de motor het niet meer. */
export const isStuk = ({ voor }: Schade) => voor >= MEEST;
/** Vanaf een flinke deuk voorin komt er rook onder de motorkap vandaan. */
export const rookt = ({ voor }: Schade) => Math.max(0, voor - 1) / (MEEST - 1);
