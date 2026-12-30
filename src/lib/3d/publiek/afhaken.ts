import type { Toeval } from '@/lib/rekenen/toeval';
import type { Toehoorder, Zaal } from './typen';

/** Klinkt het nergens naar, dan houdt om de zoveel tellen de volgende het voor gezien. Die kijkt eerst nog even boos. */
const [AFHAKEN_S, BOOS_S] = [[0.8, 2.6], [0.8, 1.6]] as const;
export const GEMOPPER = [
  'Oei, dat klonk niet goed.', 'Dit houd ik niet vol, hoor.', 'Au, mijn oren.', 'Ik wacht liever ergens anders.',
  'Nog even oefenen, denk ik.',
] as const;

interface Boze { wie: Toehoorder; boos: boolean; gaat: number | null }

/** Bij veel fouten kijkt de een na de ander boos, moppert en loopt weg. */
export function maakAfhaker(zaal: Pick<Zaal, 'zeg'>, toeval: Toeval) {
  let nog = 0;
  const tussen = ([van, tot]: readonly [number, number]) => van + toeval() * (tot - van);
  return (sec: number, leden: readonly Boze[]) => {
    nog -= sec;
    const over = leden.filter(({ boos }) => !boos);
    const lid = over[Math.floor(toeval() * over.length)];
    if (nog > 0 || !lid) return;
    nog = tussen(AFHAKEN_S);
    [lid.boos, lid.gaat] = [true, tussen(BOOS_S)];
    zaal.zeg(lid.wie, GEMOPPER[Math.floor(toeval() * GEMOPPER.length)]!);
  };
}
