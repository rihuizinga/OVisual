import { maakRijborden, type Bord } from '../../../fiets';
import { DEUR, HAL_HOOG, KNIK, RIJPLEKKEN, TRAP_M } from './plan';

/** De rijborden van Antoni; naam en uitleg hangen bij de ingang op de stalen wand. */
export function maakAntoniborden() {
  const [deur, knik] = [DEUR[1], KNIK[1]];
  const wand = (y: number): Bord['plek'] => [(deur[0] + knik[0]) / 2 - 0.03, y, (deur[1] + knik[1]) / 2 - 0.08];
  const draai = (Math.atan2(-(knik[1] - deur[1]), knik[0] - deur[0]) * 180) / Math.PI;
  return maakRijborden({
    rijen: RIJPLEKKEN.map(({ rij, bord, cijfers }) => ({ rij, borden: [{ plek: bord, naar: -1 }], cijfers })),
    hoog: HAL_HOOG, naam: 'Antoni', kop: 'Stalling 3', bijDeur: { naam: wand(TRAP_M + 2.05), uitleg: wand(TRAP_M + 1.3), draai },
  });
}
