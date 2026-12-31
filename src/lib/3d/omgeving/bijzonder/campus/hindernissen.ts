import type { Coordinaat } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../../navigatie/maakNavigatie';
import { tast } from '../../../wereld/camera/tasten';
import { biebVloeren } from './bieb/lopen';
import { biebMuren, inBieb } from './bieb/muren';

/** Eén keer per station. Ook de routewerker krijgt dezelfde vloeren en obstakels. */
export function voegBibliotheekToe(midden: Coordinaat, navigatie: Pick<RustigeNavigatie, 'voegToe'>) {
  const muren = biebMuren(midden);
  if (!muren) return null;
  const weghalen = navigatie.voegToe(biebVloeren(midden));
  const binnen = inBieb(midden);
  const voel = tast(muren.dicht);
  const [x, z] = muren.omtrek[0]!;
  const vrij: typeof voel = (van, richting, ver) =>
    Math.abs(van.x - x) > 140 + ver || Math.abs(van.z - z) > 140 + ver ? ver : voel(van, richting, ver);
  return { ...muren, weghalen, binnen, vrij };
}
