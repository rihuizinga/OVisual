import { maakPoorten, type Loper, type Poorten } from '../../navigatie';
import { opzij, poortmaat, voorbij, type Poortmaat } from '../../navigatie/vloeren/poort';
import type { Stationswereld } from '../../station/typen';
import type { Plaats, Vloer } from '../../wereld/typen';

/** Zo ver voor de ingang sluit iemand aan, en zo ver erachter staat een groep te wachten op wie nog moet. */
const [VOOR_M, WACHT_NA_M] = [0.45, 1.8];
const [RAND_M, VERDIEPING_M] = [0.2, 1.5];

export interface Poortjes {
  poorten: Poorten;
  /** Loop je hier recht naartoe, kom je dan door een poortje? */
  tussen: (van: Plaats, naar: Plaats) => boolean;
  /** De lezer waar iemand nu zijn kaart voor houdt. */
  lezer: (loper: Loper) => Plaats | undefined;
}

type Station = Pick<Stationswereld, 'vloeren' | 'poorten' | 'bedienbaar'>;

/** Aan elke kant van een poortje zit een lezer; `kant` is 1 als je hem ziet wanneer je met de looprichting mee komt. */
function lezersBij(vloer: Vloer, bedienbaar: NonNullable<Station['bedienbaar']>) {
  return bedienbaar.filter(({ id, sta }) => sta && (id === `${vloer.id}-in` || id === `${vloer.id}-uit`))
    .map(({ plek, sta }) => ({ plek, kant: voorbij(poortmaat(vloer), sta!()) < 0 ? 1 : -1 }));
}

/** `poorten` is de gedeelde rij van reizigers en speler; zonder die rij maken we er zelf een. */
export function maakPoortjes({ vloeren, poorten, bedienbaar = [] }: Station, rij?: Poorten): Poortjes {
  const hokjes = vloeren.filter(({ poort }) => poort)
    .map((vloer) => ({ vloer, maat: poortmaat(vloer), lezers: lezersBij(vloer, bedienbaar) }));
  return {
    poorten: rij ?? maakPoorten(vloeren, (poort, wie) => poorten?.gaDoor(poort, wie), (poort, wie) => poorten?.isDoor(poort, wie)),
    tussen: (van, naar) => hokjes.some(({ vloer, maat }) => {
      if (Math.abs(vloer.hoogte(maat.x, maat.z) - van.y) > VERDIEPING_M) return false;
      const [a, b] = [voorbij(maat, van), voorbij(maat, naar)];
      if (a * b >= 0) return false;
      const deel = a / (a - b);
      const zijwaarts = opzij(maat, van) + (opzij(maat, naar) - opzij(maat, van)) * deel;
      return Math.abs(zijwaarts) < maat.breed + RAND_M;
    }),
    lezer({ poort }) {
      if (!poort || poort.fase === 'rij') return undefined;
      return hokjes.find(({ vloer }) => vloer === poort.poort.vloer)?.lezers.find(({ kant }) => kant === poort.beurt.kant)?.plek();
    },
  };
}

function ligging({ poort }: Loper): { maat: Poortmaat; kant: 1 | -1 } | null {
  return poort ? { maat: poort.poort.maat, kant: poort.beurt.kant } : null;
}

/** De eerste van een groep staat bij een poortje: ieder ander die er nog voor staat, gaat zelf door een poortje. */
export function wegDoorPoort({ plek }: Loper, eerste: Loper): Plaats[] | null {
  const bij = ligging(eerste);
  if (!bij || voorbij(bij.maat, plek) * bij.kant > -bij.maat.diep) return null;
  const { maat: { x, z, rx, rz, diep }, kant } = bij;
  const verder = -kant * (diep + VOOR_M);
  return [plek, { x: x + rx * verder, y: plek.y, z: z + rz * verder }, ...eerste.route];
}

/** Al door het poortje, terwijl de eerste nog moet: dan wacht je even, een stukje verder zodat er niemand tegen je aan loopt. */
export function wachtNaPoort({ plek, poort }: Loper, eerste: Loper): boolean {
  const bij = ligging(eerste);
  return bij !== null && !poort && voorbij(bij.maat, plek) * bij.kant > bij.maat.diep + WACHT_NA_M;
}
