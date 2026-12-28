import type { Uitstek } from '../../pand/typen';
import gemeten from './uitstekend.json' with { type: 'json' };
import { nummer } from './nummer';

const SOORTEN = ['luifel', 'balkon', 'galerij'] as const;

/**
 * Balkons, galerijen en luifels per gebouw. Luifels komen uit de BGT, balkons uit de hoogtemeting (AHN) en bij de grootste flats van
 * de luchtfoto. Vernieuwen: `scripts/omgeving/uitstekend.py`.
 */
export const UITSTEKEND: Readonly<Record<string, readonly Uitstek[]>> = Object.fromEntries(
  Object.entries(gemeten as Record<string, number[][]>).map(([kort, stukken]) => [nummer(Number(kort)), stukken.map((stuk) => {
    const [soort, x, z, breed, diep, hoog, kant] = stuk as [number, number, number, number, number, number, number];
    return { soort: SOORTEN[soort]!, x: x / 10, z: z / 10, breed: breed / 10, diep: diep / 10, hoog: hoog / 10, kant };
  })]),
);
