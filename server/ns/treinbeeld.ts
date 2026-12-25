import { metCache } from '../cache.ts';

const BEELDEN = 'https://vt.ns-mlab.nl/v1/images';

/** Zijaanzicht op schaal van NS, zoals genoemd in de Virtual Train API. */
export const haalTreinbeeld = metCache(async (naam): Promise<ArrayBuffer | null> => {
  const antwoord = await fetch(`${BEELDEN}/${naam}.png`, { signal: AbortSignal.timeout(10_000) });
  if (antwoord.status === 404) return null;
  if (!antwoord.ok) throw new Error(`Treinbeeld gaf status ${antwoord.status}`);
  return antwoord.arrayBuffer();
}, 7 * 24 * 60 * 60 * 1000, 60);
