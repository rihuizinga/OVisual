import { STOF, type Verf } from './vorm/typen';

/** Kleuren met het oog gekozen naar beschrijvingen en de luchtfoto; ze zijn geschat, niet gemeten. */
const verf = (kleur: Verf['kleur'], stof: Verf['stof']): Verf => ({ kleur, stof });

export const GRIJZE_STEEN = verf([182, 173, 154], STOF.steen);
export const LICHTE_STEEN = verf([204, 196, 176], STOF.steen);
/**
 * Stadhuis: overal dezelfde grijsbeige steen, naar een beschrijving van foto's van de eigenaar.
 * De muren zijn schoongespoeld; pilasters en vooral lijsten zijn donkerder verweerd.
 */
export const STEEN_ONDER = verf([210, 194, 164], STOF.verweerd);
export const STEEN_BOVEN = verf([204, 188, 158], STOF.verweerd);
export const PILASTERSTEEN = verf([178, 164, 139], STOF.verweerd);
export const LIJSTSTEEN = verf([154, 142, 120], STOF.verweerd);
export const SCHOORSTEENSTEEN = verf([158, 148, 128], STOF.ruw);
export const KRUISSTEEN = verf([222, 219, 212], STOF.verf);
export const TOREN_RUW = verf([168, 157, 135], STOF.ruw);
export const TORENVOET = verf([134, 122, 104], STOF.ruw);
export const BLAUWE_LEI = verf([108, 117, 124], STOF.lei);
export const TORENLEI = verf([74, 80, 87], STOF.lei);
export const BOVENLUIK = verf([166, 40, 54], STOF.verf);
export const ONDERLUIK = verf([120, 30, 38], STOF.verf);
export const DONKER_GLAS = verf([20, 24, 27], STOF.lood);
export const GROEN_GLAS = verf([92, 118, 102], STOF.lood);
export const ZWARTE_KLOK = verf([30, 30, 32], STOF.lichteklok);
export const OPSCHRIFT = verf([92, 92, 90], STOF.opschrift);
export const DOF_GOUD = verf([230, 196, 118], STOF.goud);
export const ZANDSTEEN = verf([190, 180, 152], STOF.steen);
export const WACHTERSTEEN = verf([84, 82, 76], STOF.verf);
export const ZWARTE_STEEN = verf([44, 44, 42], STOF.steen);
/** Hugo de Groot: gepolijst roodbruin graniet en donkerbruin brons, naar de foto's van de eigenaar. */
export const GRANIET = verf([124, 104, 104], STOF.verf);
export const BRONS = verf([86, 75, 64], STOF.brons);
/** Nieuwe Kerk, naar de foto's: warm bruine baksteen en zandgrijze natuursteen. */
export const BAKSTEEN = verf([128, 97, 70], STOF.baksteen);
export const KERKSTEEN = verf([150, 139, 117], STOF.steen);
export const NISRAND = verf([201, 197, 188], STOF.steen);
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
/** Doek van luifels en parasols: veel wit, en een paar felle kleuren. */
export const DOEK_WIT = verf([228, 224, 214], STOF.verf);
export const DOEK_BLAUW = verf([38, 92, 176], STOF.verf);
export const DOEK_GEEL = verf([236, 186, 44], STOF.verf);
export const RIET = verf([168, 142, 104], STOF.verf);
export const METAAL = verf([150, 154, 156], STOF.verf);
export const CORTEN = verf([124, 82, 54], STOF.verf);
export const BLAD = verf([48, 74, 40], STOF.blad);
export const LAMP = verf([255, 206, 130], STOF.lamp);
export const KRIJTBORD = verf([34, 38, 38], STOF.krijt);
export const DUIF = verf([122, 126, 134], STOF.verf);
export const DUIFHALS = verf([70, 88, 90], STOF.verf);
export const DEURPANEEL = verf([70, 42, 28], STOF.hout);
export const KLANKBORD = verf([74, 66, 56], STOF.hout);
export const KLOKBRONS = verf([150, 128, 82], STOF.goud);
export const DUISTER = verf([26, 24, 22], STOF.verf);
export const GALMBORD = verf([112, 88, 62], STOF.galm);
export const RUITJES = verf([54, 62, 66], STOF.ruitjes);
export const GROEN_LOOD = verf([78, 98, 84], STOF.lood);
export const KERKGLAS = verf([50, 50, 44], STOF.kerkglas);
export const WIJZERPLAAT = verf([22, 28, 44], STOF.klok);
/** Draaiorgel De Grote Reese, naar een beschrijving van foto's van de eigenaar. */
export const ORGELROOM = verf([232, 220, 190], STOF.verf);
export const ORGELROOD = verf([104, 26, 28], STOF.verf);
export const ORGELGROEN = verf([44, 104, 66], STOF.verf);
export const ORGELNACHT = verf([34, 22, 20], STOF.verf);
export const ORGELSCHELP = verf([206, 82, 40], STOF.verf);
export const MARMER = verf([150, 150, 152], STOF.verf);
export const PIJP = verf([214, 208, 188], STOF.verf);
export const PIJPHOUT = verf([112, 58, 36], STOF.verf);
export const POPHUID = verf([222, 170, 138], STOF.verf);
export const UNIFORM = verf([94, 112, 134], STOF.verf);
export const GRIJS_LAKEN = verf([128, 128, 130], STOF.verf);
export const BLAUW_LAKEN = verf([54, 84, 136], STOF.verf);
export const OKER = verf([196, 146, 62], STOF.verf);
export const GEELGROEN = verf([168, 178, 70], STOF.verf);
