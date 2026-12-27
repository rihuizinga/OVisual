import { STOF, type Verf } from '../markt/vorm/typen';

/** Kleuren naar foto's van de eigenaar, op het oog; de foto's zelf staan niet in de repo. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });
export const STAAL = verf([190, 187, 182], STOF.staal);
/** Het grote dakvlak is blauwer dan de rand. */
export const STAALDAK = verf([158, 170, 186], STOF.staal);
export const RAND = verf([176, 181, 184], STOF.staal);
export const LIJST = verf([232, 233, 232], STOF.verf);
export const DAK = verf([146, 151, 154], STOF.verf);
export const GOOT = verf([98, 103, 106], STOF.verf);
export const HOUT = verf([204, 174, 153], STOF.delen);
export const STIJL = verf([54, 58, 62], STOF.verf);
export const DONKER = verf([44, 47, 51], STOF.verf);
export const GRIJS = verf([132, 136, 139], STOF.verf);
export const GLAS = verf([52, 62, 70], STOF.pui);
/** De twee kanten van elke golf in het glazen dak: de zonkant is lichter. */
export const KAPDAK = [verf([150, 158, 164], STOF.zonnedak), verf([172, 179, 184], STOF.zonnedak)] as const;
/** Donkerblauwe zonnepanelen op de golven, ook aan de zonkant iets lichter. */
export const PANEEL = [verf([34, 46, 78], STOF.zonnedak), verf([42, 55, 90], STOF.zonnedak)] as const;
export const KAPGLAS = [verf([112, 130, 142], STOF.pui), verf([148, 162, 170], STOF.pui)] as const;
export const WIT = verf([244, 244, 242], STOF.lamp);
export const GOUD = verf([246, 190, 62], STOF.streepklok);
export const BLAUW = verf([38, 92, 168], STOF.verf);
export const GEEL = verf([248, 204, 40], STOF.verf);
export const SPOT = verf([255, 236, 204], STOF.lamp);
/** Groenig glas en grijs staal van het schuine dak op het plein. */
export const GROENGLAS = verf([150, 172, 164], STOF.pui);
export const BORDJE = verf([232, 234, 234], STOF.verf);
export const NSBLAUW = verf([0, 48, 130], STOF.verf);
