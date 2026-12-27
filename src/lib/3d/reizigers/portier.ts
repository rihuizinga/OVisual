import type { Stationswereld } from '../station/typen';
import type { Reiziger } from './typen';

const [DEUR_M, OPNIEUW_SEC] = [2.2, 0.7];

/** Houdt deuren en poortjes open voor wie eraan komt. */
export function maakPortier({ plekken, openDeur, zetMensen }: Pick<Stationswereld, 'plekken' | 'openDeur' | 'zetMensen'>) {
  const deuren = plekken.filter(({ soort }) => soort === 'ingang' || soort === 'poortje').map((deur) => ({ deur, wacht: 0 }));
  const bij = ({ x, y, z }: { x: number; y: number; z: number }, { loper: { plek }, fase }: Reiziger) =>
    fase === 'loopt' && Math.abs(plek.y - y) < 1 && Math.hypot(plek.x - x, plek.z - z) < DEUR_M;
  return (sec: number, mensen: readonly Reiziger[]) => {
    // Een draaideur loopt met de mensen mee.
    zetMensen?.(mensen.map(({ loper }) => loper.plek));
    for (const een of deuren) {
      een.wacht -= sec;
      if (een.wacht > 0 || !mensen.some((r) => bij(een.deur, r))) continue;
      een.wacht = OPNIEUW_SEC;
      openDeur(een.deur.x, een.deur.z);
    }
  };
}
