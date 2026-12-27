import * as THREE from 'three';
import type { Metselaar } from '../markt/vorm/metselaar';
import { schrijf } from '../markt/vorm/letters';
import type { Punt2 } from '../markt/vorm/typen';
import { blok, schijf } from '../markt/vorm/vormen';
import { BLAUW, DONKER, GLAS, GOUD, NSBLAUW, STIJL, WIT } from './kleuren';
import { DIK_M } from './hal';
import { bouwNsLogo } from './logo';
import { GROOT, HOEK, KAP, opKap, VOORGEVEL, WESTGEVEL } from './maten';
import { lager, plat, schot, stijl } from './vlakken';

const [LINKS, RECHTS] = VOORGEVEL;
const BREED = Math.hypot(RECHTS[0] - LINKS[0], RECHTS[1] - LINKS[1]);
/** Bovenkant van de strook met deuren, en het midden van elke ingang als deel van de gevel. De precieze plek is geschat. */
const DEURSTROOK_M = 3.1;
const INGANGEN = [0.12, 0.28, 0.44, 0.6, 0.76, 0.91];
const VAKKEN = 18;

/** Rekent vanaf het begin van een gevel: x erlangs naar rechts, y omhoog en z naar buiten. */
function langsGevel([ax, az]: Punt2, [bx, bz]: Punt2): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition(ax, 0, az);
}

/** Een ingang: twee dubbele deuren met een smalle blauwe balk erboven. */
function ingang(m: Metselaar, x: number) {
  for (let i = 0; i <= 4; i++) {
    const [links, half] = [x + (i - 2) * 0.95, i % 2 ? 0.03 : 0.06];
    blok(m, [links - half, 0, 0], [links + half, 2.55, 0.16], STIJL);
  }
  blok(m, [x - 2, 2.55, 0], [x + 2, 2.8, 0.3], BLAUW);
}

/** De glazen voorgevel onder de luifel, met onderin een lage strook met deuren. */
export function bouwVoorgevel(m: Metselaar, fijn: boolean) {
  const top = lager(GROOT, DIK_M);
  schot(m, VOORGEVEL, plat(0), top, GLAS);
  if (fijn) for (let i = 0; i < VAKKEN; i++) stijl(m, VOORGEVEL, i / VAKKEN, plat(DEURSTROOK_M), top, STIJL);
  m.in(langsGevel(LINKS, RECHTS), () => {
    blok(m, [0, DEURSTROOK_M, 0], [BREED, DEURSTROOK_M + 0.3, 0.45], DONKER);
    if (fijn) for (const deel of INGANGEN) ingang(m, deel * BREED);
  });
}

/** De naam vlak boven de deuren, de klok hoog rechts, en de naam op de noordkant. */
export function bouwNamen(m: Metselaar, fijn: boolean) {
  const breder = new THREE.Matrix4().makeTranslation(BREED * 0.6, 0, 0).multiply(new THREE.Matrix4().makeScale(1.35, 1, 1));
  m.in(langsGevel(LINKS, RECHTS), () => {
    m.in(breder, () => schrijf(m, 'CENTRAAL STATION', { y: 3.95, z: 0.7, hoog: 1.9, dik: 0.17, tussen: 0.58, rond: fijn }, WIT));
    m.in(new THREE.Matrix4().makeTranslation(BREED * 0.87, 13.5, 0.5), () => schijf(m, 2.5, GOUD, fijn ? 32 : 12));
  });
  if (!fijn) return;
  // Op beide lage zijgevels staat groot het teken van NS.
  const [, west, zuid] = WESTGEVEL;
  m.in(langsGevel(west, zuid).multiply(new THREE.Matrix4().makeTranslation(13, 9, 0.5)), () => bouwNsLogo(m, 5.5, NSBLAUW));
  const [[sx, , sz], [kx, , kz]] = [HOEK.schouder, HOEK.knikOost];
  m.in(langsGevel([sx, sz], [kx, kz]).multiply(new THREE.Matrix4().makeTranslation(66, 8.5, 0.3)), () => bouwNsLogo(m, 5.5, NSBLAUW));
  m.in(langsGevel(opKap(KAP.lang, 0), opKap(0, 0)), () => {
    schrijf(m, 'ROTTERDAM CENTRAAL', { x: KAP.lang / 2, y: KAP.dak - 0.65, z: 0.06, hoog: 0.55, dik: 0.16 }, WIT);
  });
}
