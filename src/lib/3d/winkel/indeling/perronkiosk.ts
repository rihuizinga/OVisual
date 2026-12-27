import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Stand } from '../../wereld/typen';
import { NAAR_VOREN } from './stelsel';
import type { Winkelmaat } from './typen';
import { Zetter, type Opstelling } from './zetter';

/** Losstaand op het perron: smal genoeg om er aan beide kanten langs te lopen. */
export const PERRONKIOSK = { breed: 2.8, diep: 3.6, hoog: 2.7 } as const;

/** De toonbank begint net achter het rolluik. */
const BALIE = { z: -0.76, diep: 0.6 };
const [VITRINE_M, NAAST_M] = [0.68, 0.06];
/** Zo ver staan mensen achter elkaar, en zo lang mag de rij op het perron worden. */
const [IN_DE_RIJ_M, MEEST_IN_DE_RIJ] = [0.75, 4];

/** Vitrine en toonbank vullen samen het hele luik, want het personeel werkt erachter. Achterin staan drinken en snoep. */
export function perronkiosk(maat: Winkelmaat): Opstelling {
  const zetter = new Zetter(maat);
  const half = maat.breed / 2 - NAAST_M;
  const naast = -half + VITRINE_M;
  zetter.zet('vitrine', { x: (naast - half) / 2, z: BALIE.z, hoek: NAAR_VOREN, breed: VITRINE_M, diep: BALIE.diep, hoog: 1.3 }, ['brood']);
  const balie = { x: (naast + half) / 2, z: BALIE.z, hoek: NAAR_VOREN, breed: half - naast, diep: BALIE.diep, hoog: 1.02 };
  zetter.zet('toonbank', { ...balie, apparaatRechts: true });
  // Eerst het werkblad met de kopjes: daarboven hangt het menubord.
  zetter.achter('achterwand', naast + 0.2, half, { diep: 0.36, hoog: 2.2 });
  zetter.achter('achterwand', -half, naast + 0.16, { diep: 0.36, hoog: 2.3 }, ['drinken']);
  return { meubels: zetter.meubels, sluis: null };
}

const plek = (x: number, z: number, hoek = 0): Stand => ({ x, y: 0, z, hoek });

/** Iedereen staat buiten: links de rij, ernaast wie op zijn bestelling wacht. De randen van het perron blijven zo vrij. */
export function plekkenVoorLuik(kassa: Stand, ophalen: Stand): Pick<Winkelplekken, 'binnen' | 'buiten' | 'rij' | 'wacht'> {
  return {
    rij: Array.from({ length: MEEST_IN_DE_RIJ }, (_, i) => plek(kassa.x, kassa.z + 1.05 + i * IN_DE_RIJ_M)),
    wacht: [1, 1.75].map((ver) => plek(ophalen.x, ophalen.z + ver)),
    binnen: plek(ophalen.x, ophalen.z + 2.5),
    buiten: plek(ophalen.x, ophalen.z + 3.3, Math.PI),
  };
}
