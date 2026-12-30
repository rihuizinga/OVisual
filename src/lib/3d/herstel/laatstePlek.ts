import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Terugplek } from '@/lib/3d/wereld/bouw/herstel';

const SLEUTEL = 'ovisual.wereld.plek';
const ELKE_MS = 2000;
/** Ouder dan dit was je zelf al weg; dan begin je gewoon bij het station. */
const HOOGSTENS_MS = 10 * 60_000;

type Bewaard = Omit<Terugplek, 'gegevens'> & { code: string; toen: number };

function probeer<T>(doe: () => T): T | null {
  try {
    return doe();
  } catch {
    // Zonder opslag begin je gewoon bij het station.
    return null;
  }
}

/**
 * Waar je was toen de telefoon de pagina afsloot. Dat kan maar één keer: sluit de telefoon hem op die plek weer af, dan begin je bij
 * het station, anders kom je er nooit meer uit.
 */
export function neemLaatstePlek(gegevens: Stationsgegevens, nu = Date.now()): Terugplek | null {
  const plek = probeer(() => JSON.parse(localStorage.getItem(SLEUTEL) ?? 'null') as Bewaard | null);
  vergeetPlek();
  if (!plek?.stand || plek.code !== gegevens.code || nu - plek.toen > HOOGSTENS_MS) return null;
  const { stand, kijk, zoom, ingecheckt, verlaten } = plek;
  return { gegevens, stand, kijk, zoom, ingecheckt, verlaten };
}

const vergeetPlek = () => void probeer(() => localStorage.removeItem(SLEUTEL));

/** Schrijft steeds op waar je bent; dit blijft op je eigen telefoon. Geeft terug hoe je stopt, en dan is het briefje weg. */
export function bewaarPlek(plek: () => Terugplek | null): () => void {
  const klok = setInterval(() => {
    const nu = plek();
    if (!nu) return;
    const { gegevens, ...rest } = nu;
    probeer(() => localStorage.setItem(SLEUTEL, JSON.stringify({ ...rest, code: gegevens.code, toen: Date.now() } satisfies Bewaard)));
  }, ELKE_MS);
  return () => {
    clearInterval(klok);
    vergeetPlek();
  };
}
