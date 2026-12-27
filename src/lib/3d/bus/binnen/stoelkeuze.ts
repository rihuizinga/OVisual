import type { Voertuigsoort, Voertuigstoel } from '../soort/typen';

/** Staat er dichterbij een stoel met zijn rug naar je toe, dan kijk je vooral tegen die rugleuning. */
const VRIJ_M = 1.2;
/** Zo ver opzij hoort een stoel nog bij de stoel recht voor je. */
const RECHT_VOOR_M = 0.2;
/** Zo dicht langs de zijwand zit je aan het raam. */
const NAAST_RAAM_M = 0.35;

type Zijde = Pick<Voertuigsoort, 'binnen'>;

const aanRaam = ({ x }: Voertuigstoel, { binnen }: Zijde) => binnen - Math.abs(x) < NAAST_RAAM_M;

/** Een fijne stoel staat aan het raam, kijkt vooruit en heeft geen rugleuning of wand vlak voor zich. */
export function isFijn(stoel: Voertuigstoel, soort: Pick<Voertuigsoort, 'binnen' | 'stoelen' | 'achterWand'>): boolean {
  if (stoel.terug || !aanRaam(stoel, soort) || stoel.z < soort.achterWand) return false;
  return !soort.stoelen.some(({ x, z, terug }) =>
    !terug && Math.abs(x - stoel.x) < RECHT_VOOR_M && z < stoel.z && stoel.z - z < VRIJ_M);
}

/** Zoveel verder lopen is een fijne stoel waard. */
const OMWEG_M = 6;

/** De fijnste vrije stoel in de buurt: liever een stukje doorlopen dan tegen een rugleuning aankijken. */
export const kiesStoel = <T extends { fijn: boolean }>(stoelen: readonly T[], ver: (stoel: T) => number): T | undefined => {
  const telt = (stoel: T) => ver(stoel) + (stoel.fijn ? 0 : OMWEG_M);
  return [...stoelen].sort((a, b) => telt(a) - telt(b))[0];
};
