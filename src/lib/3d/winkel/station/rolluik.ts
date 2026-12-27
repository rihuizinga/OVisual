import type { Stationswinkel } from '../../station/typen';
import type { Hindernis } from '../../wereld/typen';
import { ervoor } from '../indeling/pui';
import type { Pui } from '../indeling/typen';
import type { Wegennet } from '../mensen/wegzoeker';
import { maakPlaatser } from '../plaatsWinkel';

interface Luikkeuze {
  omhoog: () => boolean;
  /** Wat er voor de pui buiten staat, zoals een rek met bloemen, is er alleen als het rolluik omhoog is. */
  pui: Pui | null;
}

/** Na zoveel seconden is het helemaal beneden. */
const LUIK_SEC = 6;
const DIK_M = 0.12;
/** Een stukje naast de pui, zodat er geen kier overblijft. */
const NAAST_M = 0.1;

/**
 * Een dicht rolluik is voor wie loopt gewoon een wand. We zetten de vloer zelf niet dicht: de navigatie gaat van punt naar punt
 * door hooguit één deur, en met een poortje in de winkel erbij vindt dan niemand de weg naar binnen.
 */
export function maakRolluik(
  { plek, breed, hoog }: Stationswinkel['pand'], navigatie: Pick<Wegennet, 'voegToe'>, { omhoog, pui }: Luikkeuze,
) {
  const op = maakPlaatser(plek);
  const buiten = pui ? ervoor(pui).map(op.hindernis) : [];
  const half = breed / 2 + NAAST_M;
  const hoeken = [[-half, 0], [half, 0], [half, -DIK_M], [-half, -DIK_M]] as const;
  const wand: Hindernis = {
    vlak: hoeken.map(([x, z]) => {
      const punt = op.plaats({ x, y: 0, z });
      return [punt.x, punt.z] as const;
    }),
    van: plek.y, tot: plek.y + hoog,
  };
  let [haalWeg, isDicht]: [(() => void) | null, boolean | null] = [null, null];
  let dichtSec = 0;
  function zet(dicht: boolean) {
    if (dicht === isDicht) return;
    isDicht = dicht;
    haalWeg?.();
    const hindernissen = dicht ? [wand] : buiten;
    haalWeg = hindernissen.length > 0 ? navigatie.voegToe({ vloeren: [], hindernissen }) : null;
  }
  function volg(sec: number) {
    const dicht = !omhoog();
    dichtSec = dicht ? dichtSec + sec : 0;
    zet(dicht);
  }
  volg(LUIK_SEC);
  return { volg, beneden: () => dichtSec >= LUIK_SEC, opruimen: () => haalWeg?.() };
}
