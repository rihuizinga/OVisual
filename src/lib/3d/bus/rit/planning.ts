import type { Haltevertrek } from '@/services/ov/types';
import { VOORAF_S } from './busrit';

/** Van deze vervoerders kennen we het voertuig. Een ander tekenen we niet na: dan zou het de verkeerde kleuren hebben. */
const VERVOERDER: Record<Haltevertrek['soort'], string> = { bus: 'EBS', tram: 'HTM' };
/** Zoveel bussen zijn er hooguit tegelijk. Bij het perron waar jij staat, mag er altijd nog één bij: die laten we nooit weg. */
export const MEESTE_BUSSEN = 3;
/** Een bus die net weg had moeten zijn, laten we niet meer uit het niets verschijnen. */
const TE_LAAT_S = 5;

export interface Bezig {
  rit: string;
  perron: string;
  /** Is hij het busstation al uit? Dan is zijn perron weer vrij. */
  weg: boolean;
}

/**
 * Welke bus er nu bij moet komen; null als er geen is. `duurt` is hoeveel seconden een bus vanaf de rand van de wereld naar dit perron
 * rijdt, en `bijJou` of jij bij dit perron staat. Zonder vertrektijden komt er geen bus: we verzinnen er geen.
 */
export function kiesBus(
  vertrekken: readonly Haltevertrek[] | null, bezig: readonly Bezig[], geweest: ReadonlySet<string>, nu: number,
  duurt: (vertrek: Haltevertrek) => number | null, bijJou: (vertrek: Haltevertrek) => boolean = () => false,
): Haltevertrek | null {
  const vol = bezig.length >= MEESTE_BUSSEN;
  if (bezig.length > MEESTE_BUSSEN) return null;
  const kan = (vertrekken ?? []).filter((vertrek) => {
    const { rit, soort, vervoerder, perron, vervalt, verwacht } = vertrek;
    if (vervalt || !perron || vervoerder !== VERVOERDER[soort] || geweest.has(rit)) return false;
    if (vol && !bijJou(vertrek)) return false;
    if (bezig.some((een) => een.rit === rit || (een.perron === perron && !een.weg))) return false;
    const [over, rijdt] = [(Date.parse(verwacht) - nu) / 1000, duurt(vertrek)];
    return rijdt !== null && over > -TE_LAAT_S && over < rijdt + VOORAF_S;
  });
  return kan.sort((a, b) => Number(bijJou(b)) - Number(bijJou(a)) || Date.parse(a.verwacht) - Date.parse(b.verwacht))[0] ?? null;
}
