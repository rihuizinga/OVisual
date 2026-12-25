import { afstandKm } from '../../src/lib/afstand.ts';
import type { Coordinaat, Treinstatus, VoertuigPositie } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';
import { haalStations } from './stations.ts';
import { haalTreinposities } from './treinposities.ts';

interface NsVertrek {
  product: { number: string };
  departureStatus: string;
}

const OP_STATION_KM = 0.3;
const STILSTAAND_KMU = 5;
const DICHTBIJ_KM = 3;
/** Verder weg in de tijd rijdt onder hetzelfde nummer nog de trein van een andere dag. */
const GELDIG_MS = 6 * 60 * 60 * 1000;

const haalVertrektijden = metCache(
  async (station) =>
    (await haalNs<{ payload: { departures: NsVertrek[] } }>('/reisinformatie-api/api/v2/departures', { station })).payload
      .departures,
  15_000,
);

interface Gegevens {
  /** Status op het vertrekbord van NS, zoals ON_STATION of INCOMING. */
  melding: string | undefined;
  station: Coordinaat | undefined;
  trein: VoertuigPositie | undefined;
  vertrek: number;
  nu: number;
}

export function bepaalStatus({ melding, station, trein, vertrek, nu }: Gegevens): Treinstatus {
  const bijgewerkt = new Date(nu).toISOString();
  if (Math.abs(vertrek - nu) > GELDIG_MS) return { stand: 'onbekend', afstandKm: null, bijgewerkt };
  if (melding === 'ON_STATION') return { stand: 'op-station', afstandKm: 0, bijgewerkt };
  if (!station || !trein) {
    return { stand: melding === 'INCOMING' ? 'dichtbij' : 'onbekend', afstandKm: null, bijgewerkt };
  }

  const afstand = Math.round(afstandKm(station, trein) * 10) / 10;
  const status = (stand: Treinstatus['stand']) => ({ stand, afstandKm: afstand, bijgewerkt: trein.bijgewerkt });
  if (afstand <= OP_STATION_KM && (trein.snelheid ?? Infinity) < STILSTAAND_KMU) return status('op-station');
  if (nu > vertrek) return status('vertrokken');
  return status(melding === 'INCOMING' || afstand <= DICHTBIJ_KM ? 'dichtbij' : 'onderweg');
}

export async function haalTreinstatus(rit: string, code: string, vertrek: string): Promise<Treinstatus> {
  const [stations, treinen, vertrektijden] = await Promise.all([
    haalStations(),
    haalTreinposities(),
    haalVertrektijden(code),
  ]);
  return bepaalStatus({
    melding: vertrektijden.find((v) => v.product.number === rit)?.departureStatus,
    station: stations.find((station) => station.code === code),
    trein: treinen.find((trein) => trein.nummer === rit),
    vertrek: Date.parse(vertrek),
    nu: Date.now(),
  });
}
