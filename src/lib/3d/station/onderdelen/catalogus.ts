import type { Meubel } from '../basis/inrichting';
import { BUITEN } from './buiten';
import { DIENSTEN } from './diensten';
import { GLASWERK } from './glaswerk';
import { INFORMATIE } from './informatie';
import { MEUBELS } from './meubels';
import { PLANTEN } from './planten';
import { SANITAIR } from './sanitair';
import { TOEGANG } from './toegang';
import { WINKELWAAR } from './winkelwaar';

/** Alle losse onderdelen waar een station uit wordt samengesteld. */
export const CATALOGUS = {
  ...MEUBELS,
  ...TOEGANG,
  ...INFORMATIE,
  ...GLASWERK,
  ...BUITEN,
  ...PLANTEN,
  ...DIENSTEN,
  ...WINKELWAAR,
  ...SANITAIR,
};
export type Onderdeel = keyof typeof CATALOGUS;
export const catalogus: Record<string, Meubel> = CATALOGUS;
