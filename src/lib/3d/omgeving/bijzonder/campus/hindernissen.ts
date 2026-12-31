import type { Coordinaat } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../../navigatie/maakNavigatie';
import { tast, vrijVan } from '../../../wereld/camera/tasten';
import { biebVloeren } from './bieb/lopen';
import { biebMuren, inBieb } from './bieb/muren';

/** Eén keer per station. Ook de routewerker krijgt dezelfde vloeren en obstakels. */
export function voegBibliotheekToe(midden: Coordinaat, navigatie: Pick<RustigeNavigatie, 'voegToe'>) {
  const muren = biebMuren(midden);
  if (!muren) return null;
  const gebouw = biebVloeren(midden);
  const weghalen = navigatie.voegToe(gebouw);
  const langsMeubels = vrijVan(gebouw.hindernissen.filter((ding) => !ding.glas && ding.tot > 3.6));
  const binnen = inBieb(midden);
  const voel = tast(muren.dicht);
  const [x, z] = muren.omtrek[0]!;
  const vrij: typeof voel = (van, richting, ver) => {
    if (Math.abs(van.x - x) > 140 + ver || Math.abs(van.z - z) > 140 + ver) return ver;
    const raak = voel(van, richting, muren.totPui(van, richting, ver));
    const tot = van.y > 21 + ver ? raak : langsMeubels(van, richting, raak);
    return tot < ver ? Math.max(0, tot - 0.18) : ver;
  };
  return { ...muren, weghalen, binnen, vrij };
}
