import type { Plaats } from '../../wereld/typen';
import type { Autorit } from './rijden';

const ZWAARTE_MS2 = 9.8;
/** Hij drijft even, met het water tot aan de deuren, en gaat dan met zijn neus naar beneden onder. */
const [DIEP_M, DRIJFT_S, ZINKT_MS, WEG_NA_S] = [0.75, 1.8, 0.75, 4.5];
/** Zo snel remt het water hem af, en zo hard schiet hij minstens over de rand: anders blijft hij erop hangen. */
const [REM_WATER, MINST_MS] = [2.6, 4];
/** Zo ver kantelt hij over de rand, en hooguit zo lang duurt dat. */
const [KANTELT, OP_DE_RAND_S] = [0.35, 0.8];

/** Een auto die van de kant rijdt: hij kantelt, valt, plonst, drijft en zinkt. `water` is hoe hoog het water staat. */
export function maakDuik(begin: Autorit, water: number, kanVerder: (plek: Plaats) => boolean, isNat: (plek: Plaats) => boolean) {
  const kant = Math.sign(begin.snelheid) || 1;
  const nu = { ...begin, remt: false, snelheid: kant * Math.max(MINST_MS, Math.abs(begin.snelheid)) };
  const droog = { ...begin };
  const doel = water - DIEP_M;
  let [val, rand, nat]: [number, number, number] = [0, 0, -1];

  function schuif(sec: number) {
    const [vx, vz] = [Math.sin(nu.hoek) * nu.snelheid * sec, -Math.cos(nu.hoek) * nu.snelheid * sec];
    const verder = { x: nu.x + vx, y: nu.y, z: nu.z + vz };
    if (kanVerder(verder)) Object.assign(nu, { x: verder.x, z: verder.z });
    else nu.snelheid = 0;
  }
  function valt(sec: number): 'plons' | null {
    rand += sec;
    // Zijn midden is nog op de kant: hij kantelt pas.
    if (isNat(nu) || rand > OP_DE_RAND_S || nu.snelheid === 0) val += ZWAARTE_MS2 * sec;
    nu.helling = Math.max(-KANTELT, Math.min(KANTELT, nu.helling - kant * sec * 0.9));
    nu.y = Math.max(doel, nu.y - val * sec);
    if (nu.y > doel) return null;
    nat = 0;
    return 'plons';
  }

  return {
    /** De laatste plek waar hij nog op de kant stond. */
    droog: (): Readonly<Autorit> => droog,
    stand: (): Readonly<Autorit> => nu,
    /** Geeft wat er gebeurt: `plons` als hij het water raakt en `weg` als hij gezonken is. */
    ververs(sec: number): 'plons' | 'weg' | null {
      schuif(sec);
      if (nat < 0) return valt(sec);
      nat += sec;
      nu.snelheid *= Math.exp(-sec * REM_WATER);
      const zakt = Math.max(0, nat - DRIJFT_S);
      nu.y = doel + Math.sin(nat * 3.2) * 0.12 * Math.exp(-nat) - zakt * ZINKT_MS;
      const schuin = zakt > 0 ? -kant * Math.min(0.55, zakt * 0.4) : 0;
      nu.helling += (schuin - nu.helling) * (1 - Math.exp(-sec * 2));
      return nat > WEG_NA_S ? 'weg' : null;
    },
  };
}
export type Duik = ReturnType<typeof maakDuik>;
