import * as THREE from 'three';
import type { Orgelstand } from '../../../../geluid/orgel/orgelstand';
import * as K from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { staaf as ronding } from '../vorm/sieraad';
import type { Verf } from '../vorm/typen';
import { opPlek } from '../vorm/vormen';
import { PLANK } from './maten';

/** Hoogte van een pop; alle maten hieronder zijn een deel daarvan. */
export const POP_M = 0.8;
const SCHOUDER = 0.76;

/** Armen en benen zijn hooguit vijf centimeter dik; dan zijn vijf kanten rond genoeg. */
const staaf: typeof ronding = (m, van, tot, dik, eind, verf, zijden = 5) => ronding(m, van, tot, dik, eind, verf, zijden);

interface Kleding { jas: Verf; vest: Verf; broek: Verf; kous: Verf; x: number; draai: number }
/** Belleman links en de man in het oker rechts slaan op een bel; de dirigent staat in het midden. */
const POPPEN: Readonly<Record<'belleman' | 'dirigent' | 'oker', Kleding>> = {
  belleman: { jas: K.ROOD, vest: K.ORGELGROEN, broek: K.GRIJS_LAKEN, kous: K.WIT, x: -0.78, draai: 14 },
  dirigent: { jas: K.UNIFORM, vest: K.UNIFORM, broek: K.WIT, kous: K.SMEEDIJZER, x: 0, draai: 0 },
  oker: { jas: K.OKER, vest: K.OKER, broek: K.BLAUW_LAKEN, kous: K.GEELGROEN, x: 0.78, draai: -14 },
};
const Z = PLANK.voor - 0.26;

const schaal = (m: Metselaar, bouw: () => void) => m.in(new THREE.Matrix4().makeScale(POP_M, POP_M, POP_M), bouw);

function hoofd(m: Metselaar, haar: Verf) {
  m.rond([[0.028, 0.8], [0.03, 0.84], [0.058, 0.87], [0.066, 0.91], [0.05, 0.96], [0.001, 0.985]], 7, K.POPHUID);
  staaf(m, [0, 0.9, 0.06], [0, 0.888, 0.078], 0.012, 0.012, K.POPHUID, 5);
  for (const x of [-0.024, 0.024]) staaf(m, [x, 0.915, 0.056], [x, 0.917, 0.062], 0.008, 0.008, K.SMEEDIJZER, 5);
  staaf(m, [-0.03, 0.955, -0.02], [0.03, 0.955, -0.02], 0.056, 0.056, haar, 7);
}

/** Benen, lijf en de arm die stilhangt. */
function lijf(m: Metselaar, { jas, vest, broek, kous }: Kleding) {
  for (const x of [-0.055, 0.055]) {
    staaf(m, [x, 0.02, 0], [x, 0.02, 0.07], 0.03, 0.024, K.SMEEDIJZER);
    staaf(m, [x, 0.04, 0], [x, 0.27, 0], 0.03, 0.04, kous);
    staaf(m, [x, 0.27, 0], [x * 0.9, 0.48, 0], 0.048, 0.056, broek);
  }
  m.rond([[0.135, 0.4], [0.1, 0.55], [0.115, 0.7], [0.1, 0.78], [0.035, 0.81]], 8, jas);
  staaf(m, [0, 0.5, 0.062], [0, 0.72, 0.066], 0.05, 0.055, vest);
  staaf(m, [-0.12, SCHOUDER, 0], [-0.17, 0.62, 0.02], 0.036, 0.032, jas);
  staaf(m, [-0.17, 0.62, 0.02], [-0.12, 0.54, 0.1], 0.032, 0.026, jas);
  staaf(m, [-0.12, 0.54, 0.1], [-0.1, 0.53, 0.12], 0.024, 0.02, K.POPHUID);
}

const opPlank = (m: Metselaar, wie: Kleding, bouw: () => void) =>
  m.in(opPlek(wie.x, PLANK.boven, Z, wie.draai), () => schaal(m, bouw));

