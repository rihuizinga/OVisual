import bindings from 'gtfs-realtime-bindings';
import type { VoertuigPositie } from '../../src/services/ov/types.ts';

const { FeedMessage, VehiclePosition } = bindings.transit_realtime;

const URL_POSITIES = 'https://gtfs.ovapi.nl/nl/vehiclePositions.pb';
const VERVERS_MS = 30_000;
const PAUZE_NA_FOUT_MS = 5 * 60_000;
const MAX_LEEFTIJD_MS = 5 * 60_000;

const METRO: Record<string, RegExp> = { GVB: /^5[0-4]$/, RET: /^M\d+$/ };

/** Sleutels zien eruit als "2026-12-25:GVB:17:123": datum, vervoerder, lijn, rit. */
export function vertaalFeed(inhoud: Uint8Array, nu: number): VoertuigPositie[] {
  return FeedMessage.decode(inhoud).entity.flatMap(({ id, vehicle }) => {
    const [, vervoerder = '', lijn = ''] = id.split(':');
    const gemeten = Number(vehicle?.timestamp ?? 0) * 1000;
    if (!vehicle?.position || nu - gemeten > MAX_LEEFTIJD_MS) return [];
    return [{
      id,
      soort: METRO[vervoerder]?.test(lijn) ? 'metro' : 'bus of tram',
      nummer: lijn,
      vervoerder,
      lat: vehicle.position.latitude,
      lng: vehicle.position.longitude,
      snelheid: null,
      koers: null,
      bijHalte: vehicle.currentStatus === VehiclePosition.VehicleStopStatus.STOPPED_AT,
      bijgewerkt: new Date(gemeten).toISOString(),
    }];
  });
}

let laatste: VoertuigPositie[] = [];
let volgendePoging = 0;
let lopend: Promise<void> | null = null;

async function ververs(): Promise<void> {
  try {
    const antwoord = await fetch(URL_POSITIES, {
      headers: { 'User-Agent': 'OVisual' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!antwoord.ok) throw new Error(`OVapi antwoordde met status ${antwoord.status}`);
    laatste = vertaalFeed(new Uint8Array(await antwoord.arrayBuffer()), Date.now());
    volgendePoging = Date.now() + VERVERS_MS;
  } catch (fout) {
    // OVapi begrenst het aantal verzoeken; geef de bron rust en laat oude posities vervallen.
    console.error(fout instanceof Error ? fout.message : fout);
    volgendePoging = Date.now() + PAUZE_NA_FOUT_MS;
  }
}

export async function haalVoertuigen(): Promise<VoertuigPositie[]> {
  if (Date.now() >= volgendePoging) {
    lopend ??= ververs().finally(() => (lopend = null));
    await lopend;
  }
  return laatste.filter(({ bijgewerkt }) => Date.now() - Date.parse(bijgewerkt) < MAX_LEEFTIJD_MS);
}
