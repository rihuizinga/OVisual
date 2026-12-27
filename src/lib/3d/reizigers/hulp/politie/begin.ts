import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../../navigatie';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Loopwereld } from '../../gang/lopen';
import { lengte } from '../begin';

const [MINST_M, MEEST_M, LANGSTE_M] = [22, 31, 55];
const [GOKKEN, PROBEER, LIJF_M] = [24, 5, 0.5];
/** Wie uit beeld kan beginnen, gaat voor; en fiets je, dan liever iemand die je tegemoet komt. */
const [IN_BEELD, TEGEMOET] = [10, 3];

interface Vraag {
  wereld: Pick<Loopwereld, 'navigatie'>;
  /** Komt deze plek nu in beeld? */
  zicht: (plek: Plaats) => boolean;
  speler: Omstander;
  toeval: Toeval;
}

/** Kiest op straat een plek waar iemand vandaan kan komen, met een route die echt bestaat; null als er niets is. */
export async function kiesStraat({ wereld: { navigatie }, zicht, speler, toeval }: Vraag): Promise<Stand | null> {
  const ik = { ...speler.plek };
  const begin = toeval() * Math.PI * 2;
  const kansen = Array.from({ length: GOKKEN }, (_, n) => {
    const [kant, ver] = [begin + (n / GOKKEN) * Math.PI * 2, MINST_M + toeval() * (MEEST_M - MINST_M)];
    const [dx, dz] = [Math.sin(kant) * ver, -Math.cos(kant) * ver];
    const plek = { x: ik.x + dx, y: ik.y, z: ik.z + dz };
    const vloer = navigatie.vloerBij(plek);
    plek.y = vloer?.hoogte(plek.x, plek.z) ?? ik.y;
    const kan = vloer?.soort === 'straat' && !vloer.id.startsWith('rijbaan:') && !navigatie.botst(plek, LIJF_M);
    const score = (zicht(plek) ? IN_BEELD : 0) - (TEGEMOET * (speler.vx * dx + speler.vz * dz)) / ver;
    return kan ? [{ plek: { ...plek, hoek: kant + Math.PI }, score }] : [];
  }).flat().sort((a, b) => a.score - b.score);
  for (const { plek } of kansen.slice(0, PROBEER)) {
    const route = await navigatie.vraagRoute(plek, ik, { metKaart: true }).catch(() => null);
    if (route && lengte(route) < LANGSTE_M) return plek;
  }
  return null;
}
