import type { RustigeNavigatie } from '../navigatie';
import type { Straathoogte } from '../omgeving/straat/hoogte/straathoogte';
import type { Plaats } from '../wereld/typen';

/** Zoveel vakjes van een meter breed; verder om je heen kijken we nooit. */
export const BREED = 256;
const MASKER = BREED - 1;
/** Waar nu niets ligt, kan straks nog straat komen; daarna kijken we dus opnieuw. */
const LEEG_GELDIG_S = 12;
/** Zoveel ruimte heeft iemand die loopt naast zich nodig. */
const LIJF_M = 0.35;
const RONDOM = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export const [NIETS, STOEP, RIJBAAN] = [0, 1, 2];
/** Op de stoep loop je het liefst, een stukje van de rand; de rijbaan is laatste keus. */
const [RAND_KOST, RIJBAAN_KOST] = [1.2, 8];

type Grondvraag = Pick<RustigeNavigatie, 'vloerBij' | 'botst'>;
const isRijbaan = (id: string) => id.startsWith('rijbaan:');

/**
 * Waar voetgangers lopen, afgelezen van dezelfde vloeren als die van jou. De kaart schuift met je mee en leest een vakje pas
 * als iemand erlangs wil: zo blijft het geheugen altijd even groot.
 */
export function maakStoepkaart({ vloerBij, botst }: Grondvraag, grond: Straathoogte) {
  const soort = new Uint8Array(BREED * BREED);
  const hoogte = new Float32Array(BREED * BREED);
  /** Welk vakje van de wereld hier nu staat, en tot wanneer dat geldt. */
  const wie = new Int32Array(BREED * BREED).fill(-1);
  const tot = new Float32Array(BREED * BREED);
  let nu = 0;

  function lees(i: number, k: number, plek: number) {
    const [x, z] = [i + 0.5, k + 0.5];
    const vloer = vloerBij({ x, y: grond(x, z), z });
    const y = vloer?.hoogte(x, z) ?? 0;
    const kan = vloer?.soort === 'straat' && !vloer.poort && !botst({ x, y, z }, LIJF_M);
    soort[plek] = !kan ? NIETS : isRijbaan(vloer.id) ? RIJBAAN : STOEP;
    hoogte[plek] = y;
    tot[plek] = kan ? Infinity : nu + LEEG_GELDIG_S;
  }

  /** De plaats van dit vakje in de rijen, zo nodig eerst gelezen. */
  function vak(i: number, k: number): number {
    const plek = (k & MASKER) * BREED + (i & MASKER);
    const naam = (k + 32768) * 65536 + i + 32768 | 0;
    if (wie[plek] !== naam || tot[plek]! < nu) {
      wie[plek] = naam;
      lees(i, k, plek);
    }
    return plek;
  }

  const soortOp = (i: number, k: number) => soort[vak(i, k)]!;
  /** Midden op de stoep, met rondom ook straat. */
  const isRuim = (i: number, k: number) => soortOp(i, k) === STOEP && RONDOM.every(([di, dk]) => soortOp(i + di, k + dk) === STOEP);

  return {
    vak,
    soortOp,
    isRuim,
    isStraat: ({ x, z }: Pick<Plaats, 'x' | 'z'>) => soortOp(Math.floor(x), Math.floor(z)) !== NIETS,
    /** Hoeveel meters lopen dit vakje telt; Infinity als je er niet kunt lopen. */
    kost(i: number, k: number): number {
      const hier = soortOp(i, k);
      if (hier === NIETS) return Infinity;
      return hier === RIJBAAN ? RIJBAAN_KOST : isRuim(i, k) ? 1 : 1 + RAND_KOST;
    },
    midden: (i: number, k: number): Plaats => ({ x: i + 0.5, y: hoogte[vak(i, k)]!, z: k + 0.5 }),
    ververs: (sec: number) => void (nu += sec),
  };
}

export type Stoepkaart = ReturnType<typeof maakStoepkaart>;
