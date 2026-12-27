import { STOF, type Verf } from '../markt/vorm/typen';

/** Roestvrij staal, hout en glas staan in open bronnen; de precieze kleuren zijn geschat. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });
export const STAAL = verf([190, 195, 198], STOF.staal);
export const RAND = verf([176, 181, 184], STOF.staal);
export const DAK = verf([146, 151, 154], STOF.verf);
export const GOOT = verf([98, 103, 106], STOF.verf);
export const PLAFOND = verf([208, 182, 150], STOF.delen);
export const STIJL = verf([112, 116, 118], STOF.verf);
export const GLAS = verf([74, 92, 102], STOF.pui);
/** De twee kanten van elke golf in het glazen dak: de zonkant is lichter. */
export const KAPGLAS = [verf([112, 130, 142], STOF.pui), verf([148, 162, 170], STOF.pui)] as const;
