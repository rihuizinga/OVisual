import { STOF, type Verf } from '../markt/vorm/typen';

/** Rode baksteen, graniet, zandsteen, lei, ijzer en hout staan in het monumentenregister; de precieze kleuren zijn geschat. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });
export const STEEN = verf([152, 86, 62], STOF.baksteen);
export const ZANDSTEEN = verf([204, 190, 158], STOF.steen);
export const GRANIET = verf([134, 131, 128], STOF.steen);
export const LEI = verf([92, 98, 106], STOF.lei);
/** Het vlakke stuk boven op de daken: zink, dat na jaren dof grijs is. */
export const PLATDAK = verf([104, 110, 115], STOF.verf);
export const HOUT = verf([222, 214, 194], STOF.verf);
export const KOZIJN = verf([206, 198, 176], STOF.verf);
export const DEURHOUT = verf([74, 48, 34], STOF.hout);
export const IJZER = verf([46, 60, 54], STOF.verf);
export const GOUD = verf([212, 170, 84], STOF.goud);
export const KLOK = verf([30, 30, 32], STOF.lichteklok);
export const LAMP = verf([255, 222, 170], STOF.lamp);
export const DUISTER = verf([26, 24, 22], STOF.verf);
export const HALLICHT = verf([60, 72, 74], STOF.ruit);

/** Elk raam een eigen tint: daaraan ziet de tekening ook of er 's avonds licht brandt. */
export const glas = (x: number, y: number): Verf => {
  const nr = Math.abs(Math.round(x * 7 + y * 13)) % 9;
  return verf([46 + nr, 56 + ((nr * 5) % 9), 62], STOF.ruit);
};
