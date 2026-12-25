import type { Perronvoorziening, TreinOpPerron } from '@/services/ov/types';

export interface Rijtuig {
  /** Geteld vanaf de voorkant, of vanaf links als de rijrichting onbekend is. */
  nummer: number;
  begin: number;
  eind: number;
  deel: number;
}

export interface Rijtuigkeuze {
  nummer: number;
  plek: 'vertrek' | 'aankomst';
  vanafVoorkant: boolean;
}

/**
 * Een gekozen rijtuig geldt ook op het andere station, maar alleen als op beide
 * stations bekend is wat de voorkant is. Anders kan de telling omgedraaid zijn.
 */
export function geldigRijtuig(
  keuze: Rijtuigkeuze | null,
  { voorkant }: Pick<TreinOpPerron, 'voorkant'>,
  plek: Rijtuigkeuze['plek'],
): number | null {
  if (!keuze) return null;
  return keuze.plek === plek || (keuze.vanafVoorkant && voorkant) ? keuze.nummer : null;
}

export interface Looproute {
  soort: Perronvoorziening['soort'];
  /** Rijtuig dat er het dichtst bij stopt. */
  rijtuig: number;
  /** Afstand vanaf het gekozen rijtuig, op tientallen meters. */
  meters: number | null;
  richting: 'naar voren' | 'naar achteren' | 'naar links' | 'naar rechts' | null;
}

export function rijtuigen({ delen, voorkant }: TreinOpPerron): Rijtuig[] {
  const lijst = delen.flatMap((deel, d) =>
    Array.from({ length: deel.rijtuigen }, (_, i) => {
      const breedte = (deel.eind - deel.begin) / deel.rijtuigen;
      return { deel: d, begin: deel.begin + i * breedte, eind: deel.begin + (i + 1) * breedte };
    }),
  );
  return lijst.map((rijtuig, i) => ({ ...rijtuig, nummer: voorkant === 'rechts' ? lijst.length - i : i + 1 }));
}

const midden = ({ begin, eind }: Rijtuig) => (begin + eind) / 2;

function dichtstbij(lijst: Rijtuig[], positie: number): Rijtuig {
  return lijst.reduce((beste, r) => (Math.abs(midden(r) - positie) < Math.abs(midden(beste) - positie) ? r : beste));
}

function richting(verschil: number, voorkant: TreinOpPerron['voorkant']): Looproute['richting'] {
  if (!voorkant) return verschil < 0 ? 'naar links' : 'naar rechts';
  return (verschil < 0) === (voorkant === 'links') ? 'naar voren' : 'naar achteren';
}

/** Trappen, roltrappen en liften, dichtstbijzijnde eerst als er een rijtuig gekozen is. */
export function looproutes(trein: TreinOpPerron, gekozen: number | null, zonderTrappen: boolean): Looproute[] {
  const lijst = rijtuigen(trein);
  const eigen = lijst.find(({ nummer }) => nummer === gekozen);
  const routes = (trein.perron?.voorzieningen ?? [])
    .filter(({ soort }) => !zonderTrappen || soort === 'lift')
    .map(({ soort, positie }): Looproute => {
      const rijtuig = dichtstbij(lijst, positie).nummer;
      if (!eigen) return { soort, rijtuig, meters: null, richting: null };
      const verschil = positie - midden(eigen);
      const meters = Math.round((Math.abs(verschil) * trein.lengteMeters) / 10) * 10;
      return { soort, rijtuig, meters, richting: meters === 0 ? null : richting(verschil, trein.voorkant) };
    });
  return routes.sort((a, b) => (a.meters ?? a.rijtuig) - (b.meters ?? b.rijtuig));
}

/** Waar in de trein: helpt meer dan een nummer, want rijtuignummers staan niet op de trein. */
export function zone(nummer: number, aantal: number, voorkant: TreinOpPerron['voorkant']): string {
  const plek = (nummer - 0.5) / aantal;
  const [begin, eind] = voorkant ? ['voorin', 'achterin'] : ['links', 'rechts'];
  return plek < 1 / 3 ? begin! : plek > 2 / 3 ? eind! : 'in het midden';
}

export function toiletAdvies(trein: TreinOpPerron, gekozen: number | null): string {
  const lijst = rijtuigen(trein);
  const metToilet = trein.delen.filter(({ toilet }) => toilet).length;
  if (metToilet === 0) return 'NS meldt geen toilet in deze trein.';
  const eigen = lijst.find(({ nummer }) => nummer === gekozen);
  if (eigen) {
    return trein.delen[eigen.deel]!.toilet
      ? 'Er is een toilet in jouw treindeel.'
      : 'Het toilet is in een ander treindeel. Je kunt daar onderweg vaak niet heen lopen.';
  }
  return metToilet === trein.delen.length ? 'Er is een toilet in elk treindeel.' : 'Niet elk treindeel heeft een toilet.';
}
