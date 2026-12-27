import { STOF, type Verf } from '../markt/vorm/typen';

/** Roestvrij staal, hout en glas staan in open bronnen; de precieze kleuren zijn geschat. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });
export const STAAL = verf([158, 162, 164], STOF.verf);
export const RAND = verf([150, 154, 156], STOF.verf);
export const NAAD = verf([132, 136, 138], STOF.verf);
export const DAK = verf([138, 143, 146], STOF.verf);
export const PLAFOND = verf([178, 128, 84], STOF.hout);
export const STIJL = verf([96, 100, 102], STOF.verf);
export const DONKER = verf([40, 44, 48], STOF.verf);
/** Van onderen zie je de lucht door het glazen dak. */
export const LUCHT = verf([206, 214, 218], STOF.verf);
export const KAPGLAS = [verf([120, 138, 150], STOF.ruit), verf([150, 164, 172], STOF.ruit)] as const;
export const glas = (nr: number): Verf => verf([58 + (nr % 7), 70 + ((nr * 3) % 7), 78], STOF.ruit);