/** Alles van de poppen dat stilstaat, met de twee bellen. */
export function bouwPoppen(m: Metselaar) {
  for (const wie of [POPPEN.belleman, POPPEN.oker]) opPlank(m, wie, () => {
    lijf(m, wie);
    hoofd(m, wie === POPPEN.oker ? K.PIJPHOUT : K.WIT);
    m.in(opPlek(0.13, 0, 0.27), () => {
      m.rond([[0.05, 0], [0.012, 0.03], [0.012, 0.5]], 6, K.GOUD);
      m.rond([[0.085, 0.5], [0.07, 0.53], [0.045, 0.6], [0.001, 0.625]], 8, K.GOUD);
    });
  });
  opPlank(m, POPPEN.dirigent, () => {
    lijf(m, POPPEN.dirigent);
    staaf(m, [-0.09, 0.76, 0.075], [0.09, 0.5, 0.105], 0.022, 0.022, K.ROOD);
    for (const x of [-0.12, 0.12]) staaf(m, [x, 0.795, 0], [x * 1.25, 0.785, 0], 0.03, 0.03, K.GOUD);
    for (const y of [0.55, 0.62, 0.69]) staaf(m, [0.03, y, 0.118], [0.03, y, 0.124], 0.009, 0.009, K.GOUD, 5);
  });
}

/** Arm die bij de schouder draait, met een hamertje of een dirigeerstok. */
function arm(m: Metselaar, jas: Verf, stok: Verf, lang: number) {
  staaf(m, [0, 0, 0], [0.03, -0.06, 0.1], 0.036, 0.032, jas);
  staaf(m, [0.03, -0.06, 0.1], [0.02, -0.02, 0.19], 0.032, 0.026, jas);
  staaf(m, [0.02, -0.02, 0.19], [0.015, -0.01, 0.215], 0.024, 0.02, K.POPHUID);
  staaf(m, [0.015, -0.04, 0.215], [0.01, lang, 0.27], 0.008, 0.006, stok, 5);
}

const HAMER = 0.06;
type Beweegt = (stand: Orgelstand) => { x: number; y: number };
interface Deel { bouw: (m: Metselaar) => void; plek: readonly [x: number, y: number, z: number]; draai: number; beweeg: Beweegt }

/** Slaat precies op de tel en komt daartussen omhoog. */
const slaat = (om: number): Beweegt => ({ speelt, maat }) =>
  ({ x: speelt && Math.floor(maat) % 2 === om ? -0.75 * Math.sin(Math.PI * (maat % 1)) : 0, y: 0 });

const bijSchouder = (wie: Kleding) => {
  const hoek = (wie.draai * Math.PI) / 180;
  const opzij = 0.12 * POP_M;
  return [wie.x + Math.cos(hoek) * opzij, PLANK.boven + SCHOUDER * POP_M, Z - Math.sin(hoek) * opzij] as const;
};
const slager = (wie: Kleding, om: number): Deel => ({
  plek: bijSchouder(wie), draai: wie.draai, beweeg: slaat(om),
  bouw: (m) => schaal(m, () => {
    arm(m, wie.jas, K.PIJPHOUT, HAMER);
    staaf(m, [0.01, HAMER, 0.25], [0.01, HAMER, 0.29], 0.018, 0.018, K.PIJPHOUT);
  }),
});

/** De losse delen die op de maat bewegen: arm en hoofd van de dirigent, en de slaande armen. */
export const BEWEEGT: readonly Deel[] = [
  slager(POPPEN.belleman, 0), slager(POPPEN.oker, 1),
  {
    plek: bijSchouder(POPPEN.dirigent), draai: 0,
    beweeg: ({ speelt, maat }) => (speelt
      ? { x: -0.35 - 0.4 * Math.abs(Math.sin((Math.PI * maat) / 2)), y: 0.35 * Math.sin(Math.PI * maat) } : { x: 0.35, y: 0 }),
    bouw: (m) => schaal(m, () => arm(m, K.UNIFORM, K.WIT, 0.2)),
  },
  {
    plek: [0, PLANK.boven + 0.8 * POP_M, Z], draai: 0,
    beweeg: ({ speelt, maat }) => ({ x: 0, y: speelt ? 0.45 * Math.sin((Math.PI * maat) / 4) : 0 }),
    bouw: (m) => m.in(opPlek(0, -0.8 * POP_M, 0), () => schaal(m, () => {
      hoofd(m, K.PIJPHOUT);
      for (const kant of [-1, 1]) staaf(m, [0, 0.882, 0.068], [kant * 0.04, 0.878, 0.06], 0.012, 0.006, K.PIJPHOUT, 5);
      m.rond([[0.105, 0.95], [0.1, 0.965], [0.066, 0.965], [0.06, 1.03], [0.001, 1.04]], 12, K.WIT);
      for (const [x, y] of [[-0.03, 1.09], [0, 1.12], [0.03, 1.09]] as const) staaf(m, [0, 1.02, 0.02], [x, y, -0.01], 0.022, 0.03, K.WIT);
    })),
  },
];
