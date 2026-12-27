import { meng } from '@/lib/rekenen/getal';

/** Vloeiend van 0 naar 1 tussen `van` en `tot`. */
export const zacht = (van: number, tot: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - van) / (tot - van)));
  return t * t * (3 - 2 * t);
};

/**
 * De snelheid waar iemands pas en houding bij horen. Korte benen gaan bij dezelfde snelheid eerder rennen, maar minder dan
 * hun lengte: een kind neemt vooral vluggere stappen.
 */
export const gangtempo = (snelheid: number, schaal: number) => snelheid / Math.sqrt(schaal);

const [LOOPT_TOT, RENT_VAN] = [2.2, 2.5];
/** Van wandelen (0) naar rennen (1). */
export const rendeel = (snelheid: number) => zacht(LOOPT_TOT, RENT_VAN, snelheid);
/**
 * De snelheid waar pas en houding heen gaan. Half lopen en half rennen is door je knieën zakken, dus daar blijft niemand
 * hangen: wie loopt, blijft lopen tot 2,4 m/s, en wie rent, gaat pas onder 2,25 m/s weer lopen.
 */
export const kiesGang = (tempo: number, nu: number) =>
  tempo > (nu > (LOOPT_TOT + RENT_VAN) / 2 ? 2.25 : 2.4) ? Math.max(tempo, RENT_VAN) : Math.min(tempo, LOOPT_TOT);
/** Van rustig rennen (0) naar hard rennen (1): hielen, knieën, armen en schouders doen dan veel meer mee. */
export const sprint = (snelheid: number) => zacht(3, 7, snelheid);
/** Meters per twee stappen: wie harder gaat, neemt grotere én snellere stappen, en bij heel vlug lopen vooral snellere. */
export function schrede(snelheid: number): number {
  const ren = rendeel(snelheid);
  const loop = 1.18 * Math.max(0.05, snelheid) ** 0.55 * (1 - 0.14 * zacht(1.72, 2.1, snelheid));
  return loop * (1 - ren) + (0.8 + 0.52 * snelheid - 0.16 * Math.max(0, snelheid - 4.2)) * ren;
}
/** Zo ver kan een been bij het rennen hooguit meelopen met de grond: wie harder gaat, staat dus korter. */
const REIKT = 0.7;
/** Rustig rennen gaat met een kortere stap op de grond: dan blijft de heup hoog en de knie bijna recht. */
const REIKT_RUSTIG = 0.6;
export const draaft = (snelheid: number) => zacht(2.8, 4, snelheid);
/** Wie rent, landt vlak voor zijn heup en zet zich verder achter zich af. */
const NAAR_ACHTER = 0.055;
/** Deel van de schrede dat een voet op de grond staat. */
export function staandeel(snelheid: number): number {
  const ren = rendeel(snelheid);
  return 0.62 * (1 - ren) + Math.min(0.36, meng(REIKT_RUSTIG, REIKT, draaft(snelheid)) / schrede(snelheid)) * ren;
}
/** Waar een staande voet is, vanaf het midden van het lijf naar achteren; `deel` loopt van neerzetten (0) tot loskomen. */
export const standplek = (deel: number, weg: number, ren: number) => (deel - 0.5) * weg + NAAR_ACHTER * ren;
/** Hier in de schrede staat links midden onder het lijf en zwaait rechts erlangs. */
export const naastElkaar = (snelheid: number) => staandeel(snelheid) / 2;
