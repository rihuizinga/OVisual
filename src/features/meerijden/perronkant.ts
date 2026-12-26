import type { PadPlek, Punt } from '@/lib/3d/spoor/spoorpad';
import { ligtIn } from '@/lib/3d/spoor/wereld';

/** Net over de rand van het perron, gemeten vanaf het midden van het spoor. */
const NAAST_M = [2.2, 3];

/** Kant van het perron in de rijrichting: 1 is rechts, -1 links. Null als er langs dit spoor geen perron ligt. */
export function perronkant(plekken: readonly PadPlek[], perrons: readonly Punt[][]): 1 | -1 | null {
  const telling = (kant: 1 | -1) => plekken.reduce((som, { x, z, dx, dz }) => {
    const naast = NAAST_M.map((opzij): Punt => [x - dz * opzij * kant, z + dx * opzij * kant]);
    return som + naast.filter((punt) => perrons.some((perron) => ligtIn(punt, perron))).length;
  }, 0);
  const [rechts, links] = [telling(1), telling(-1)];
  // Een perron ligt langs een flink deel van de trein; een enkel punt is een hoekje van een ander perron.
  if (Math.max(rechts, links) < plekken.length / 2) return null;
  return rechts >= links ? 1 : -1;
}
