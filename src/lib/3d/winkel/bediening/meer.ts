import type { Handeling } from '../../wereld/typen';

/** Meer knoppen tegelijk bedekken wie er voor je staat. */
const MEEST = 3;

/** Knipt een lange kaart in stukjes: twee keuzes en "Meer", en na het laatste stukje weer van voren af aan. */
export function maakMeer(bijMeer?: () => void) {
  let [vanaf, vorige] = [0, ''];
  return (alles: readonly Handeling[]): Handeling[] => {
    // Is er iets anders te kiezen, zoals afrekenen, dan staat dat er meteen bij.
    const nu = alles.map(({ id }) => id).join();
    if (nu !== vorige) [vanaf, vorige] = [0, nu];
    if (alles.length <= MEEST) return [...alles];
    const per = MEEST - 1;
    const verder = () => {
      vanaf = vanaf + per < alles.length ? vanaf + per : 0;
      bijMeer?.();
    };
    return [...alles.slice(vanaf, vanaf + per), { id: 'meer', naam: 'Meer', doe: verder }];
  };
}
