import type { Voertuigplek } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { alleStukken, getal, leesBericht, stuk, tekst } from './protobuf.ts';

/** Alle bussen en trams van Nederland die hun plek doorgeven, in één bestand van zo'n 230 kB. */
const BRON = 'https://gtfs.ovapi.nl/nl/vehiclePositions.pb';
const AFZENDER = 'OVisual/1.0 (+https://rihuizinga.github.io/OVisual/)';
const [WACHTTIJD_MS, BEWAAR_MS] = [10_000, 45_000];
/** Zegt de bron dat het te veel is, dan laten we hem een kwartier met rust. */
const RUST_MS = 15 * 60_000;
/** Een oudere meting zegt niets meer over waar de bus nu is. */
const OUD_MS = 3 * 60_000;

/** Plekken per ritnummer uit de landelijke dienstregeling. */
export function leesVoertuigen(bytes: Uint8Array): Map<string, Voertuigplek> {
  const plekken = new Map<string, Voertuigplek>();
  for (const deel of alleStukken(leesBericht(bytes), 2)) {
    const voertuig = stuk(leesBericht(deel), 4);
    const [rit, plek] = [tekst(stuk(voertuig, 1), 1), stuk(voertuig, 2)];
    const [lat, lng, sec] = [getal(plek, 1), getal(plek, 2), getal(voertuig, 5)];
    if (!rit || lat === null || lng === null || !sec) continue;
    plekken.set(rit, {
      lat, lng, moment: new Date(sec * 1000).toISOString(), wagen: tekst(stuk(voertuig, 8), 2), bijHalte: getal(voertuig, 4) === 1,
    });
  }
  return plekken;
}

let rustTot = 0;

const haal = metCache(async () => {
  if (Date.now() < rustTot) throw new Error('OVapi heeft even rust');
  const antwoord = await fetch(BRON, { headers: { 'User-Agent': AFZENDER }, signal: AbortSignal.timeout(WACHTTIJD_MS) });
  if (antwoord.status === 429) rustTot = Date.now() + RUST_MS;
  if (!antwoord.ok) throw new Error(`OVapi antwoordde met status ${antwoord.status}`);
  return leesVoertuigen(new Uint8Array(await antwoord.arrayBuffer()));
}, BEWAAR_MS);

/** Waar een rit nu rijdt, als dat vers bekend is. Lukt het ophalen niet, dan weten we van geen enkele rit de plek. */
export async function haalVoertuigen(): Promise<(rit: string) => Voertuigplek | null> {
  const plekken = await haal().catch(() => null);
  return (rit) => {
    const plek = plekken?.get(rit);
    return plek && Date.now() - Date.parse(plek.moment) < OUD_MS ? plek : null;
  };
}
