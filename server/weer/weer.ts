import { naarWeer, weeradres, type OpenMeteo } from '../../src/lib/weer.ts';
import type { Coordinaat, Weer } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalStations } from '../ns/stations.ts';

const VERS_MS = 10 * 60 * 1000;
/** Ouder weer is geen weer van nu meer. */
const BRUIKBAAR_MS = 3 * 60 * 60 * 1000;
/** We delen ons adres met andere servers. Weigert de bron, dan laten we hem even met rust. */
const RUST_MS = 5 * 60 * 1000;

const laatste = new Map<string, Weer & { gemeten: string }>();
let rustTot = 0;

export async function plekVanStation(code: string): Promise<Coordinaat | null> {
  const station = (await haalStations()).find((kandidaat) => kandidaat.code === code);
  return station ? { lat: station.lat, lng: station.lng } : null;
}

const vraagWeer = metCache(async (adres) => {
  const antwoord = await fetch(adres, { signal: AbortSignal.timeout(8_000) });
  if (!antwoord.ok) throw new Error(`Weer gaf status ${antwoord.status}`);
  return naarWeer((await antwoord.json()) as OpenMeteo);
}, VERS_MS);

function bewaard(code: string): Weer | null {
  const weer = laatste.get(code);
  return weer && Date.now() - Date.parse(weer.gemeten) < BRUIKBAAR_MS ? weer : null;
}

/** Weer bij een station, met het moment van de meting. Null als we het niet weten; de app vraagt het dan zelf. */
export async function haalWeer(code: string): Promise<Weer | null> {
  const plek = await plekVanStation(code);
  if (!plek || Date.now() < rustTot) return bewaard(code);
  try {
    const weer = await vraagWeer(weeradres(plek));
    laatste.set(code, weer);
    return weer;
  } catch (fout) {
    console.error((fout as Error).message);
    rustTot = Date.now() + RUST_MS;
    return bewaard(code);
  }
}
