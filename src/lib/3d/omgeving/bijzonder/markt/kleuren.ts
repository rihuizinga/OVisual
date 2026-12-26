import { STOF, type Verf } from './vorm/typen';

/** Kleuren met het oog gekozen naar beschrijvingen en de luchtfoto; ze zijn geschat, niet gemeten. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });

export const GRIJZE_STEEN = verf([182, 173, 154], STOF.steen);
export const LICHTE_STEEN = verf([204, 196, 176], STOF.steen);
export const TORENSTEEN = verf([178, 176, 166], STOF.steen);
export const ZANDSTEEN = verf([190, 180, 152], STOF.steen);
export const ZWARTE_STEEN = verf([62, 58, 53], STOF.steen);
/** Hoekblokken tussen de baksteen: lichter dan de muur, maar rustiger dan de banden. */
export const HOEKBLOK = verf([170, 146, 124], STOF.steen);
export const GRANIET = verf([134, 128, 122], STOF.verf);
export const BRONS = verf([58, 66, 58], STOF.brons);
export const BAKSTEEN = verf([142, 100, 80], STOF.baksteen);
/** Lichte, geelbruine steen van de Oude Kerk. */
export const OUDE_STEEN = verf([150, 117, 92], STOF.baksteen);
export const LEI = verf([104, 107, 110], STOF.lei);
export const DONKERE_LEI = verf([80, 83, 87], STOF.lei);
export const LOOD = verf([128, 132, 134], STOF.verf);
export const ROOD = verf([186, 30, 22], STOF.verf);
export const WIT = verf([226, 222, 210], STOF.verf);
export const ROOM = verf([206, 198, 178], STOF.verf);
export const SMEEDIJZER = verf([38, 38, 40], STOF.verf);
export const GOUD = verf([212, 160, 60], STOF.goud);
export const DEUR = verf([92, 58, 36], STOF.hout);
export const GROEN_LUIK = verf([44, 66, 50], STOF.verf);
export const HOUT = verf([150, 108, 70], STOF.hout);
export const DONKER_HOUT = verf([104, 70, 46], STOF.hout);
export const BEIGE = verf([214, 198, 166], STOF.verf);
export const CORTEN = verf([124, 82, 54], STOF.brons);
export const BLAD = verf([48, 74, 40], STOF.blad);
export const LAMP = verf([255, 206, 130], STOF.lamp);
export const KRIJTBORD = verf([34, 38, 38], STOF.krijt);
export const DUIF = verf([122, 126, 134], STOF.verf);
export const DUIFHALS = verf([70, 88, 90], STOF.verf);
export const DEURPANEEL = verf([70, 42, 28], STOF.hout);
export const GALMBORD = verf([112, 88, 62], STOF.galm);
export const RUITJES = verf([54, 62, 66], STOF.ruitjes);
export const GROEN_LOOD = verf([78, 98, 84], STOF.lood);
export const KERKGLAS = verf([50, 50, 44], STOF.kerkglas);
export const WIJZERPLAAT = verf([22, 28, 44], STOF.klok);
