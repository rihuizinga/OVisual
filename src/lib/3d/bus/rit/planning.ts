import type { Haltevertrek } from '@/services/ov/types';
import { VOORAF_S } from './busrit';
import { lijnweg } from './lijnen';

/** Van deze vervoerders kennen we het voertuig. Een ander tekenen we niet na: dan zou het de verkeerde kleuren hebben. */
const VERVOERDER: Record<Haltevertrek['soort'], string> = { bus: 'EBS', tram: 'HTM' };
/** Zoveel bussen zijn er hooguit tegelijk. Bij het perron waar jij staat, mag er altijd nog één bij: die laten we nooit weg. */
export const MEESTE_BUSSEN = 3;
/** Een bus die net weg had moeten zijn, laten we niet meer uit het niets verschijnen. */
export const TE_LAAT_S = 5;

/** Zo lang houden we een belofte: staat er bij jouw perron nog een andere bus, dan komt de volgende gewoon wat later. */
const BELOOFD_S = 300;

export interface Bezig {
  rit: string;
  perron: string;
  /** Komt hij er nog aan, staat hij bij zijn perron, of is hij het busstation al uit? */
  waar: 'komt' | 'staat' | 'weg';
}

export interface Planvragen {
  /** Hoeveel seconden een bus vanaf de rand van de wereld naar dit perron rijdt; null als we de weg niet kennen. */
  duurt: (vertrek: Haltevertrek) => number | null;
  /** Sta jij bij dit perron? */
  bijJou?: (vertrek: Haltevertrek) => boolean;
  /** Stond deze rit op het bord bij jouw perron toen hij moest komen? Dan komt hij ook, al is het wat later. */
  beloofd?: (rit: string) => boolean;
}

/** Kennen we het voertuig en de weg? Alleen dan komt deze rit in de wereld. */
export const kennenWe = (vertrek: Pick<Haltevertrek, 'soort' | 'vervoerder' | 'perron' | 'lijn'>) =>
  vertrek.vervoerder === VERVOERDER[vertrek.soort] && lijnweg(vertrek) !== null;

/** De ritten die nu onderweg moeten zijn en nog niet geweest zijn, de vroegste eerst. */
export function watMoetKomen(
  vertrekken: readonly Haltevertrek[] | null, geweest: ReadonlySet<string>, nu: number, { duurt, beloofd = () => false }: Planvragen,
): Haltevertrek[] {
  return (vertrekken ?? []).filter((vertrek) => {
    if (vertrek.vervalt || !vertrek.perron || !kennenWe(vertrek) || geweest.has(vertrek.rit)) return false;
    const [over, rijdt] = [(Date.parse(vertrek.verwacht) - nu) / 1000, duurt(vertrek)];
    return rijdt !== null && over > -(beloofd(vertrek.rit) ? BELOOFD_S : TE_LAAT_S) && over < rijdt + VOORAF_S;
  }).sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht));
}

/**
 * Welke bus er nu bij moet komen; null als er geen is. Op één perron komen ze achter elkaar: staat de eerste er, dan komt de volgende
 * eraan en wacht die erachter. Zonder vertrektijden komt er geen bus: we verzinnen er geen.
 */
export function kiesBus(
  vertrekken: readonly Haltevertrek[] | null, bezig: readonly Bezig[], geweest: ReadonlySet<string>, nu: number, vragen: Planvragen,
): Haltevertrek | null {
  if (bezig.length > MEESTE_BUSSEN) return null;
  const { bijJou = () => false } = vragen;
  const kan = watMoetKomen(vertrekken, geweest, nu, vragen)
    .filter((vertrek) => bezig.length < MEESTE_BUSSEN || bijJou(vertrek))
    .filter(({ rit, perron }) => !bezig.some((een) => een.rit === rit || (een.perron === perron && een.waar === 'komt')));
  return kan.find(bijJou) ?? kan[0] ?? null;
}
