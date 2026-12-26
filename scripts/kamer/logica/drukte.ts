import type { Computer } from '../typen.ts';
import { EIGEN_COMPUTER } from './elders.ts';
import { prioSleutel } from './prio.ts';

/** Langer dan dit niets gehoord: dan weten we niet meer hoe druk het is. */
const COMPUTER_STIL = 5 * 60_000;
export const SAMEN = 'Samen';
/** Alle computers, met de naam die erop staat. */
export const COMPUTERS = [SAMEN, ...EIGEN_COMPUTER];
export const computerSleutel = (naam: string) => `computer-${prioSleutel(naam)}`;

export type Drukte = 'rustig' | 'druk' | 'overvol' | 'stil' | 'leeg';
export const DRUKTEWOORD: Record<Drukte, string> = {
  rustig: 'Rustig',
  druk: 'Druk',
  overvol: 'Overvol',
  stil: 'Stil',
  leeg: 'Geen info',
};

const vol = ({ gebruikt, totaal }: Computer['geheugen']) => (totaal > 0 ? gebruikt / totaal : 0);

/** Rustig zolang er plek is voor al het werk. Overvol als het werk zich opstapelt of het geheugen of de schijf bijna op is. */
export function drukte(computer: Computer | undefined, nu: number): Drukte {
  if (!computer) return 'leeg';
  if (nu - Date.parse(computer.tijd) > COMPUTER_STIL) return 'stil';
  const [werk, bewaard] = [computer.belasting / computer.kernen, Math.max(vol(computer.geheugen), vol(computer.schijf))];
  if (werk >= 1.5 || bewaard >= 0.93) return 'overvol';
  return werk >= 0.8 || bewaard >= 0.85 ? 'druk' : 'rustig';
}
