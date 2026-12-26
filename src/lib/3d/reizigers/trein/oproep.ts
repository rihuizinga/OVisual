import { zelfdeSpoor } from '@/lib/spoor';
import type { RustigeNavigatie } from '../../navigatie';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger } from '../typen';
import type { maakInstappen } from './instappen';
import { LAATSTE_SEC } from './keuze';

/** Wie op dit spoor wacht, gaat naar de deuren zodra de trein staat. Een gesprek houdt dan op. */
export function maakOproep(
  mensen: () => readonly Reiziger[], navigatie: RustigeNavigatie, { kan, gaNaarDeur }: ReturnType<typeof maakInstappen>,
  bijAfscheid: (r: Reiziger) => void,
) {
  return (halte: Haltetrein) => {
    if (!halte.instappen || halte.nog < LAATSTE_SEC) return;
    for (const r of mensen()) {
      if (r.rit || r.reisdoel !== 'vertrekt' || groepVan(r)[0] !== r || !zelfdeSpoor(r.spoor, halte.spoor)) continue;
      const praat = groepVan(r).find(({ aandacht }) => aandacht);
      // Wie zit, staat eerst op.
      if (r.zit === 1 && navigatie.vloerBij(r.loper.plek)?.soort === 'perron') {
        r.nog = 0;
        if (praat) bijAfscheid(praat);
      }
      if (kan(r) && gaNaarDeur(r, halte) && praat) bijAfscheid(praat);
    }
  };
}
