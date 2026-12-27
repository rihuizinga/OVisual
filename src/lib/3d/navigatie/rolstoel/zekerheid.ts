import type { Navigatie, Plaats } from '../../wereld/typen';

/** Zo vaak kijken we onderweg, en zoveel hoogteverschil telt als helling. */
const [KIJK_M, HELT_M] = [0.5, 0.05];

export interface Rolstoelzekerheid {
  /** Weten we van elke helling op de route hoe steil hij is? */
  zeker: boolean;
  /** Stukken zonder treden waarvan we de hoogte zelf schatten: hoe steil het daar is, weten we niet. */
  geschat: (readonly [van: Plaats, naar: Plaats])[];
}

/** Zegt van een gevonden route waar de helling een schatting is. "Geen treden" is nog niet "geschikt voor een rolstoel". */
export function rolstoelzekerheid({ vloerBij }: Pick<Navigatie, 'vloerBij'>, route: readonly Plaats[]): Rolstoelzekerheid {
  const geschat: [Plaats, Plaats][] = [];
  let begin: Plaats | null = null;
  let vorige: Plaats | null = null;
  const sluit = () => {
    if (begin && vorige && Math.abs(vorige.y - begin.y) > HELT_M) geschat.push([begin, vorige]);
    begin = null;
  };
  for (const [i, naar] of route.entries()) {
    const van = route[i - 1] ?? naar;
    const delen = Math.max(1, Math.ceil(Math.hypot(naar.x - van.x, naar.z - van.z) / KIJK_M));
    for (let j = 1; j <= delen; j++) {
      const t = j / delen;
      const plek = { x: van.x + (naar.x - van.x) * t, y: van.y + (naar.y - van.y) * t, z: van.z + (naar.z - van.z) * t };
      const vloer = vloerBij(plek);
      if (!vloer?.geschat) sluit();
      else begin ??= vorige ?? plek;
      vorige = vloer ? { ...plek, y: vloer.hoogte(plek.x, plek.z) } : plek;
    }
  }
  sluit();
  return { zeker: geschat.length === 0, geschat };
}
