import { STOF, type Verf } from './vorm/typen';

/** Kleuren met het oog gekozen naar beschrijvingen en de luchtfoto; ze zijn geschat, niet gemeten. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });

export const GRIJZE_STEEN = verf([172, 167, 154], STOF.steen);
export const LICHTE_STEEN = verf([196, 190, 174], STOF.steen);
export const TORENSTEEN = verf([178, 176, 166], STOF.steen);
export const ZANDSTEEN = verf([190, 180, 152], STOF.steen);
export const ZWARTE_STEEN = verf([62, 58, 53], STOF.steen);
export const BAKSTEEN = verf([142, 100, 80], STOF.baksteen);
export const LEI = verf([104, 107, 110], STOF.lei);
export const DONKERE_LEI = verf([80, 83, 87], STOF.lei);
export const LOOD = verf([128, 132, 134], STOF.verf);
export const ROOD = verf([186, 30, 22], STOF.verf);
export const WIT = verf([226, 222, 210], STOF.verf);
export const ROOM = verf([206, 198, 178], STOF.verf);
export const SMEEDIJZER = verf([38, 38, 40], STOF.verf);
export const GOUD = verf([212, 160, 60], STOF.goud);
export const DEUR = verf([92, 58, 36], STOF.hout);
export const GALMBORD = verf([112, 88, 62], STOF.galm);
export const RUITJES = verf([54, 62, 66], STOF.ruitjes);
export const GROEN_LOOD = verf([78, 98, 84], STOF.lood);
export const KERKGLAS = verf([44, 48, 50], STOF.kerkglas);
export const WIJZERPLAAT = verf([22, 28, 44], STOF.klok);
