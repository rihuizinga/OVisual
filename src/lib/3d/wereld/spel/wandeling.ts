import type { Stuur } from '@/lib/3d/wereld/bediening';
import type { Speler } from '@/lib/3d/wereld/speler';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';
import type { Doel } from './bestemmingen';
import type { Luisteraars } from './maakWereld';

const AANGEKOMEN_M = 1.5;
const KOMT_NIET_VERDER = 'Hier kom ik niet verder. Loop zelf een stukje, of kies opnieuw.';

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Volgt een wandeling naar een gekozen plek, en zegt wanneer je vertrekt en aankomt. */
export function maakWandeling(speler: Speler, bijBericht: Luisteraars['bijBericht'], bijAankomst: (doel: Doel, plek: Stand) => void) {
  let bezig: { eind: Stand; doel: Doel | null } | null = null;
  return {
    begin(route: readonly Plaats[], eind: Stand, doel: Doel | null) {
      speler.volg(route);
      bezig = { eind, doel };
      if (doel) bijBericht(`Je loopt naar: ${doel.naam}.`);
    },
    /** Na elke stap: ben je er, of ben je zelf gaan sturen? */
    ververs({ opzij, vooruit }: Stuur) {
      if (!bezig || speler.onderweg()) return;
      const { eind, doel } = bezig;
      bezig = null;
      if (opzij || vooruit || speler.bezig() !== 'lopen') return;
      if (ver(eind, speler.stand()) > AANGEKOMEN_M) return bijBericht(KOMT_NIET_VERDER);
      if (!doel) return;
      bijBericht(`Je bent er: ${doel.naam}.`);
      bijAankomst(doel, eind);
    },
  };
}
