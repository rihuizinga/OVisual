import type { Perronvoorziening, TreinOpPerron } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs, NsFout } from './nsClient.ts';

export interface NsTrein {
  spoor?: string;
  lengteInMeters?: number;
  lengteInPixels?: number;
  rijrichting?: string;
  materieeldelen?: {
    materieelnummer?: number;
    type?: string;
    breedte?: number;
    afbeelding?: string;
    faciliteiten?: string[];
    bakken?: unknown[];
  }[];
  perronVoorzieningen?: { type: string; paddingLeft: number; width: number; description?: string }[];
}

const SOORTEN: Record<string, Perronvoorziening['soort']> = { TRAP: 'trap', ROLTRAP: 'roltrap', LIFT: 'lift' };

export function vertaalTrein(trein: NsTrein): TreinOpPerron | null {
  const materieel = trein.materieeldelen ?? [];
  const breedte = materieel.reduce((som, deel) => som + (deel.breedte ?? 0), 0);
  if (!breedte || !trein.lengteInMeters || materieel.some((deel) => !deel.breedte)) return null;

  let begin = 0;
  const delen = materieel.map((deel) => {
    const eind = begin + deel.breedte! / breedte;
    const heeft = (faciliteit: string) => deel.faciliteiten?.includes(faciliteit) ?? false;
    const resultaat = {
      nummer: String(deel.materieelnummer ?? ''),
      type: deel.type ?? '',
      beeld: /\/images\/([a-z0-9_]+)\.png$/.exec(deel.afbeelding ?? '')?.[1] ?? null,
      rijtuigen: deel.bakken?.length || 1,
      begin,
      eind,
      toilet: heeft('TOILET'),
      toegankelijk: heeft('TOEGANKELIJK'),
      fietsen: heeft('FIETS'),
    };
    begin = eind;
    return resultaat;
  });

  const opPerron = trein.perronVoorzieningen ?? [];
  const pixels = trein.lengteInPixels || breedte;
  return {
    spoor: trein.spoor ?? null,
    lengteMeters: trein.lengteInMeters,
    delen,
    voorkant: trein.rijrichting === 'LINKS' ? 'links' : trein.rijrichting === 'RECHTS' ? 'rechts' : null,
    perron: opPerron.length === 0 ? null : {
      voorzieningen: opPerron.flatMap(({ type, paddingLeft }) => {
        const soort = SOORTEN[type];
        return soort ? [{ soort, positie: paddingLeft / pixels }] : [];
      }),
      vakken: opPerron
        .filter(({ type }) => type === 'PERRONLETTER')
        .map((vak) => ({
          letter: vak.description ?? '',
          begin: vak.paddingLeft / pixels,
          eind: (vak.paddingLeft + vak.width) / pixels,
        })),
    },
  };
}

const haal = metCache(async (sleutel) => {
  const [rit, station, moment] = sleutel.split('|') as [string, string, string];
  try {
    return vertaalTrein(
      await haalNs<NsTrein>(`/virtual-train-api/api/v1/trein/${rit}/${station}`, {
        features: 'zitplaats,drukte,platformitems',
        dateTime: moment,
      }),
    );
  } catch (fout) {
    if (fout instanceof NsFout && fout.status === 404) return null;
    throw fout;
  }
}, 60_000);

const MINUUT_MS = 60_000;
/** Ritten na middernacht horen bij NS nog bij de vorige dienstdag. */
const NACHT_MS = 4 * 60 * 60 * 1000;
/** Op de minuut, zodat bijna gelijke vragen hetzelfde antwoord delen. */
export const dienstdagMoment = (moment: string) =>
  new Date(Math.floor((Date.parse(moment) - NACHT_MS) / MINUUT_MS) * MINUUT_MS).toISOString();

export const haalTreinOpPerron = (rit: string, station: string, moment: string) =>
  haal([rit, station, dienstdagMoment(moment)].join('|'));
