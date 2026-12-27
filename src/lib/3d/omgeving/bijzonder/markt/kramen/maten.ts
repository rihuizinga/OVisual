import { nederlandseTijd } from '@/lib/nederlandseTijd';

/**
 * De weekmarkt van donderdag. Bekend: dat hij op donderdag op de Markt staat. Geschat: de uren, waar de rijen staan, hoeveel
 * kramen er zijn, wat ze verkopen en hun kleuren. Meters langs de noordkant, net als de terrassen.
 */
export const KRAAM = { breed: 4, diep: 2, hoog: 2.35, nok: 2.95, luifel: 0.8, tafel: 0.85 } as const;
/** Breedte van een baan in het zeil: zes per kraam. */
export const BAAN_M = (KRAAM.breed - 0.1) / 6;
export const SOORTEN = ['groente', 'kaas', 'brood', 'stof'] as const;
export type Soort = (typeof SOORTEN)[number];

/** Groepjes van drie kramen, met de ruggen tegen elkaar. Ertussen kun je erdoor, en het midden van het plein blijft vrij. */
export const PER_GROEP = 3;
export const RIJEN: readonly { z: number; vanaf: readonly number[] }[] = [
  { z: 15.5, vanaf: [18, 32.5, 47] },
  { z: 36.5, vanaf: [3.5, 18, 32.5, 47] },
];

export interface Kraam {
  x: number;
  z: number;
  /** 0 kijkt naar het zuiden van het plein, 180 naar de gevels aan de noordkant. */
  graden: 0 | 180;
  soort: Soort;
}
export const KRAMEN: readonly Kraam[] = RIJEN.flatMap(({ z, vanaf }, rij) => vanaf.flatMap((van, groep) =>
  ([0, 180] as const).flatMap((graden) => Array.from({ length: PER_GROEP }, (_, i): Kraam => ({
    x: van + (i + 0.5) * KRAAM.breed, z: z + (graden ? -1 : 1) * (KRAAM.diep / 2 + 0.05), graden,
    soort: SOORTEN[(rij + groep * 2 + i + (graden ? 1 : 0)) % SOORTEN.length]!,
  }))),
));

const [OPEN, DICHT] = ['09:00', '17:00'];
/** Dan is er vast geen markt: nieuwjaar, Koningsdag en Kerstmis. */
const VRIJ = ['01-01', '04-27', '12-25'];

/** Komt de markt vandaag? */
export function isMarktdag(nu: number): boolean {
  const { datum } = nederlandseTijd(new Date(nu));
  return new Date(`${datum}T12:00:00Z`).getUTCDay() === 4 && !VRIJ.includes(datum.slice(5));
}

/** Staat de markt er op dit moment? */
export function isMarkt(nu: number): boolean {
  const { tijd } = nederlandseTijd(new Date(nu));
  return isMarktdag(nu) && tijd >= OPEN && tijd < DICHT;
}
