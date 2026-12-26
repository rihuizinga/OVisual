import { magBewegen } from '@/lib/beweging';

const TEKENS_PER_S = 38;
const LEESTIJD_S = 1.2;
const LEESTIJD_PER_TEKEN_S = 0.055;

/** Hoe lang een zin erover doet om te verschijnen; meteen als iemand om minder beweging vraagt. */
export const typtijd = (tekst: string, rustig = !magBewegen()): number => (rustig ? 0 : tekst.length / TEKENS_PER_S);

/** Hoe lang een zin blijft staan voordat de volgende komt, bovenop de typtijd. */
export const leestijd = (tekst: string): number => LEESTIJD_S + tekst.length * LEESTIJD_PER_TEKEN_S;

/** Wat er na `sec` seconden van de zin te zien is. */
export function getypt(tekst: string, sec: number, rustig = !magBewegen()): string {
  return rustig ? tekst : tekst.slice(0, Math.max(0, Math.floor(sec * TEKENS_PER_S)));
}
