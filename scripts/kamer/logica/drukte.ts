import type { Computer } from '../typen.ts';
import { LANG_STIL } from './elders.ts';

/** Langer dan dit niets gehoord: dan weten we niet meer hoe druk het is. */
const COMPUTER_STIL = 5 * 60_000;
/** Een eigen computer meldt zich alleen tussen het werk door, dus minder vaak. */
const EIGEN_STIL = 20 * 60_000;
export const SAMEN = 'Samen';

export type Drukte = 'rustig' | 'druk' | 'overvol' | 'stil' | 'uit' | 'leeg';
export const DRUKTEWOORD: Record<Drukte, string> = {
  rustig: 'Rustig',
  druk: 'Druk',
  overvol: 'Overvol',
  stil: 'Stil',
  uit: 'Uit',
  leeg: 'Geen info',
};

const vol = ({ gebruikt, totaal }: Computer['geheugen']) => (totaal > 0 ? gebruikt / totaal : 0);

/** Rustig zolang er plek is voor al het werk. Overvol als het werk zich opstapelt of het geheugen of de schijf bijna op is. */
export function drukte(computer: Computer | undefined, nu: number, eigen?: { klaar: boolean }): Drukte {
  if (!computer) return 'leeg';
  const zwijgt = nu - Date.parse(computer.tijd);
  // Uit: dat is gezegd, of de agent is klaar en de computer zwijgt, of er is al heel lang niets gehoord.
  if (computer.uit || (eigen && zwijgt > (eigen.klaar ? EIGEN_STIL : LANG_STIL))) return 'uit';
  if (zwijgt > (eigen ? EIGEN_STIL : COMPUTER_STIL)) return 'stil';
  const [werk, bewaard] = [computer.belasting / computer.kernen, Math.max(vol(computer.geheugen), vol(computer.schijf))];
  if (werk >= 1.5 || bewaard >= 0.93) return 'overvol';
  return werk >= 0.8 || bewaard >= 0.85 ? 'druk' : 'rustig';
}
