import { NAAR_ACHTER, NAAR_VOREN } from './stelsel';
import { isGezellig, type Winkelmaat } from './typen';
import { ZAKEN } from './zaken';
import { BAK, BAK_M, DEUR_M, GONDEL, KOELING, SCHAP, Zetter, type Opstelling } from './zetter';

/** Open koelwand vooraan, van kniehoogte tot vlak onder het plafond. */
const WAND_DIEP_M = 0.62;
const [WAND_HOOGST_M, ONDER_PLAFOND_M] = [2.4, 0.14];
/** Zoveel ruimte houd je vooraan om voor de koelwand te staan. */
const ERVOOR_M = 1.05;
const WAND_M = 2.3;
/** De toonbank staat zo ver van de achterwand; daartussen werkt het personeel. */
const BALIE_VOOR_M = 1.35;
const BALIE_DIEP_M = 0.7;
/** Rechts van de toonbank blijft dit vrij: wie zijn koffie ophaalt, staat dan niet tegen de muur. */
const NAAST_M = 0.45;

/** Kleiner dan dit past er naast de koelwand geen toonbank waar je langs kunt. */
export const pastOpenKiosk = ({ breed, diep }: Winkelmaat) => breed >= 5.6 && diep >= 5;

/** Zaken waar het personeel iets voor je maakt, van een kaart. */
export const heeftKaart = (maat: Winkelmaat) => isGezellig(maat.soort) || ZAKEN[maat.soort].ervoor === 'luik'
  || Boolean(ZAKEN[maat.soort].waren?.kaart) || (maat.soort === 'kiosk' && pastOpenKiosk(maat));

/**
 * Kiosk met een open voorkant: links een koelwand die je vanuit de hal al ziet, rechts loop je door naar de toonbank met koffie.
 * Achter de koelwand liggen de kranten, de snacks en nog meer drinken.
 */
export function openKiosk(maat: Winkelmaat): Opstelling {
  const { breed, diep } = maat;
  const zetter = new Zetter(maat);
  const links = -breed / 2 + 0.06;
  const rug = -ERVOOR_M - WAND_DIEP_M;
  const hoog = Math.min(WAND_HOOGST_M, maat.hoog - ONDER_PLAFOND_M);
  const midden = links + WAND_M / 2;
  const wand = { x: midden, z: rug, hoek: NAAR_VOREN, breed: WAND_M, diep: WAND_DIEP_M, hoog };
  zetter.zet('koelwand', wand, ['drinken', 'fruit', 'vers', 'snack']);
  zetter.zet('schap', { x: midden, z: rug - 0.02, hoek: NAAR_ACHTER, breed: WAND_M, ...SCHAP, hoog: 1.95 }, ['snack']);

  const lang = Math.min(breed * 0.5, 3.6);
  const balie = breed / 2 - NAAST_M - lang / 2;
  const z = -diep + BALIE_VOOR_M;
  zetter.zet('toonbank', { x: balie, z, hoek: NAAR_VOREN, breed: lang, diep: BALIE_DIEP_M, hoog: 1.02 });
  zetter.achter('achterwand', balie - lang / 2, balie + lang / 2, { diep: 0.36, hoog: 2.2 });
  // Naast de toonbank blijft een pad vrij voor het personeel.
  const deuren = Math.min(5, Math.floor((balie - lang / 2 - 0.75 - links) / DEUR_M));
  if (deuren > 0) zetter.achter('koeling', links, links + deuren * DEUR_M, KOELING, ['drinken']);
  // Breed genoeg om er met een rolstoel tussen te draaien.
  zetter.opzij(-1, 'rek', -rug + SCHAP.diep + 1.05, diep - KOELING.diep - 0.95, SCHAP, ['lezen']);

  zetter.opzij(1, 'bak', 0.2, 0.2 + BAK_M, BAK);
  zetter.opzij(1, 'schap', 0.7, diep - BALIE_VOOR_M - BALIE_DIEP_M - 1.2, GONDEL, ['snack']);
  return { meubels: zetter.meubels, sluis: null };
}
